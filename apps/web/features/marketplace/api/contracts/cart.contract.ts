// API contract — carrito del marketplace (R042)
//   GET    marketplace/cart                       → estado del carrito
//   POST   marketplace/cart/items                 → añadir línea
//   PATCH  marketplace/cart/items/{productId}     → cambiar cantidad
//   DELETE marketplace/cart/items/{productId}     → quitar línea
//
// ⚠️ FRONTEND-FIRST (shape preliminar, validar con diseño Laurent): el backend
// (AppApi) NO expone todavía el carrito. Este contrato + su mock MSW son la SPEC
// EJECUTABLE que el backend (Pedro) debe implementar contra
// `/api/v1/marketplace/cart`. Hasta entonces MSW sirve desde el fixture local;
// al implementar la ruta real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase. Dinero: SIEMPRE en céntimos enteros (`priceCents`,
// `subtotalCents`) + `currency` ISO-4217 (len 3). Las cantidades son enteros ≥1.
//
// strict-by-default: todos los objetos `.strict()`; el fixture valida contra
// estos schemas. Las mutaciones devuelven el carrito completo recalculado (el
// container no recompone totales en cliente — el backend es la fuente de verdad).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

/** Línea del carrito. Snapshot ligero del producto + cantidad. */
export const CartItemSchema = z
  .object({
    productId: z.string().min(1),
    name: z.string().min(1),
    priceCents: z.number().int().min(0),
    quantity: z.number().int().min(1),
  })
  .strict();
export type CartItem = z.infer<typeof CartItemSchema>;

// ─── Respuesta ───────────────────────────────────────────────────────────────

/** Estado del carrito: líneas + subtotal recalculado por el backend. */
export const CartResponseSchema = z
  .object({
    items: z.array(CartItemSchema),
    subtotalCents: z.number().int().min(0),
    currency: z.string().length(3),
  })
  .strict();
export type CartResponse = z.infer<typeof CartResponseSchema>;

// ─── Requests ──────────────────────────────────────────────────────────────

/** Body de POST marketplace/cart/items — añade una línea al carrito. */
export const AddCartItemRequestSchema = z
  .object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1),
  })
  .strict();
export type AddCartItemRequest = z.infer<typeof AddCartItemRequestSchema>;

/** Body de PATCH marketplace/cart/items/{productId} — cambia la cantidad. */
export const UpdateCartItemRequestSchema = z
  .object({
    quantity: z.number().int().min(1),
  })
  .strict();
export type UpdateCartItemRequest = z.infer<typeof UpdateCartItemRequestSchema>;

/** Args del hook/fn de update: el id va en la URL, la cantidad en el body. */
export interface UpdateCartItemArgs {
  productId: string;
  quantity: number;
}

// ─── Fns de transporte ───────────────────────────────────────────────────────

/** GET marketplace/cart — estado actual del carrito. */
export async function getCart(): Promise<CartResponse> {
  const response = await apiClient.get('marketplace/cart').json();
  return CartResponseSchema.parse(response);
}

/** POST marketplace/cart/items — añade una línea; devuelve el carrito recalculado. */
export async function addCartItem(body: AddCartItemRequest): Promise<CartResponse> {
  const parsed = AddCartItemRequestSchema.parse(body);
  const response = await apiClient.post('marketplace/cart/items', { json: parsed }).json();
  return CartResponseSchema.parse(response);
}

/** PATCH marketplace/cart/items/{productId} — cambia cantidad; devuelve el carrito. */
export async function updateCartItem({
  productId,
  quantity,
}: UpdateCartItemArgs): Promise<CartResponse> {
  const parsed = UpdateCartItemRequestSchema.parse({ quantity });
  const response = await apiClient
    .patch(`marketplace/cart/items/${productId}`, { json: parsed })
    .json();
  return CartResponseSchema.parse(response);
}

/** DELETE marketplace/cart/items/{productId} — quita la línea; devuelve el carrito. */
export async function removeCartItem(productId: string): Promise<CartResponse> {
  const response = await apiClient.delete(`marketplace/cart/items/${productId}`).json();
  return CartResponseSchema.parse(response);
}
