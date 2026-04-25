import Link from 'next/link';
import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { CASES, HERO_STATS } from '@/lib/data/company';

// PAGE-R001.C021-casos-default — réplica fiel del Figma 8455:14.

export const metadata = {
  title: 'TrainingView — Casos de éxito',
  description: 'Equipos reales, resultados reales. Club Náutico Levante, Carlos M. Coaching, Federación Española de Piragüismo.',
};

export default function CasosPage() {
  return (
    <div data-page-id="PAGE-R001.C021-casos-default" data-figma-frame="R001.C021">
      <TopBar />
      <main>
        <section className="flex h-[360px] flex-col items-center justify-center gap-[16px] bg-[#fbfbf9] px-[80px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            Casos de éxito
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
            Equipos reales, resultados reales.
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] text-[#404040]">
            Cómo clubs, federaciones y entrenadores transforman su gestión con TrainingView.
          </p>
        </section>

        <section
          className="flex justify-center bg-white px-[80px] py-[40px]"
          data-component-id="CMP-LND-StatsBar"
        >
          <ul className="grid w-[1280px] grid-cols-4 gap-[24px]">
            {HERO_STATS.map((s) => (
              <li key={s.label} className="flex flex-col items-center gap-[6px] rounded-[12px] border border-[#e5e5e5] bg-white p-[24px]">
                <span className="font-[family-name:var(--font-display)] text-[40px] font-bold leading-none text-[#1e3575]">
                  {s.value}
                </span>
                <span className="text-center text-[12px] text-[#737373]">{s.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-[#fbfbf9] px-[80px] py-[80px]">
          {CASES.map((c) => (
            <article
              key={c.slug}
              className="flex w-[1280px] gap-[48px] rounded-[16px] border border-[#e5e5e5] bg-white p-[48px]"
              data-component-id="CMP-LND-CaseCard"
            >
              <div className="flex w-[420px] flex-col gap-[24px]">
                <span
                  className="flex h-[96px] w-[96px] items-center justify-center rounded-[16px] bg-[#1e3575] text-[28px] font-bold text-white"
                  aria-hidden="true"
                >
                  {c.initials}
                </span>
                <div className="flex flex-col gap-[6px]">
                  <h2 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-[#1e3575]">
                    {c.name}
                  </h2>
                  <p className="text-[13px] text-[#737373]">{c.sport}</p>
                </div>
                <div className="flex flex-col gap-[6px] rounded-[12px] bg-[#5eead4]/30 p-[20px]" data-component-id="CMP-LND-MetricBadge">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#142452]">
                    Resultado clave
                  </span>
                  <span className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-none text-[#0d9488]">
                    {c.metric}
                  </span>
                  <span className="text-[12px] text-[#142452]">{c.metricLabel}</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-[24px]">
                <blockquote className="text-[16px] italic leading-[1.55] text-[#1e3575]">
                  «{c.quote}»
                </blockquote>
                <div className="flex flex-col gap-[8px]">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
                    Cómo lo usan
                  </span>
                  <ul className="flex flex-col gap-[8px]">
                    {c.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-[10px] text-[13px] leading-[1.5] text-[#404040]">
                        <span className="mt-[8px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#0d9488]" aria-hidden="true" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="flex h-[280px] flex-col items-center justify-center gap-[16px] bg-white px-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[#1e3575]">
            ¿Quieres ser el próximo caso de éxito?
          </h2>
          <p className="text-center text-[14px] text-[#404040]">
            Demos personalizadas para clubs, federaciones y centros.
          </p>
          <Link
            href="/contact?intent=demo"
            className="flex h-[52px] w-[220px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
          >
            Solicita una demo
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
