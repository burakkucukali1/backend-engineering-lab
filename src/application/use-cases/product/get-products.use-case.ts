import type { ProductRepository } from "../../../domain/repositories/product.repository.js";
import type { CacheService } from "../../cache/cache.service.js";
import {
  deserializeProduct,
  serializeProduct,
  type CachedProduct,
} from "../../cache/product-cache.mapper.js";

interface CachedProductList {
  data: CachedProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class GetProductsUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(page = 1, limit = 10) {
    if (
      !Number.isInteger(page) ||
      page <= 0 ||
      !Number.isInteger(limit) ||
      limit <= 0
    ) {
      throw new Error("Invalid pagination parameters");
    }

    const cacheKey = `products:list:page:${page}:limit:${limit}`;

    const cachedResult =
      await this.cacheService.get<CachedProductList>(cacheKey);

    if (cachedResult) {
      return {
        data: cachedResult.data.map(deserializeProduct),
        pagination: cachedResult.pagination,
      };
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.productRepository.findAll(skip, limit),
      this.productRepository.count(),
    ]);

    const result = {
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.cacheService.set(
      cacheKey,
      {
        data: products.map(serializeProduct),
        pagination: result.pagination,
      },
      120,
    );

    return result;
  }
}
