// marketplace — TanStack Query hooks de mutación (carrito + checkout).
//
// Envuelven las fns de los contratos cart/checkout. Las mutaciones de carrito
// devuelven el carrito recalculado por el backend; tras éxito invalidan la query
// del carrito para que la UI refleje el nuevo estado. El resto de side effects
// (router, toasts, tracking) viven en el container vía onSuccess/onError.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type AddCartItemRequest,
  type CartResponse,
  type UpdateCartItemArgs,
  addCartItem,
  removeCartItem,
  updateCartItem,
} from '../contracts/cart.contract';
import {
  type CheckoutRequest,
  type CheckoutResponse,
  postCheckout,
} from '../contracts/checkout.contract';
import { MARKETPLACE_CART_QUERY_KEY } from './use-marketplace-queries';

export interface UseAddToCartMutationOptions {
  onSuccess?: (data: CartResponse) => void;
  onError?: (error: unknown) => void;
}

export function useAddToCartMutation(options: UseAddToCartMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<CartResponse, unknown, AddCartItemRequest>({
    mutationFn: (input) => addCartItem(input),
    onSuccess: (data) => {
      queryClient.setQueryData(MARKETPLACE_CART_QUERY_KEY, data);
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseUpdateCartItemMutationOptions {
  onSuccess?: (data: CartResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateCartItemMutation(options: UseUpdateCartItemMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<CartResponse, unknown, UpdateCartItemArgs>({
    mutationFn: (input) => updateCartItem(input),
    onSuccess: (data) => {
      queryClient.setQueryData(MARKETPLACE_CART_QUERY_KEY, data);
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseRemoveCartItemMutationOptions {
  onSuccess?: (data: CartResponse) => void;
  onError?: (error: unknown) => void;
}

export function useRemoveCartItemMutation(options: UseRemoveCartItemMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<CartResponse, unknown, string>({
    mutationFn: (productId) => removeCartItem(productId),
    onSuccess: (data) => {
      queryClient.setQueryData(MARKETPLACE_CART_QUERY_KEY, data);
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseCheckoutMutationOptions {
  onSuccess?: (data: CheckoutResponse) => void;
  onError?: (error: unknown) => void;
}

export function useCheckoutMutation(options: UseCheckoutMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<CheckoutResponse, unknown, CheckoutRequest | undefined>({
    mutationFn: (input) => postCheckout(input ?? {}),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: MARKETPLACE_CART_QUERY_KEY });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
