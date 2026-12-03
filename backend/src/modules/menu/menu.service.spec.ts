import { PrismaService } from '../../prisma/prisma.service';
import { MenuService } from './menu.service';

describe('MenuService', () => {
  let service: MenuService;
  let prisma: {
    product: { findMany: jest.Mock; findUnique: jest.Mock };
    category: { findMany: jest.Mock };
    kitchenStation: { findMany: jest.Mock };
    recipe: { findMany: jest.Mock };
    ingredient: { findMany: jest.Mock };
    productModifier: { findMany: jest.Mock };
    modifierGroup: { findMany: jest.Mock };
    itemModifier: { findMany: jest.Mock };
    modifierRecipe: { findMany: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      product: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'menu-1',
            name: 'Ramen Chashu',
            categoryId: 'cat-1',
            kitchenStationId: 'hot',
            price: 89000,
            isAvailable: true,
          },
        ]),
        findUnique: jest.fn(),
      },
      category: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'cat-1', name: 'Món Mì', displayOrder: 1 },
        ]),
      },
      kitchenStation: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'hot', name: 'Bếp Nóng', color: 'amber', iconName: 'Flame' },
        ]),
      },
      recipe: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'rec-1', productId: 'menu-1', ingredientId: 'ing-1', amountNeeded: 150 },
        ]),
      },
      ingredient: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'ing-1', name: 'Mì Ramen', baseUnit: 'g' },
          { id: 'ing-18', name: 'Trứng gà ta', baseUnit: 'quả' },
        ]),
      },
      productModifier: {
        findMany: jest.fn().mockResolvedValue([
          { productId: 'menu-1', modifierGroupId: 'mg-1' },
        ]),
      },
      modifierGroup: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'mg-1', name: 'Topping thêm', isRequired: false, isMultiple: true },
        ]),
      },
      itemModifier: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'top-egg', modifierGroupId: 'mg-1', name: 'Thêm trứng', extraPrice: 15000, isAvailable: true },
        ]),
      },
      modifierRecipe: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'mrec-1', itemModifierId: 'top-egg', ingredientId: 'ing-18', amountNeeded: 1 },
        ]),
      },
    };
    service = new MenuService(prisma as unknown as PrismaService);
  });

  it('should assemble product BOM recipes and modifier BOM recipes in parallel and cache result', async () => {
    const first = await service.getMenu();
    const second = await service.getMenu();

    expect(first).toHaveLength(1);
    expect(first[0].recipes).toEqual([
      {
        id: 'rec-1',
        ingredientId: 'ing-1',
        amountNeeded: 150,
        ingredient: { id: 'ing-1', name: 'Mì Ramen', baseUnit: 'g' },
      },
    ]);
    expect(first[0].modifiers[0].modifierGroup.items[0].recipes).toEqual([
      {
        id: 'mrec-1',
        ingredientId: 'ing-18',
        amountNeeded: 1,
        ingredient: { id: 'ing-18', name: 'Trứng gà ta', baseUnit: 'quả' },
      },
    ]);

    // Lần gọi thứ 2 phải trúng cache -> không gọi lại DB
    expect(second).toBe(first);
    expect(prisma.product.findMany).toHaveBeenCalledTimes(1);
  });

  it('should reload from DB after invalidateMenuCache()', async () => {
    await service.getMenu();
    service.invalidateMenuCache();
    await service.getMenu();

    expect(prisma.product.findMany).toHaveBeenCalledTimes(2);
  });

  it('should filter menu in memory without extra DB queries', async () => {
    await service.getMenu();
    const hotOnly = await service.getMenu(undefined, 'hot', 'ramen', true);
    const barOnly = await service.getMenu(undefined, 'bar');

    expect(hotOnly).toHaveLength(1);
    expect(barOnly).toHaveLength(0);
    expect(prisma.product.findMany).toHaveBeenCalledTimes(1);
  });
});
