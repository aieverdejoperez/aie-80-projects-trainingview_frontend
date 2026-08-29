// API contract — GET marketplace/products · GET marketplace/products/{id}
//
// Catálogo de productos del marketplace de TrainingView (R042): nutrición,
// material, planes de entrenamiento, ropa y accesorios. Listado filtrable por
// categoría + detalle de un producto.
//
// ⚠️ FRONTEND-FIRST (shape preliminar, validar con diseño Laurent): el backend
// (AppApi) NO expone todavía ninguna ruta de marketplace. Este contrato + su mock
// MSW son la SPEC EJECUTABLE que el backend (Pedro) debe implementar contra
// `GET /api/v1/marketplace/products` y `GET /api/v1/marketplace/products/{id}`.
// Hasta entonces MSW sirve la respuesta desde el fixture local; al implementar la
// ruta real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase (el host .NET serializa camelCase por defecto).
// Dinero: SIEMPRE en céntimos enteros (`priceCents`) + `currency` ISO-4217 (len 3).
//   Nunca floats para importes — evita errores de redondeo en el carrito/checkout.
//
// strict-by-default: el mock/fixture ES la spec → strict-match. Todos los objetos
// llevan `.strict()` (un campo inesperado en la respuesta del backend real falla
// ruidoso, no silencioso). Los `.optional()` son shape genuino del catálogo
// (imageUrl/rating pueden faltar en un producto), no laxitud tolerada.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

/** Categorías del catálogo. Enum cerrado: una categoría nueva exige tocar el contrato. */
export const ProductCategorySchema = z.enum([
  'nutrition',
  'gear',
  'training_plan',
  'apparel',
  'accessory',
]);
export type ProductCategory = z.infer<typeof ProductCategorySchema>;

/** Producto del catálogo (shape de listado y de detalle). */
export const ProductSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    priceCents: z.number().int().min(0),
    currency: z.string().length(3),
    category: ProductCategorySchema,
    imageUrl: z.string().url().nullable().optional(),
    rating: z.number().min(0).max(5).optional(),
    inStock: z.boolean(),
  })
  .strict();
export type Product = z.infer<typeof ProductSchema>;

// ─── Respuestas ──────────────────────────────────────────────────────────────

/** Listado del catálogo: productos + categorías disponibles para el filtro. */
export const ProductsResponseSchema = z
  .object({
    products: z.array(ProductSchema),
    categories: z.array(z.string()),
  })
  .strict();
export type ProductsResponse = z.infer<typeof ProductsResponseSchema>;

/** Detalle de un producto. */
export const ProductDetailResponseSchema = ProductSchema;
export type ProductDetailResponse = z.infer<typeof ProductDetailResponseSchema>;

// ─── Requests ──────────────────────────────────────────────────────────────

export interface ProductsRequest {
  /** Filtra el listado por categoría. Opcional → backend devuelve todo el catálogo. */
  category?: ProductCategory;
}

/**
 * GET marketplace/products — catálogo filtrable por categoría.
 * Parsea la respuesta con el schema strict.
 */
export async function getProducts(params?: ProductsRequest): Promise<ProductsResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.category) searchParams.category = params.category;

  const response = await apiClient.get('marketplace/products', { searchParams }).json();
  return ProductsResponseSchema.parse(response);
}

/**
 * GET marketplace/products/{id} — detalle de un producto.
 * Parsea la respuesta con el schema strict.
 */
export async function getProduct(productId: string): Promise<ProductDetailResponse> {
  const response = await apiClient.get(`marketplace/products/${productId}`).json();
  return ProductDetailResponseSchema.parse(response);
}
