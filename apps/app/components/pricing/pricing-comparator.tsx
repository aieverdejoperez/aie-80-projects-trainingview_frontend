import { PRICING_COMPARISON, type PricingComparisonRow } from '@/lib/data/pricing';
import { Check } from 'lucide-react';

// CMP-R001.C002-Comparator — tabla "Todo lo que incluye cada plan" (Figma 13394:7080).
// Cabecera onyx, columna Pro resaltada en lima. Responsive: scroll horizontal en
// móvil (min-w) — el contenedor recorta, no la página (body overflow-x: clip).

function Cell({ value }: { value: PricingComparisonRow['free'] }) {
  if (value === true) {
    return (
      <Check
        size={18}
        strokeWidth={2.4}
        aria-label="Incluido"
        className="mx-auto text-[var(--color-primary-deep)]"
      />
    );
  }
  if (value === false) {
    return (
      <span aria-label="No incluido" className="text-[var(--color-text-faint)]">
        —
      </span>
    );
  }
  return <span className="text-[color:var(--color-text)]">{value}</span>;
}

export function PricingComparator() {
  return (
    <div
      className="flex w-full max-w-[1280px] flex-col items-center gap-8"
      data-component-id="CMP-R001.C002-Comparator"
      data-figma-node="13394:7080"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
          Compara
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl">
          Todo lo que incluye cada plan.
        </h2>
      </header>

      <div className="w-full overflow-x-auto rounded-[var(--radius-xl)] border border-[var(--color-border)]">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-[var(--color-text-strong)]">
              <th className="px-6 py-4 text-left font-semibold text-[var(--color-surface)]">
                Características
              </th>
              <th className="px-6 py-4 text-center font-semibold text-[var(--color-surface)]">
                Free
              </th>
              <th className="px-6 py-4 text-center font-semibold text-[var(--color-primary)]">
                Pro
              </th>
              <th className="px-6 py-4 text-center font-semibold text-[var(--color-surface)]">
                Elite
              </th>
            </tr>
          </thead>
          <tbody>
            {PRICING_COMPARISON.map((row) => (
              <tr
                key={row.label}
                className="border-t border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <td className="px-6 py-3.5 font-medium text-[color:var(--color-text-strong)]">
                  {row.label}
                </td>
                <td className="px-6 py-3.5 text-center">
                  <Cell value={row.free} />
                </td>
                <td className="bg-[var(--color-primary)]/[0.04] px-6 py-3.5 text-center">
                  <Cell value={row.pro} />
                </td>
                <td className="px-6 py-3.5 text-center">
                  <Cell value={row.elite} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
