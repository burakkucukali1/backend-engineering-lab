import { Product } from "../../domain/entities/product.entity.js";
import type { ProductProps } from "../../domain/entities/product.entity.js";

export interface CachedProduct {
  id: number;
  name: string;
  description: string | null;
  sku: string;
  price: number;
  categoryId: number;
  createdAt: string;
  updatedAt: string;
}

export function serializeProduct(product: Product): CachedProduct {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    sku: product.sku,
    price: product.price,
    categoryId: product.categoryId,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function deserializeProduct(data: CachedProduct): Product {
  const props: ProductProps = {
    id: data.id,
    name: data.name,
    description: data.description,
    sku: data.sku,
    price: data.price,
    categoryId: data.categoryId,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
  };

  return new Product(props);
}
