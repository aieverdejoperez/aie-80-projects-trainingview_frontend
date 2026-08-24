import { PricingAddonGlyph } from '@/components/pricing/pricing-addon-glyph';
import { ADDONS } from '@/lib/data/pricing';

// CMP-R001.C002-PricingAddons — réplica fiel del módulo Addons Figma 8458:409.
// 5 cards 244×316 gap 20.

export function PricingAddons() {
  return (
    <section
      className="flex w-full max-w-[1280px] flex-col items-center gap-10"
      data-component-id="CMP-R001.C002-PricingAddons"
      data-figma-node="8458:409"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
          Add-ons modulares
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-tight text-[color:var(--color-text-strong)]">
          Suma capacidades cuando las necesites
        </h2>
        <p className="max-w-[60ch] text-md leading-normal text-[var(--color-text)]">
          Activa packs específicos sobre tu plan base. Cancelables en cualquier momento.
        </p>
      </header>

      <ul className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {ADDONS.map((a) => (
          <li
            key={a.slug}
            className="flex min-h-[316px] w-full flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] bg-[var(--color-surface)] p-6 transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]"
          >
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
              aria-hidden="true"
            >
              <PricingAddonGlyph name={a.icon} />
            </span>
            <h3 className="text-md font-semibold text-[color:var(--color-text-strong)]">
              {a.name}
            </h3>
            <p className="flex-1 text-sm leading-normal text-[var(--color-text)]">{a.desc}</p>
            <div className="mt-auto">
              <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
                +€{a.pricePerMonth}
              </span>
              <span className="ml-1 text-xs text-[var(--color-text-muted)]">/mes</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
