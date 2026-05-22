import { ADDONS } from '@/lib/data/pricing';

// CMP-R001.C002-PricingAddons — réplica fiel del módulo Addons Figma 8458:409.
// 5 cards 244×316 gap 20.

export function PricingAddons() {
  return (
    <section
      className="flex w-[1280px] flex-col items-center gap-[40px]"
      data-component-id="CMP-R001.C002-PricingAddons"
      data-figma-node="8458:409"
    >
      <header className="flex flex-col items-center gap-[12px] text-center">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-training)]">
          Add-ons modulares
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-[36px] font-bold leading-[1.15] text-[var(--color-primary)]">
          Suma capacidades cuando las necesites
        </h2>
        <p className="max-w-[60ch] text-[15px] leading-[1.55] text-[var(--color-text)]">
          Activa packs específicos sobre tu plan base. Cancelables en cualquier momento.
        </p>
      </header>

      <ul className="flex w-full items-stretch justify-center gap-[20px]">
        {ADDONS.map((a) => (
          <li
            key={a.slug}
            className="flex h-[316px] w-[244px] flex-col gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_28px_0_rgba(26,38,77,0.08)]"
          >
            <span className="text-[36px] leading-none" aria-hidden="true">
              {a.emoji}
            </span>
            <h3 className="text-[16px] font-semibold text-[var(--color-primary)]">{a.name}</h3>
            <p className="flex-1 text-[13px] leading-[1.5] text-[var(--color-text)]">{a.desc}</p>
            <div className="mt-auto">
              <span className="font-[family-name:var(--font-display)] text-[20px] font-bold text-[var(--color-primary)]">
                +€{a.pricePerMonth}
              </span>
              <span className="ml-[4px] text-[12px] text-[var(--color-text-muted)]">/mes</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
