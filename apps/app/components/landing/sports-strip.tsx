// CMP-R001.C001-LND-SportsStrip — réplica fiel del Figma 8454:6 / 8458:137 Sports.
// h=280 · bg-[var(--color-surface)] · py-72 px-80 · gap-32.
// H2 28px bold navy centered + 8 cards 140×72 (bg #fbfbf9 border #e5e5e5 rounded-12, gap 24): emoji 24px + name 12px semibold navy.

const SPORTS = [
  { emoji: '🏊', name: 'Natación' },
  { emoji: '🚴', name: 'Ciclismo' },
  { emoji: '🏃', name: 'Running' },
  { emoji: '🏆', name: 'Triatlón' },
  { emoji: '🛶', name: 'Piragüismo' },
  { emoji: '🥾', name: 'Trail' },
  { emoji: '⛰️', name: 'Senderismo' },
  { emoji: '💪', name: 'Fuerza' },
];

export function SportsStrip() {
  return (
    <section
      className="flex min-h-[280px] flex-col items-center gap-8 bg-[var(--color-surface)] px-6 py-[72px] md:px-12 lg:px-20"
      id="deportes"
      data-component-id="CMP-R001.C001-LND-SportsStrip"
      data-figma-node="8458:137"
      aria-label="Deportes soportados"
    >
      <h2 className="w-full max-w-[1280px] text-center font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
        8 deportes soportados al lanzamiento
      </h2>
      <ul className="flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-6">
        {SPORTS.map((s) => (
          <li
            key={s.name}
            className="flex h-[72px] w-[140px] flex-col items-center gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] pt-3"
          >
            <span className="text-2xl" aria-hidden="true">
              {s.emoji}
            </span>
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              {s.name}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
