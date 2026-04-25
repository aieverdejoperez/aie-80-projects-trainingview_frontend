'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { JOB_AREAS, JOBS } from '@/lib/data/company';

// PAGE-R001.C016-carreras-list — réplica fiel del Figma 8454:66.

export default function CarrerasPage() {
  const [active, setActive] = useState<string>('all');

  const filtered = useMemo(() => {
    if (active === 'all') return JOBS;
    if (active === 'remote') return JOBS.filter((j) => j.location === 'remote');
    if (active === 'hybrid-valencia') return JOBS.filter((j) => j.location === 'hybrid-valencia');
    return JOBS.filter((j) => j.area === active);
  }, [active]);

  return (
    <div data-page-id="PAGE-R001.C016-carreras-list" data-figma-frame="R001.C016">
      <TopBar />
      <main>
        <section
          className="flex h-[360px] flex-col items-center justify-center gap-[16px] bg-[#fbfbf9] px-[80px]"
          data-component-id="CMP-R001.C016-LND-CarrerasHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            Carreras
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
            Construye con nosotros la plataforma deportiva del futuro.
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[#404040]">
            Buscamos talento sport-tech remoto y on-site (Valencia). Equity, autonomía radical y
            una misión que importa.
          </p>
        </section>

        <section
          className="flex flex-col items-center bg-white px-[80px] py-[24px]"
          data-component-id="CMP-LND-FilterChip"
        >
          <ul role="tablist" aria-label="Filtrar por área" className="flex flex-wrap items-center justify-center gap-[8px]">
            {JOB_AREAS.map((a) => {
              const isActive = a.id === active;
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActive(a.id)}
                    className={`flex h-[40px] items-center rounded-[8px] px-[16px] text-[13px] font-semibold transition-colors duration-150 ease-out ${
                      isActive
                        ? 'bg-[#1e3575] text-white'
                        : 'border border-[#e5e5e5] bg-white text-[#404040] hover:border-[#1e3575]/40'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40`}
                  >
                    {a.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="flex flex-col items-center bg-white px-[80px] pb-[80px]"
          data-component-id="CMP-R001.C016-LND-JobList"
        >
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {filtered.map((j) => (
              <li key={j.slug} data-component-id="CMP-LND-JobCard">
                <Link
                  href={`/empresa/carreras/${j.slug}`}
                  className="flex items-center justify-between gap-[24px] rounded-[12px] border border-[#e5e5e5] bg-white p-[24px] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#1e3575]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
                >
                  <div className="flex flex-1 flex-col gap-[8px]">
                    <h3 className="text-[20px] font-bold text-[#1e3575]">{j.title}</h3>
                    <div className="flex items-center gap-[12px] text-[12px] text-[#737373]">
                      <span className="rounded-[4px] bg-[#5eead4] px-[8px] py-[2px] font-bold text-[#142452]">
                        {j.areaLabel}
                      </span>
                      <span>{j.locationLabel}</span>
                      <span>·</span>
                      <span>{j.type}</span>
                      <span>·</span>
                      <span>{j.salary}</span>
                    </div>
                    <p className="text-[13px] text-[#404040]">{j.meta}</p>
                  </div>
                  <span className="text-[14px] font-semibold text-[#1e3575]">Ver detalle →</span>
                </Link>
              </li>
            ))}
          </ul>

          <div
            className="mt-[40px] flex w-[1280px] items-center justify-between gap-[24px] rounded-[16px] border border-[#e5e5e5] bg-[#fbfbf9] p-[32px]"
            data-component-id="CMP-LND-CSVCard"
          >
            <div className="flex flex-col gap-[6px]">
              <h3 className="text-[20px] font-bold text-[#1e3575]">¿No ves tu rol?</h3>
              <p className="text-[14px] text-[#404040]">
                Mándanos tu CV. Si encajas, te contactaremos cuando abramos la posición.
              </p>
            </div>
            <a
              href="mailto:carreras@trainingview.com?subject=CV%20espontáneo"
              className="flex h-[48px] w-[220px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              Envía tu CV
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
