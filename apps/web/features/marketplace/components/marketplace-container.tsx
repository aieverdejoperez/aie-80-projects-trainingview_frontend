'use client';

// marketplace-container.tsx — wiring del marketplace (R042). Cablea las queries
// (productos + carrito) y las mutaciones (add/remove/checkout). El filtro por
// categoría es estado local (useState). Renderiza <MarketplaceView/>.

import { useState } from 'react';

import type { CartItem } from '../api/contracts/cart.contract';
import type { Product, ProductCategory } from '../api/contracts/products.contract';
import {
  useAddToCartMutation,
  useCartQuery,
  useCheckoutMutation,
  useProductsQuery,
  useRemoveCartItemMutation,
} from '../api/queries';
import { MarketplaceView } from './marketplace-view';

export function MarketplaceContainer() {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | null>(null);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [removingProductId, setRemovingProductId] = useState<string | null>(null);

  const productsQuery = useProductsQuery(
    selectedCategory ? { category: selectedCategory } : undefined,
  );
  const cartQuery = useCartQuery();

  const addToCart = useAddToCartMutation();
  const removeFromCart = useRemoveCartItemMutation();
  const checkout = useCheckoutMutation();

  const handleAddToCart = (product: Product) => {
    setAddingProductId(product.id);
    addToCart.mutate(
      { productId: product.id, quantity: 1 },
      { onSettled: () => setAddingProductId(null) },
    );
  };

  const handleRemoveFromCart = (item: CartItem) => {
    setRemovingProductId(item.productId);
    removeFromCart.mutate(item.productId, {
      onSettled: () => setRemovingProductId(null),
    });
  };

  const handleCheckout = () => {
    checkout.mutate(undefined);
  };

  return (
    <MarketplaceView
      products={productsQuery.data?.products ?? []}
      categories={productsQuery.data?.categories ?? []}
      selectedCategory={selectedCategory}
      productsLoading={productsQuery.isPending}
      productsError={productsQuery.isError}
      addingProductId={addingProductId}
      cart={cartQuery.data ?? null}
      cartLoading={cartQuery.isPending}
      cartError={cartQuery.isError}
      removingProductId={removingProductId}
      checkoutPending={checkout.isPending}
      onSelectCategory={setSelectedCategory}
      onAddToCart={handleAddToCart}
      onRemoveFromCart={handleRemoveFromCart}
      onCheckout={handleCheckout}
    />
  );
}
