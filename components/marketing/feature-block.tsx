// CMP-R001.C003-LND-FeatureBlock — réplica fiel feature blocks alternados Figma 8454:14.
// Layout: 1440×560, padding 100×80, gap 80. Texto 520×360 + visual 680×360.
// Direction alterna text-left/visual-right vs visual-left/text-right.

interface FeatureBlockProps {
  id: string;
  direction: 'text-left' | 'visual-left';
  eyebrow: string;
  title: string;
  body: string;
  bullets: string[];
  visualLabel: string;
  bgWarm?: boolean;
}

export function FeatureBlock({
  id,
  direction,
  eyebrow,
  title,
  body,
  bullets,
  visualLabel,
  bgWarm = false,
}: FeatureBlockProps) {
  const isVisualLeft = direction === 'visual-left';
  return (
    <section
      className={`flex h-[560px] w-full items-center gap-[80px] px-[80px] py-[100px] ${bgWarm ? 'bg-[var(--color-bg)]' : 'bg-[var(--color-surface)]'}`}
      data-component-id="CMP-R001.C003-LND-FeatureBlock"
      data-feature-id={id}
    >
      <div
        className={`flex w-full max-w-[1280px] mx-auto items-center gap-[80px] ${isVisualLeft ? 'flex-row-reverse' : ''}`}
      >
        <div className="flex h-[360px] w-[520px] flex-col gap-[28px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            {eyebrow}
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-[36px] font-bold leading-[1.2] text-[var(--color-primary)]">
            {title}
          </h2>
          <p className="text-[15px] leading-[1.55] text-[var(--color-text)]">{body}</p>
          <ul className="flex flex-col gap-[10px]">
            {bullets.map((b) => (
              <li
                key={b}
                className="flex items-start gap-[10px] text-[13px] leading-[1.5] text-[var(--color-text)]"
              >
                <span
                  className="mt-[6px] h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-training)]"
                  aria-hidden="true"
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="flex h-[360px] w-[680px] flex-col gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px]"
          aria-hidden="true"
        >
          <div className="flex items-center gap-[8px]">
            <span className="h-[10px] w-[10px] rounded-full bg-[var(--color-danger)]" />
            <span className="h-[10px] w-[10px] rounded-full bg-[var(--color-warn)]" />
            <span className="h-[10px] w-[10px] rounded-full bg-[var(--color-success)]" />
            <span className="ml-1 text-[11px] font-medium text-[var(--color-text-faint)]">
              {visualLabel}
            </span>
          </div>
          <div
            className="flex h-[284px] w-full items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-border-soft)]"
            aria-label={`Vista preview ${title}`}
          >
            <span className="text-[12px] font-medium text-[var(--color-text-faint)]">
              Captura representativa de la funcionalidad
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
