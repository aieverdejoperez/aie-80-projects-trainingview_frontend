'use client';

import type { BillingInterval } from '@/lib/data/pricing';

// CMP-R001.C002-PricingMonthlyAnnualToggle — Toggle de facturación del hero.
//
// Compacto y con la MISMA forma que el control de segmento (pastilla redonda, activo en
// tinta), porque van uno al lado del otro: son dos ejes de la misma decisión. Antes era
// una barra de 360×52 con otro radio, otro relleno y el activo en lima; puestos juntos
// parecían de dos pantallas distintas.
//
// El badge decía «-17%» fijo. No cuadra en todos los planes: sale 16,7 % en Pro, Elite,
// Starter y Business, pero 14,1 % en Coach Pro y 15,1 % en Health Pro. Un porcentaje que
// solo vale para cuatro de siete es un dato falso para los otros tres. Pasa a «hasta
// 2 meses», que sí es cierto para todos, y el ahorro EXACTO en euros lo dice cada
// tarjeta calculándolo de su propio precio.

interface PricingMonthlyAnnualToggleProps {
  interval: BillingInterval;
  onChange: (i: BillingInterval) => void;
}

export function PricingMonthlyAnnualToggle({
  interval,
  onChange,
}: PricingMonthlyAnnualToggleProps) {
  const base =
    'rounded-full px-[18px] py-2.5 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40';
  const activo = 'bg-[var(--color-text-strong)] text-[var(--color-surface)]';
  const inactivo =
    'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]';

  return (
    <div
      role="radiogroup"
      aria-label="Intervalo de facturación"
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
      data-component-id="CMP-R001.C002-PricingMonthlyAnnualToggle"
    >
      {/* biome-ignore lint/a11y/useSemanticElements: control segmentado. El patrón
          WAI-ARIA correcto aquí es radiogroup + role="radio" con aria-checked; un
          <input type="radio"> no puede llevar el estilo de pastilla sin envolverlo
          en un label y rehacer el componente. */}
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'monthly'}
        onClick={() => onChange('monthly')}
        className={`${base} ${interval === 'monthly' ? activo : inactivo}`}
      >
        Mensual
      </button>
      {/* biome-ignore lint/a11y/useSemanticElements: ver la nota del botón anterior. */}
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'annual'}
        onClick={() => onChange('annual')}
        className={`${base} flex items-center gap-2 ${interval === 'annual' ? activo : inactivo}`}
      >
        Anual
        <span className="flex h-[18px] items-center whitespace-nowrap rounded-full bg-[var(--color-primary)] px-2 text-2xs font-bold text-[var(--color-on-primary)]">
          hasta 2 meses
        </span>
      </button>
    </div>
  );
}
