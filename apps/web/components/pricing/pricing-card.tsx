import { Icon } from '@/components/ui/icon';
import {
  type BillingInterval,
  type PricingPlan,
  formatPrice,
  getPriceSuffix,
} from '@/lib/data/pricing';
import { Link } from '@/lib/i18n/link';

// CMP-R001.C002-PricingCard
//
// QUÉ CAMBIÓ Y POR QUÉ
//
// 1) El botón estaba AL FINAL, debajo de una lista de hasta nueve líneas. En el plan
//    Elite eso deja el CTA a más de 400 px del precio: para decidir hay que leerlo todo
//    y para actuar hay que volver a bajar. Sube justo debajo del precio, que es donde
//    se toma la decisión.
//
// 2) La lista mezclaba lo que SÍ entra con lo que NO, con el mismo peso visual y el
//    mismo color de texto. Nueve filas grises donde cuatro son negaciones no informan:
//    cansan. Ahora lo incluido va en tinta y lo excluido queda debajo, tachado en gris,
//    y se corta a tres para que ninguna tarjeta pase de seis líneas.
//
// 3) El plan destacado se distinguía solo por el borde. Ahora además cambia de fondo,
//    de sombra y de tratamiento del botón, que es lo que de verdad guía la mirada.
//
// 4) Con facturación anual, el precio mensual anterior se muestra tachado y se dice el
//    ahorro EXACTO en euros, calculado del propio dato (mensual x 12 - anual). No es un
//    porcentaje redondo escrito a mano: es la resta.

interface PricingCardProps {
  plan: PricingPlan;
  interval: BillingInterval;
  variant?: 'standard' | 'wide';
}

/**
 * Ahorro anual, YA FORMATEADO. `null` si el plan es gratis o a medida.
 *
 * Se redondea a céntimos antes de mostrarlo: `29.95 * 12 - 299.4` da en coma flotante
 * `60.39999999999998`, y eso es lo que se estaba pintando en la tarjeta de Coach Pro.
 * Y el separador decimal es la coma, como en el resto de precios del sitio.
 */
function ahorroAnual(plan: PricingPlan): string | null {
  if (plan.priceMonthly === null || plan.priceAnnual === null) return null;
  if (plan.priceMonthly === 0) return null;
  const dif = Math.round((plan.priceMonthly * 12 - plan.priceAnnual) * 100) / 100;
  if (dif <= 0) return null;
  // Sin decimales si son cero: «18 €» y no «18,00 €».
  const txt = Number.isInteger(dif) ? String(dif) : dif.toFixed(2);
  return txt.replace('.', ',');
}

/** Precio mensual con coma decimal, para la línea tachada. */
function mensualFormateado(plan: PricingPlan): string {
  const v = plan.priceMonthly ?? 0;
  return (Number.isInteger(v) ? String(v) : v.toFixed(2)).replace('.', ',');
}

export function PricingCard({ plan, interval, variant = 'standard' }: PricingCardProps) {
  const featured = plan.badge !== null;
  const price = formatPrice(plan, interval);
  const suffix = getPriceSuffix(plan, interval);
  const maxWidthClass = variant === 'wide' ? 'max-w-[600px]' : 'max-w-[380px]';
  const items = plan.featureMatrix ?? plan.features.map((label) => ({ label, included: true }));

  const incluidos = items.filter((i) => i.included);
  const excluidos = items.filter((i) => !i.included).slice(0, 3);
  const ahorro = interval === 'annual' ? ahorroAnual(plan) : null;
  const esGratis = plan.priceMonthly === 0;
  // Enterprise no tiene precio ('A medida'): no hay prueba de 14 días que ofrecer, hay
  // una conversación. Anunciarle una prueba con tarjeta es prometer un flujo que no
  // existe para ese plan.
  const esAMedida = plan.priceMonthly === null;

  return (
    <article
      className={`group relative flex w-full ${maxWidthClass} flex-col gap-4 rounded-[var(--radius-xl)] transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-lg)] ${
        featured
          ? 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-accent-soft)] p-6 shadow-[var(--shadow-lg)]'
          : 'border border-[var(--color-border)] bg-[var(--color-surface)] p-5 hover:border-[var(--color-primary)]/60'
      }`}
      data-component-id="CMP-R001.C002-PricingCard"
      data-plan={plan.slug}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
          {plan.name}
        </span>
        {plan.badge && (
          <span className="flex h-[22px] shrink-0 items-center rounded-full bg-[var(--color-primary)] px-2.5 text-2xs font-bold uppercase tracking-wide text-[var(--color-on-primary)]">
            {plan.badge}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-1.5">
          <span className="font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)] tabular-nums">
            {price}
          </span>
          <span className="text-sm text-[var(--color-text-muted)]">{suffix}</span>
        </div>
        {/* Línea de ahorro: solo aparece si la resta da positivo, así que nunca puede
            anunciar un descuento que el dato no sostenga. */}
        {ahorro !== null ? (
          <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-[var(--color-text-muted)]">
            <span className="line-through">€{mensualFormateado(plan)}/mes</span>
            <span className="font-semibold text-[var(--color-olive)]">{ahorro} € al año</span>
          </p>
        ) : (
          <p className="text-xs leading-snug text-[var(--color-text-muted)]">{plan.tagline}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Link
          href={plan.ctaHref}
          className={`flex h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
            featured
              ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-deep)]'
              : 'border-[1.5px] border-[var(--color-text-strong)] text-[color:var(--color-text-strong)] hover:bg-[var(--color-surface-muted)]'
          }`}
        >
          {plan.ctaLabel}
        </Link>
        <p className="text-center text-2xs text-[var(--color-text-muted)]">
          {esAMedida
            ? 'Presupuesto a medida · Sin compromiso'
            : esGratis
              ? 'Gratis para siempre · Sin tarjeta'
              : '14 días de prueba · Sin tarjeta'}
        </p>
      </div>

      <ul className="flex flex-1 flex-col gap-2 border-t border-[var(--color-border)] pt-4">
        {incluidos.map((it) => (
          <li
            key={it.label}
            className="flex items-start gap-2.5 text-sm leading-snug text-[color:var(--color-text)]"
          >
            <Icon
              name="check"
              size={14}
              strokeWidth={3}
              className="mt-0.5 shrink-0 text-[var(--color-olive)]"
            />
            <span className="min-w-0">{it.label}</span>
          </li>
        ))}
        {excluidos.map((it) => (
          <li
            key={it.label}
            className="flex items-start gap-2.5 text-sm leading-snug text-[var(--color-text-faint)]"
          >
            <Icon name="x" size={14} strokeWidth={3} className="mt-0.5 shrink-0" />
            <span className="min-w-0 line-through">{it.label}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
