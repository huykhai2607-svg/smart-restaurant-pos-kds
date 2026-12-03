import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateCategoryDto } from './dto/create-category.dto';

const MENU_CACHE_TTL_MS = 30_000;

@Injectable()
export class MenuService {
  private menuCache: { data: any[]; expiresAt: number } | null = null;
  private menuInFlight: Promise<any[]> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /** Xóa bộ nhớ đệm thực đơn ngay lập tức khi món ăn, trạng thái hoặc BOM thay đổi */
  invalidateMenuCache() {
    this.menuCache = null;
  }

  /**
   * Tải toàn bộ thực đơn kèm BOM món chính & BOM Topping bằng 1 đợt truy vấn phẳng song song (Promise.all),
   * tránh chuỗi truy vấn lồng nhau nhiều vòng trên DB cloud + kết hợp cache in-memory 30s (coalesce concurrent requests).
   */
  private async loadFullMenu(): Promise<any[]> {
    const now = Date.now();
    if (this.menuCache && this.menuCache.expiresAt > now) {
      return this.menuCache.data;
    }

    if (this.menuInFlight) {
      return this.menuInFlight;
    }

    this.menuInFlight = (async () => {
      const [
        products,
        categories,
        kitchenStations,
        recipes,
        ingredients,
        productModifiers,
        modifierGroups,
        itemModifiers,
        modifierRecipes,
      ] = await Promise.all([
        this.prisma.product.findMany(),
        this.prisma.category.findMany({
          select: { id: true, name: true, displayOrder: true },
        }),
        this.prisma.kitchenStation.findMany({
          select: { id: true, name: true, color: true, iconName: true },
        }),
        this.prisma.recipe.findMany({
          select: { id: true, productId: true, ingredientId: true, amountNeeded: true },
        }),
        this.prisma.ingredient.findMany({
          select: { id: true, name: true, baseUnit: true },
        }),
        this.prisma.productModifier.findMany({
          select: { productId: true, modifierGroupId: true },
        }),
        this.prisma.modifierGroup.findMany(),
        this.prisma.itemModifier.findMany({
          where: { isAvailable: true },
          orderBy: { extraPrice: 'asc' },
        }),
        this.prisma.modifierRecipe.findMany({
          select: { id: true, itemModifierId: true, ingredientId: true, amountNeeded: true },
        }),
      ]);

      const categoryMap = new Map(categories.map((c) => [c.id, c]));
      const stationMap = new Map(kitchenStations.map((s) => [s.id, s]));
      const ingredientMap = new Map(ingredients.map((i) => [i.id, i]));
      const modifierGroupMap = new Map(modifierGroups.map((g) => [g.id, g]));

      // Gom ModifierRecipe theo itemModifierId
      const modRecipesByItem = new Map<string, any[]>();
      for (const mr of modifierRecipes) {
        const ing = ingredientMap.get(mr.ingredientId);
        if (!ing) continue;
        const list = modRecipesByItem.get(mr.itemModifierId) || [];
        list.push({
          id: mr.id,
          ingredientId: mr.ingredientId,
          amountNeeded: mr.amountNeeded,
          ingredient: ing,
        });
        modRecipesByItem.set(mr.itemModifierId, list);
      }

      // Gom ItemModifier theo modifierGroupId
      const itemsByGroup = new Map<string, any[]>();
      for (const im of itemModifiers) {
        const list = itemsByGroup.get(im.modifierGroupId) || [];
        list.push({
          ...im,
          recipes: modRecipesByItem.get(im.id) || [],
        });
        itemsByGroup.set(im.modifierGroupId, list);
      }

      // Gom ProductModifier theo productId
      const modsByProduct = new Map<string, any[]>();
      for (const pm of productModifiers) {
        const group = modifierGroupMap.get(pm.modifierGroupId);
        if (!group) continue;
        const list = modsByProduct.get(pm.productId) || [];
        list.push({
          productId: pm.productId,
          modifierGroupId: pm.modifierGroupId,
          modifierGroup: {
            ...group,
            items: itemsByGroup.get(group.id) || [],
          },
        });
        modsByProduct.set(pm.productId, list);
      }

      // Gom Recipe theo productId (sắp xếp theo tên nguyên liệu)
      const recipesByProduct = new Map<string, any[]>();
      for (const r of recipes) {
        const ing = ingredientMap.get(r.ingredientId);
        if (!ing) continue;
        const list = recipesByProduct.get(r.productId) || [];
        list.push({
          id: r.id,
          ingredientId: r.ingredientId,
          amountNeeded: r.amountNeeded,
          ingredient: ing,
        });
        recipesByProduct.set(r.productId, list);
      }
      for (const list of recipesByProduct.values()) {
        list.sort((a, b) => a.ingredient.name.localeCompare(b.ingredient.name, 'vi'));
      }

      const assembled = products
        .map((p) => ({
          ...p,
          category: categoryMap.get(p.categoryId) || null,
          kitchenStation: stationMap.get(p.kitchenStationId) || null,
          recipes: recipesByProduct.get(p.id) || [],
          modifiers: modsByProduct.get(p.id) || [],
        }))
        .sort((a, b) => {
          const orderDiff = (a.category?.displayOrder ?? 0) - (b.category?.displayOrder ?? 0);
          if (orderDiff !== 0) return orderDiff;
          return a.name.localeCompare(b.name, 'vi');
        });

      this.menuCache = {
        data: assembled,
        expiresAt: Date.now() + MENU_CACHE_TTL_MS,
      };
      return assembled;
    })().finally(() => {
      this.menuInFlight = null;
    });

    return this.menuInFlight;
  }

  /** Lấy toàn bộ thực đơn kèm danh mục, trạm bếp, định lượng BOM và nhóm tùy chọn (Size, Độ cay, Topping) */
  async getMenu(
    categoryId?: string,
    stationId?: string,
    search?: string,
    onlyAvailable = false,
  ) {
    const fullMenu = await this.loadFullMenu();
    if (!categoryId && !stationId && !search && !onlyAvailable) {
      return fullMenu;
    }

    const searchLower = search?.trim().toLowerCase();
    return fullMenu.filter((item) => {
      if (categoryId && item.categoryId !== categoryId) return false;
      if (stationId && item.kitchenStationId !== stationId) return false;
      if (onlyAvailable && !item.isAvailable) return false;
      if (searchLower && !item.name.toLowerCase().includes(searchLower)) return false;
      return true;
    });
  }

  /** Lấy danh sách danh mục món ăn */
  async getCategories() {
    return this.prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  /** Lấy danh sách các trạm bếp KDS */
  async getStations() {
    return this.prisma.kitchenStation.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  /** Chi tiết 1 món ăn, kèm công thức định lượng BOM và tuỳ chọn */
  async getProduct(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        kitchenStation: true,
        modifiers: {
          include: {
            modifierGroup: {
              include: {
                items: {
                  include: {
                    recipes: {
                      select: {
                        id: true,
                        ingredientId: true,
                        amountNeeded: true,
                        ingredient: {
                          select: { id: true, name: true, baseUnit: true },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        recipes: {
          include: {
            ingredient: true,
          },
          orderBy: {
            ingredient: { name: 'asc' },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Không tìm thấy món ăn với ID ${id}`);
    }

    return product;
  }

  /** Thêm món ăn mới */
  async createProduct(dto: CreateProductDto) {
    const [category, station] = await Promise.all([
      this.prisma.category.findUnique({ where: { id: dto.categoryId } }),
      this.prisma.kitchenStation.findUnique({ where: { id: dto.kitchenStationId } }),
    ]);

    if (!category) {
      throw new BadRequestException(`Danh mục với ID ${dto.categoryId} không tồn tại`);
    }
    if (!station) {
      throw new BadRequestException(`Trạm bếp với ID ${dto.kitchenStationId} không tồn tại`);
    }

    const created = await this.prisma.product.create({
      data: {
        name: dto.name,
        categoryId: dto.categoryId,
        kitchenStationId: dto.kitchenStationId,
        price: dto.price,
        description: dto.description,
        pictureLink: dto.pictureLink,
        isAvailable: dto.isAvailable ?? true,
        standardPrepMinutes: dto.standardPrepMinutes ?? 15,
      },
      include: {
        category: true,
        kitchenStation: true,
      },
    });
    this.invalidateMenuCache();
    return created;
  }

  /** Cập nhật thông tin món ăn */
  async updateProduct(id: string, dto: UpdateProductDto) {
    await this.getProduct(id);

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        name: dto.name,
        categoryId: dto.categoryId,
        kitchenStationId: dto.kitchenStationId,
        price: dto.price,
        description: dto.description,
        pictureLink: dto.pictureLink,
        isAvailable: dto.isAvailable,
        standardPrepMinutes: dto.standardPrepMinutes,
      },
      include: {
        category: true,
        kitchenStation: true,
      },
    });
    this.invalidateMenuCache();
    return updated;
  }

  /** Bật/tắt trạng thái mở bán món ăn nhanh chóng */
  async toggleAvailability(id: string, isAvailable: boolean) {
    await this.getProduct(id);

    const updated = await this.prisma.product.update({
      where: { id },
      data: { isAvailable },
      select: {
        id: true,
        name: true,
        isAvailable: true,
      },
    });
    this.invalidateMenuCache();
    return updated;
  }

  /** Tạo danh mục món ăn mới */
  async createCategory(dto: CreateCategoryDto) {
    const created = await this.prisma.category.create({
      data: {
        name: dto.name,
        description: dto.description,
        displayOrder: dto.displayOrder ?? 0,
      },
    });
    this.invalidateMenuCache();
    return created;
  }
}
