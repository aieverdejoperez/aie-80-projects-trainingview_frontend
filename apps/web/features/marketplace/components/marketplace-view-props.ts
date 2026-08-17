// marketplace-view-props.ts — contrato visual de la pantalla marketplace (R042).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. El container rellena estos campos; el view es PURO.

import type { CartItem, CartResponse } from '../api/contracts/cart.contract';
import type { Product, ProductCategory } from '../api/contracts/products.contract';

export type { CartItem, CartResponse, Product, ProductCategory };

export interface MarketplaceViewProps {
  // ── Catálogo ────────────────────────────────────────────────────────────
  products: Product[];
  /** Categorías disponibles para el filtro (de la respuesta del backend). */
  categories: string[];
  /** Categoría seleccionada (null = todas). Estado controlado por el container. */
  selectedCategory: ProductCategory | null;
  productsLoading: boolean;
  productsError: boolean;
  /** id del producto con un "Añadir" en curso (o null). */
  addingProductId: string | null;

  // ── Carrito ─────────────────────────────────────────────────────────────
  cart: CartResponse | null;
  cartLoading: boolean;
  cartError: boolean;
  /** id del producto con un "Quitar" en curso (o null). */
  removingProductId: string | null;
  /** Checkout en curso. */
  checkoutPending: boolean;

  // ── Eventos (out) ─────────────────────────────────────────────────────────
  onSelectCategory: (category: ProductCategory | null) => void;
  onAddToCart: (product: Product) => void;
  onRemoveFromCart: (item: CartItem) => void;
  onCheckout: () => void;
  /** Abrir el detalle de un producto (opcional en v0). */
  onOpenProduct?: (product: Product) => void;
}
