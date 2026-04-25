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
      className={`flex h-[560px] w-full items-center gap-[80px] px-[80px] py-[100px] ${bgWarm ? 'bg-[#fbfbf9]' : 'bg-white'}`}
      data-component-id="CMP-R001.C003-LND-FeatureBlock"
      data-feature-id={id}
    >
      <div className={`flex w-full max-w-[1280px] mx-auto items-center gap-[80px] ${isVisualLeft ? 'flex-row-reverse' : ''}`}>
        <div className="flex h-[360px] w-[520px] flex-col gap-[28px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            {eyebrow}
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-[36px] font-bold leading-[1.2] text-[#1e3575]">
            {title}
          </h2>
          <p className="text-[15px] leading-[1.55] text-[#404040]">{body}</p>
          <ul className="flex flex-col gap-[10px]">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-[10px] text-[13px] leading-[1.5] text-[#404040]">
                <span
                  className="mt-[6px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#0d9488]"
                  aria-hidden="true"
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="flex h-[360px] w-[680px] flex-col gap-[12px] rounded-[16px] border border-[#e5e5e5] bg-white p-[24px]"
          aria-hidden="true"
        >
          <div className="flex items-center gap-[8px]">
            <span className="h-[10px] w-[10px] rounded-full bg-[#ff5e57]" />
            <span className="h-[10px] w-[10px] rounded-full bg-[#ffbd2e]" />
            <span className="h-[10px] w-[10px] rounded-full bg-[#29c740]" />
            <span className="ml-1 text-[11px] font-medium text-[#a3a3a3]">{visualLabel}</span>
          </div>
          <div
            className="flex h-[284px] w-full items-center justify-center rounded-[12px] bg-[#f5f5f5]"
            aria-label={`Vista preview ${title}`}
          >
            <span className="text-[12px] font-medium text-[#a3a3a3]">
              Captura representativa de la funcionalidad
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
