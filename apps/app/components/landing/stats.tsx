// CMP-R001.C001-LND-Stats — banda horizontal de 4 KPIs sobre fondo de superficie.
// py-80 px-80 · 4 columnas (responsive 2×2 móvil) · número display grande text-strong + label text-muted.

const STATS = [
  { value: '+12.000', label: 'Atletas activos' },
  { value: '2,4M', label: 'Sesiones al mes' },
  { value: '8', label: 'Deportes' },
  { value: '99,9%', label: 'Uptime' },
];

export function Stats() {
  return (
    <section
      className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-[80px] md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Stats"
    >
      <dl className="grid w-full max-w-[1280px] grid-cols-2 gap-y-12 md:grid-cols-4 md:gap-y-0">
        {STATS.map((stat, idx) => (
          <div
            key={stat.label}
            className={`flex flex-col items-center gap-2 px-6 text-center ${
              idx > 0 ? 'md:border-l md:border-[var(--color-border)]' : ''
            }`}
          >
            <dt className="sr-only">{stat.label}</dt>
            <dd className="flex flex-col items-center gap-2">
              <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-text-strong)]">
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
