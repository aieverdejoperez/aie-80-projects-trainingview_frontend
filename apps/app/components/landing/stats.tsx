// CMP-R001.C001-LND-Stats — réplica fiel del Figma 11240:289 (Sec-Stats).
// Banda horizontal de 4 KPIs (1280×141) sobre fondo de superficie.
// 4 columnas de 296px separadas por divisores verticales. Cada KPI: número display 32px bold
// (el 2.º en accent) + label 13px text-muted, centrados. Responsive: 2×2 en móvil, 4 en md+.

const STATS = [
  { value: '+12.000', label: 'Atletas activos', accent: false },
  { value: '2,4M', label: 'Sesiones al mes', accent: true },
  { value: '8', label: 'Deportes', accent: false },
  { value: '99,9%', label: 'Uptime', accent: false },
] as const;

export function Stats() {
  return (
    <section
      className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-9 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Stats"
      data-figma-node="11240:289"
    >
      <dl className="grid w-full max-w-[1280px] grid-cols-2 gap-y-10 md:grid-cols-4 md:gap-y-0">
        {STATS.map((stat, idx) => (
          <div
            key={stat.label}
            className={`flex flex-col items-center gap-1.5 px-6 text-center ${
              idx > 0 ? 'md:border-l md:border-[var(--color-border)]' : ''
            }`}
          >
            <dt className="sr-only">{stat.label}</dt>
            <dd className="flex flex-col items-center gap-1.5">
              <span
                className={`font-[family-name:var(--font-display)] text-[32px] font-bold leading-none ${
                  stat.accent
                    ? 'text-[color:var(--color-primary-deep)]'
                    : 'text-[color:var(--color-text-strong)]'
                }`}
              >
                {stat.value}
              </span>
              <span className="text-sm font-medium text-[var(--color-text-muted)]">
                {stat.label}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
