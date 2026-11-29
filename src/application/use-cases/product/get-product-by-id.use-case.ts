import type { ProductRepository } from "../../../domain/repositories/product.repository.js";
import type { CacheService } from "../../cache/cache.service.js";
import {
  deserializeProduct,
  serializeProduct,
  type CachedProduct,
} from "../../cache/product-cache.mapper.js";
import { ProductNotFoundError } from "../../errors/product-not-found.error.js";

export class GetProductByIdUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Invalid product ID");
    }

    const cacheKey = `products:detail:${id}`;

    const cachedProduct = await this.cacheService.get<CachedProduct>(cacheKey);

    if (cachedProduct) {
      return deserializeProduct(cachedProduct);
    }

    const product = await this.productRepository.findById(id);

    if (!product) {
      throw new ProductNotFoundError();
    }

    await this.cacheService.set(cacheKey, serializeProduct(product), 300);

    return product;
  }
}
