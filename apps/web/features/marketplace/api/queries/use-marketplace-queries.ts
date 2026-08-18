// marketplace — TanStack Query hooks de lectura (catálogo + carrito).
//
// Envuelven las fns de los contratos products/cart. Hooks puros: solo la network
// call + el state de query. Los side effects de UI viven en el container.

import { useQuery } from '@tanstack/react-query';

import { type CartResponse, getCart } from '../contracts/cart.contract';
import {
  type ProductDetailResponse,
  type ProductsRequest,
  type ProductsResponse,
  getProduct,
  getProducts,
} from '../contracts/products.contract';

export const MARKETPLACE_PRODUCTS_QUERY_KEY = ['marketplace', 'products'] as const;
export const MARKETPLACE_CART_QUERY_KEY = ['marketplace', 'cart'] as const;

/** GET marketplace/products — catálogo (filtrable por categoría). */
export function useProductsQuery(params?: ProductsRequest) {
  return useQuery<ProductsResponse>({
    queryKey: [...MARKETPLACE_PRODUCTS_QUERY_KEY, params ?? {}],
    queryFn: () => getProducts(params),
    staleTime: 60 * 1000,
  });
}

/** GET marketplace/products/{id} — detalle de un producto. */
export function useProductQuery(id: string) {
  return useQuery<ProductDetailResponse>({
    queryKey: [...MARKETPLACE_PRODUCTS_QUERY_KEY, id],
    queryFn: () => getProduct(id),
    staleTime: 60 * 1000,
    enabled: id.length > 0,
  });
}

/** GET marketplace/cart — estado del carrito. */
export function useCartQuery() {
  return useQuery<CartResponse>({
    queryKey: MARKETPLACE_CART_QUERY_KEY,
    queryFn: getCart,
    staleTime: 10 * 1000,
  });
}
