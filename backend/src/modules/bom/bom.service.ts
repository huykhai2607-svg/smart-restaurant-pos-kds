import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { MenuService } from '../menu/menu.service';
import { RecipeItemDto, UpdateRecipeDto } from './dto/update-recipe.dto';

@Injectable()
export class BomService {
  private readonly logger = new Logger(BomService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly inventoryService?: InventoryService,
    @Optional() private readonly menuService?: MenuService,
  ) {}

  /** Kiểm tra định lượng hợp lệ & không trùng nguyên liệu (đồng bộ, 0ms) */
  private validateRecipeItems(recipes: RecipeItemDto[]): string[] {
    const seen = new Set<string>();
    const duplicates: string[] = [];

    for (const item of recipes) {
      if (!item.ingredientId || !item.ingredientId.trim()) {
        throw new BadRequestException('Mã nguyên liệu không được để trống');
      }
      if (!Number.isFinite(item.amountNeeded) || item.amountNeeded <= 0) {
        throw new BadRequestException(
          `Định lượng của nguyên liệu "${item.ingredientId}" phải lớn hơn 0`,
        );
      }
      if (seen.has(item.ingredientId)) {
        duplicates.push(item.ingredientId);
      } else {
        seen.add(item.ingredientId);
      }
    }

    if (duplicates.length > 0) {
      throw new BadRequestException(
        `Danh sách định lượng có nguyên liệu bị trùng lặp: ${Array.from(new Set(duplicates)).join(', ')}`,
      );
    }

    return Array.from(seen);
  }

  /** Lấy công thức định lượng của sản phẩm */
  async getProductRecipe(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        recipes: {
          select: {
            id: true,
            ingredientId: true,
            amountNeeded: true,
            ingredient: {
              select: { name: true, baseUnit: true },
            },
          },
          orderBy: {
            ingredient: { name: 'asc' },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Sản phẩm với ID ${productId} không tồn tại`);
    }

    return {
      productId: product.id,
      productName: product.name,
      recipes: product.recipes.map((r) => ({
        id: r.id,
        ingredientId: r.ingredientId,
        ingredientName: r.ingredient.name,
        amountNeeded: Number(r.amountNeeded),
        unit: r.ingredient.baseUnit,
      })),
    };
  }

  /** Cập nhật công thức định lượng cho món chính (Batch Transaction tối ưu RTT) */
  async updateProductRecipe(
    productId: string,
    dto: UpdateRecipeDto,
    branchId?: string,
  ) {
    const uniqueIngredientIds = this.validateRecipeItems(dto.recipes);

    // 1. Chạy song song kiểm tra sản phẩm & sự tồn tại của danh sách nguyên liệu (1 round-trip)
    const [product, existingIngredients] = await Promise.all([
      this.prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, name: true },
      }),
      uniqueIngredientIds.length > 0
        ? this.prisma.ingredient.findMany({
            where: { id: { in: uniqueIngredientIds } },
            select: { id: true, name: true, baseUnit: true },
          })
        : Promise.resolve([]),
    ]);

    if (!product) {
      throw new NotFoundException(`Sản phẩm với ID ${productId} không tồn tại`);
    }

    if (existingIngredients.length !== uniqueIngredientIds.length) {
      const foundIds = new Set(existingIngredients.map((i) => i.id));
      const missingIds = uniqueIngredientIds.filter((id) => !foundIds.has(id));
      throw new BadRequestException(
        `Nguyên liệu không tồn tại trong hệ thống: ${missingIds.join(', ')}`,
      );
    }

    // 2. Batch Transaction nguyên tử (không cần SELECT lại ingredients vì đã có sẵn từ bước 1)
    const operations = [
      this.prisma.recipe.deleteMany({ where: { productId } }),
      ...(dto.recipes.length > 0
        ? [
            this.prisma.recipe.createMany({
              data: dto.recipes.map((item) => ({
                productId,
                ingredientId: item.ingredientId,
                amountNeeded: item.amountNeeded,
              })),
            }),
          ]
        : []),
    ];
    await this.prisma.$transaction(operations);

    // 3. Xóa cache thực đơn ngay lập tức để GET /menu phản ánh định lượng mới
    this.menuService?.invalidateMenuCache();

    // 4. Đồng bộ trạng thái còn/hết món ở nền (không chặn phản hồi HTTP; kết quả đẩy qua Socket.io)
    if (branchId && uniqueIngredientIds.length > 0 && this.inventoryService) {
      void this.inventoryService
        .syncProductsAvailabilityForIngredients(branchId, uniqueIngredientIds)
        .catch((err) => {
          this.logger.warn(`Không thể đồng bộ availability sau khi sửa BOM ${productId}: ${err?.message}`);
        });
    }

    const ingMap = new Map(existingIngredients.map((i) => [i.id, i]));
    const formattedRecipes = dto.recipes
      .map((item) => {
        const ing = ingMap.get(item.ingredientId)!;
        return {
          ingredientId: item.ingredientId,
          ingredientName: ing.name,
          amountNeeded: Number(item.amountNeeded),
          unit: ing.baseUnit,
        };
      })
      .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName, 'vi'));

    return {
      productId: product.id,
      productName: product.name,
      recipes: formattedRecipes,
    };
  }

  /** Lấy công thức định lượng của modifier/topping */
  async getModifierRecipe(modifierId: string) {
    const modifier = await this.prisma.itemModifier.findUnique({
      where: { id: modifierId },
      select: {
        id: true,
        name: true,
        recipes: {
          select: {
            id: true,
            ingredientId: true,
            amountNeeded: true,
            ingredient: {
              select: { name: true, baseUnit: true },
            },
          },
          orderBy: {
            ingredient: { name: 'asc' },
          },
        },
      },
    });

    if (!modifier) {
      throw new NotFoundException(`Topping với ID ${modifierId} không tồn tại`);
    }

    return {
      modifierId: modifier.id,
      modifierName: modifier.name,
      recipes: modifier.recipes.map((r) => ({
        id: r.id,
        ingredientId: r.ingredientId,
        ingredientName: r.ingredient.name,
        amountNeeded: Number(r.amountNeeded),
        unit: r.ingredient.baseUnit,
      })),
    };
  }

  /** Cập nhật công thức định lượng cho modifier/topping */
  async updateModifierRecipe(modifierId: string, dto: UpdateRecipeDto) {
    const uniqueIngredientIds = this.validateRecipeItems(dto.recipes);

    const [modifier, existingIngredients] = await Promise.all([
      this.prisma.itemModifier.findUnique({
        where: { id: modifierId },
        select: { id: true, name: true },
      }),
      uniqueIngredientIds.length > 0
        ? this.prisma.ingredient.findMany({
            where: { id: { in: uniqueIngredientIds } },
            select: { id: true, name: true, baseUnit: true },
          })
        : Promise.resolve([]),
    ]);

    if (!modifier) {
      throw new NotFoundException(`Topping với ID ${modifierId} không tồn tại`);
    }

    if (existingIngredients.length !== uniqueIngredientIds.length) {
      const foundIds = new Set(existingIngredients.map((i) => i.id));
      const missingIds = uniqueIngredientIds.filter((id) => !foundIds.has(id));
      throw new BadRequestException(
        `Nguyên liệu không tồn tại trong hệ thống: ${missingIds.join(', ')}`,
      );
    }

    const operations = [
      this.prisma.modifierRecipe.deleteMany({ where: { itemModifierId: modifierId } }),
      ...(dto.recipes.length > 0
        ? [
            this.prisma.modifierRecipe.createMany({
              data: dto.recipes.map((item) => ({
                itemModifierId: modifierId,
                ingredientId: item.ingredientId,
                amountNeeded: item.amountNeeded,
              })),
            }),
          ]
        : []),
    ];
    await this.prisma.$transaction(operations);

    this.menuService?.invalidateMenuCache();

    const ingMap = new Map(existingIngredients.map((i) => [i.id, i]));
    const formattedRecipes = dto.recipes
      .map((item) => {
        const ing = ingMap.get(item.ingredientId)!;
        return {
          ingredientId: item.ingredientId,
          ingredientName: ing.name,
          amountNeeded: Number(item.amountNeeded),
          unit: ing.baseUnit,
        };
      })
      .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName, 'vi'));

    return {
      modifierId: modifier.id,
      modifierName: modifier.name,
      recipes: formattedRecipes,
    };
  }
}
