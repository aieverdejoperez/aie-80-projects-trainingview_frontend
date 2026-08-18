'use client';

// figma-frame: /marketplace
// marketplace-view.tsx — visual PURO del marketplace (R042). Recibe
// MarketplaceViewProps; NO importa api/ runtime (B8, solo tipos). v0
// estructura-antes-de-mockup: diseño refina contra el contrato estable.

import { MARKETPLACE_DICTIONARIES } from '@/lib/i18n/dictionaries/marketplace';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type {
  CartItem,
  MarketplaceViewProps,
  Product,
  ProductCategory,
} from './marketplace-view-props';

const CATEGORY_LABEL: Record<ProductCategory, string> = {
  nutrition: 'Nutrición',
  gear: 'Material',
  training_plan: 'Planes',
  apparel: 'Ropa',
  accessory: 'Accesorios',
};

/** Etiqueta legible para una categoría; cae al raw string si no está mapeada. */
function categoryLabel(value: string): string {
  return (CATEGORY_LABEL as Record<string, string>)[value] ?? value;
}

/** Formatea céntimos enteros + ISO-4217 a la divisa local española. */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

export function MarketplaceView({
  products,
  categories,
  selectedCategory,
  productsLoading,
  productsError,
  addingProductId,
  cart,
  cartLoading,
  cartError,
  removingProductId,
  checkoutPending,
  onSelectCategory,
  onAddToCart,
  onRemoveFromCart,
  onCheckout,
  onOpenProduct,
}: MarketplaceViewProps) {
  const t = useDict(MARKETPLACE_DICTIONARIES);
  return (
    <div
      data-page-id="PAGE-R042-marketplace"
      data-figma-frame="R042"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Marketplace
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R042
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Marketplace
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          Nutrición, material, planes de entrenamiento, ropa y accesorios.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        {/* ── Catálogo ─────────────────────────────────────────────── */}
        <section className="flex flex-col gap-4">
          {categories.length > 0 ? (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t.filter_aria}
            >
              <FilterChip
                label={t.filter_all}
                active={selectedCategory === null}
                onSelect={() => onSelectCategory(null)}
              />
              {categories.map((category) => (
                <FilterChip
                  key={category}
                  label={categoryLabel(category)}
                  active={selectedCategory === category}
                  onSelect={() => onSelectCategory(category as ProductCategory)}
                />
              ))}
            </div>
          ) : null}

          {productsLoading ? (
            <ProductsSkeleton />
          ) : productsError ? (
            <EmptyBox>{t.catalog_error}</EmptyBox>
          ) : products.length === 0 ? (
            <EmptyBox>{t.catalog_empty}</EmptyBox>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard
                    product={product}
                    adding={addingProductId === product.id}
                    onAdd={onAddToCart}
                    onOpen={onOpenProduct}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Resumen del carrito ──────────────────────────────────── */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <CartSummary
            cart={cart}
            loading={cartLoading}
            error={cartError}
            removingProductId={removingProductId}
            checkoutPending={checkoutPending}
            onRemove={onRemoveFromCart}
            onCheckout={onCheckout}
          />
        </aside>
      </div>
    </div>
  );
}

// ─── Tarjeta de producto ───────────────────────────────────────────────────

interface ProductCardProps {
  product: Product;
  adding: boolean;
  onAdd: (product: Product) => void;
  onOpen?: (product: Product) => void;
}

function ProductCard({ product, adding, onAdd, onOpen }: ProductCardProps) {
  return (
    <Card padding="none" className="h-full overflow-hidden">
      <CardBody className="h-full gap-0 p-0">
        {/* Imagen placeholder (v0: sin imágenes reales). */}
        <div className="flex aspect-[4/3] w-full items-center justify-center bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]">
          <Icon name="bag" size={28} />
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <Pill tone="neutral" variant="outline">
              {categoryLabel(product.category)}
            </Pill>
            {!product.inStock ? (
              <Pill tone="danger" variant="outline">
                Agotado
              </Pill>
            ) : null}
          </div>

          {onOpen ? (
            <Button
              eventId="marketplace.product.open"
              eventProps={{ category: product.category }}
              variant="link"
              onClick={() => onOpen(product)}
              className="justify-start text-left"
            >
              <ProductName name={product.name} interactive />
            </Button>
          ) : (
            <ProductName name={product.name} />
          )}

          {product.description ? (
            <Text size="sm" tone="muted" className="line-clamp-2">
              {product.description}
            </Text>
          ) : null}

          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <Text size="base" weight="semibold" tone="strong">
              {formatMoney(product.priceCents, product.currency)}
            </Text>
            <Button
              eventId="marketplace.cart.add"
              eventProps={{ category: product.category }}
              size="sm"
              loading={adding}
              disabled={!product.inStock}
              onClick={() => onAdd(product)}
            >
              Añadir
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

function ProductName({ name, interactive = false }: { name: string; interactive?: boolean }) {
  return (
    <Text
      as="span"
      size="sm"
      weight="semibold"
      tone="strong"
      className={
        interactive ? 'line-clamp-2 hover:text-[color:var(--color-text-strong)]' : 'line-clamp-2'
      }
    >
      {name}
    </Text>
  );
}

// ─── Resumen del carrito ───────────────────────────────────────────────────

interface CartSummaryProps {
  cart: MarketplaceViewProps['cart'];
  loading: boolean;
  error: boolean;
  removingProductId: string | null;
  checkoutPending: boolean;
  onRemove: (item: CartItem) => void;
  onCheckout: () => void;
}

function CartSummary({
  cart,
  loading,
  error,
  removingProductId,
  checkoutPending,
  onRemove,
  onCheckout,
}: CartSummaryProps) {
  const items = cart?.items ?? [];
  const isEmpty = !loading && !error && items.length === 0;

  return (
    <Card>
      <CardBody className="gap-4">
        <div className="flex items-center gap-2">
          <Icon name="bag" size={18} />
          <Text as="h3" size="base" weight="semibold" tone="strong">
            Tu carrito
          </Text>
          {items.length > 0 ? (
            <Pill tone="primary" variant="solid">
              {items.length}
            </Pill>
          ) : null}
        </div>

        {loading ? (
          <CartSkeleton />
        ) : error ? (
          <Text size="sm" tone="muted">
            No se pudo cargar el carrito.
          </Text>
        ) : isEmpty ? (
          <Text size="sm" tone="muted">
            Tu carrito está vacío. Añade productos del catálogo.
          </Text>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
              {items.map((item) => (
                <li key={item.productId} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Text size="sm" weight="medium" tone="base" className="truncate">
                      {item.name}
                    </Text>
                    <Text size="xs" tone="muted">
                      {item.quantity} × {formatMoney(item.priceCents, cart?.currency ?? 'EUR')}
                    </Text>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Text size="sm" weight="semibold" tone="strong">
                      {formatMoney(item.priceCents * item.quantity, cart?.currency ?? 'EUR')}
                    </Text>
                    <Button
                      eventId="marketplace.cart.remove"
                      variant="ghost"
                      size="sm"
                      loading={removingProductId === item.productId}
                      onClick={() => onRemove(item)}
                    >
                      Quitar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-[color:var(--color-border)] pt-3">
              <Text size="sm" tone="muted">
                Subtotal
              </Text>
              <Text size="lg" weight="bold" tone="strong">
                {formatMoney(cart?.subtotalCents ?? 0, cart?.currency ?? 'EUR')}
              </Text>
            </div>

            <Button
              eventId="marketplace.checkout.submit"
              fullWidth
              loading={checkoutPending}
              onClick={onCheckout}
            >
              Tramitar pedido
            </Button>
          </>
        )}
      </CardBody>
    </Card>
  );
}

// ─── Chip de filtro ────────────────────────────────────────────────────────
// Pill clicable (no es CTA → no lleva eventId; B4 prohíbe el elemento button
// crudo). Filtro puro de categoría; el estado vive en el container.

interface FilterChipProps {
  label: string;
  active: boolean;
  onSelect: () => void;
}

function FilterChip({ label, active, onSelect }: FilterChipProps) {
  return (
    <Pill
      role="button"
      tabIndex={0}
      aria-pressed={active}
      tone={active ? 'primary' : 'neutral'}
      variant={active ? 'solid' : 'outline'}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      className="cursor-pointer"
    >
      {label}
    </Pill>
  );
}

// ─── Auxiliares de estado ──────────────────────────────────────────────────

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ProductsSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li
          key={i}
          className="h-[280px] animate-pulse rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}

function CartSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-12 animate-pulse rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </div>
  );
}
