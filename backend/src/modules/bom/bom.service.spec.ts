import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { MenuService } from '../menu/menu.service';
import { BomService } from './bom.service';

describe('BomService', () => {
  let service: BomService;
  let prisma: {
    product: { findUnique: jest.Mock };
    itemModifier: { findUnique: jest.Mock };
    ingredient: { findMany: jest.Mock };
    recipe: { deleteMany: jest.Mock; createMany: jest.Mock };
    modifierRecipe: { deleteMany: jest.Mock; createMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let inventoryService: {
    syncProductsAvailabilityForIngredients: jest.Mock;
  };
  let menuService: {
    invalidateMenuCache: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      product: { findUnique: jest.fn() },
      itemModifier: { findUnique: jest.fn() },
      ingredient: { findMany: jest.fn() },
      recipe: {
        deleteMany: jest.fn().mockReturnValue('delete-recipes-op'),
        createMany: jest.fn().mockReturnValue('create-recipes-op'),
      },
      modifierRecipe: {
        deleteMany: jest.fn().mockReturnValue('delete-mod-recipes-op'),
        createMany: jest.fn().mockReturnValue('create-mod-recipes-op'),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    };
    inventoryService = {
      syncProductsAvailabilityForIngredients: jest.fn().mockResolvedValue([]),
    };
    menuService = {
      invalidateMenuCache: jest.fn(),
    };
    service = new BomService(
      prisma as unknown as PrismaService,
      inventoryService as unknown as InventoryService,
      menuService as unknown as MenuService,
    );
  });

  it('should return formatted product recipe', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'prod-1',
      name: 'Bánh Mì Xá Xíu',
      recipes: [
        {
          id: 'rec-1',
          ingredientId: 'ing-1',
          amountNeeded: '0.150',
          ingredient: { name: 'Thịt Xá Xíu', baseUnit: 'kg' },
        },
      ],
    });

    const result = await service.getProductRecipe('prod-1');
    expect(result).toEqual({
      productId: 'prod-1',
      productName: 'Bánh Mì Xá Xíu',
      recipes: [
        {
          id: 'rec-1',
          ingredientId: 'ing-1',
          ingredientName: 'Thịt Xá Xíu',
          amountNeeded: 0.15,
          unit: 'kg',
        },
      ],
    });
  });

  it('should throw NotFoundException when product does not exist', async () => {
    prisma.product.findUnique.mockResolvedValue(null);
    await expect(service.getProductRecipe('missing')).rejects.toThrow(NotFoundException);
  });

  it('should reject duplicate ingredients in product recipe', async () => {
    await expect(
      service.updateProductRecipe('prod-1', {
        recipes: [
          { ingredientId: 'ing-1', amountNeeded: 100 },
          { ingredientId: 'ing-1', amountNeeded: 50 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('should reject non-positive amountNeeded in product recipe', async () => {
    await expect(
      service.updateProductRecipe('prod-1', {
        recipes: [{ ingredientId: 'ing-1', amountNeeded: 0 }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('should reject unknown ingredientId in product recipe', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 'prod-1', name: 'Trà Đào' });
    prisma.ingredient.findMany.mockResolvedValue([]);

    await expect(
      service.updateProductRecipe('prod-1', {
        recipes: [{ ingredientId: 'ing-unknown', amountNeeded: 20 }],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('should replace product recipe in batch transaction, invalidate menu cache, and sync availability', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 'prod-1', name: 'Trà Đào' });
    prisma.ingredient.findMany.mockResolvedValue([
      { id: 'ing-tea', name: 'Trà Đen', baseUnit: 'g' },
    ]);

    const updated = await service.updateProductRecipe(
      'prod-1',
      {
        recipes: [{ ingredientId: 'ing-tea', amountNeeded: 20 }],
      },
      'branch-1',
    );

    expect(prisma.recipe.deleteMany).toHaveBeenCalledWith({ where: { productId: 'prod-1' } });
    expect(prisma.recipe.createMany).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledWith(['delete-recipes-op', 'create-recipes-op']);
    expect(menuService.invalidateMenuCache).toHaveBeenCalledTimes(1);
    expect(inventoryService.syncProductsAvailabilityForIngredients).toHaveBeenCalledWith(
      'branch-1',
      ['ing-tea'],
    );
    expect(updated).toEqual({
      productId: 'prod-1',
      productName: 'Trà Đào',
      recipes: [
        {
          ingredientId: 'ing-tea',
          ingredientName: 'Trà Đen',
          amountNeeded: 20,
          unit: 'g',
        },
      ],
    });
  });

  it('should allow clearing product recipe to empty array', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 'prod-1', name: 'Trà Đào' });

    const updated = await service.updateProductRecipe('prod-1', { recipes: [] }, 'branch-1');

    expect(prisma.recipe.deleteMany).toHaveBeenCalledWith({ where: { productId: 'prod-1' } });
    expect(prisma.recipe.createMany).not.toHaveBeenCalled();
    expect(prisma.$transaction).toHaveBeenCalledWith(['delete-recipes-op']);
    expect(menuService.invalidateMenuCache).toHaveBeenCalledTimes(1);
    expect(inventoryService.syncProductsAvailabilityForIngredients).not.toHaveBeenCalled();
    expect(updated.recipes).toEqual([]);
  });

  it('should throw NotFoundException when modifier does not exist', async () => {
    prisma.itemModifier.findUnique.mockResolvedValue(null);
    await expect(service.getModifierRecipe('missing-mod')).rejects.toThrow(NotFoundException);
  });

  it('should replace modifier recipe in batch transaction and invalidate menu cache', async () => {
    prisma.itemModifier.findUnique.mockResolvedValue({ id: 'top-egg', name: 'Thêm trứng' });
    prisma.ingredient.findMany.mockResolvedValue([
      { id: 'ing-18', name: 'Trứng gà ta', baseUnit: 'quả' },
    ]);

    const updated = await service.updateModifierRecipe('top-egg', {
      recipes: [{ ingredientId: 'ing-18', amountNeeded: 1 }],
    });

    expect(prisma.modifierRecipe.deleteMany).toHaveBeenCalledWith({
      where: { itemModifierId: 'top-egg' },
    });
    expect(prisma.modifierRecipe.createMany).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'delete-mod-recipes-op',
      'create-mod-recipes-op',
    ]);
    expect(menuService.invalidateMenuCache).toHaveBeenCalledTimes(1);
    expect(updated.recipes).toEqual([
      {
        ingredientId: 'ing-18',
        ingredientName: 'Trứng gà ta',
        amountNeeded: 1,
        unit: 'quả',
      },
    ]);
  });
});
