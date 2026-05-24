// CMP-R001.C001-LND-Features — réplica fiel del Figma 8454:6 / 8458:98.
// h=880 · bg #fbfbf9 · py-120 px-80 · gap-64.
// FH (880×149): chip + H2 40px bold navy + subhead 17px centered.
// FG (1280×520): 2 rows × 3 cards × 410×248. Card: bg-[var(--color-surface)] border #e5e5e5 rounded-16 p-32, icon teal 56×56 + title 20px + body 14px.

const FEATURES = [
  {
    icon: '🤖',
    title: 'SIKU AI',
    desc: 'Genera sesiones personalizadas con lenguaje natural. Entiende periodización, zonas y notación técnica.',
  },
  {
    icon: '📅',
    title: 'Calendario inteligente',
    desc: 'Planifica, registra y visualiza tus entrenamientos en una vista semanal/mensual flexible.',
  },
  {
    icon: '📊',
    title: 'Performance Analytics',
    desc: 'CTL · ATL · TSB · ACWR · PRs. Toda la telemetría que necesitas para mejorar.',
  },
  {
    icon: '🛒',
    title: 'Train-Link Marketplace',
    desc: 'Encuentra entrenadores, fisios y nutricionistas certificados. Pagos integrados con Stripe Connect.',
  },
  {
    icon: '👥',
    title: 'Red social deportiva',
    desc: 'Comparte rutas, logros y conecta con la comunidad sin ruido externo.',
  },
  {
    icon: '🌐',
    title: 'Multi-deporte real',
    desc: '8 deportes desde el lanzamiento, modelo de datos unificado, integración con wearables y FIT export.',
  },
];

export function Features() {
  return (
    <section
      className="flex h-[880px] flex-col items-center gap-[64px] bg-[var(--color-bg)] px-[80px] py-[120px]"
      id="producto"
      data-component-id="CMP-R001.C001-LND-Features"
      data-figma-node="8458:98"
    >
      <header className="flex w-[880px] flex-col items-center gap-[16px]">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-[12px] py-[4px] text-[11px] font-bold text-[var(--color-primary-deep)]">
          PLATAFORMA COMPLETA
        </span>
        <h2 className="w-[880px] text-center font-[family-name:var(--font-display)] text-[40px] font-bold leading-[52px] text-[var(--color-primary)]">
          Todo lo que necesitas para entrenar mejor
        </h2>
        <p className="w-[720px] text-center text-[17px] leading-[26px] text-[var(--color-text)]">
          Una plataforma única donde convergen planificación, registro, análisis, socialización y
          marketplace profesional.
        </p>
      </header>

      <div className="flex w-[1280px] flex-col gap-[24px]">
        {[FEATURES.slice(0, 3), FEATURES.slice(3, 6)].map((row, rowIdx) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows are static partition
          <div key={rowIdx} className="flex h-[248px] w-[1280px] gap-[24px]">
            {row.map((f, colIdx) => (
              <article
                key={f.title}
                className="flex h-[248px] w-[410px] flex-col gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[32px] motion-safe:tv-fade-up"
                style={{ animationDelay: `${(rowIdx * 3 + colIdx) * 60}ms` }}
              >
                <span
                  className="flex h-[56px] w-[56px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent)] text-[28px]"
                  aria-hidden="true"
                >
                  {f.icon}
                </span>
                <h3 className="text-[20px] font-bold text-[var(--color-primary)]">{f.title}</h3>
                <p className="h-[72px] w-[346px] text-[14px] leading-[1.55] text-[var(--color-text)]">
                  {f.desc}
                </p>
              </article>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
