'use client';

import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { JOBS, JOB_AREAS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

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
          className="flex h-[360px] flex-col items-center justify-center gap-[16px] bg-[var(--color-bg)] px-[80px]"
          data-component-id="CMP-R001.C016-LND-CarrerasHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            Carreras
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
            Construye con nosotros la plataforma deportiva del futuro.
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
            Buscamos talento sport-tech remoto y on-site (Valencia). Equity, autonomía radical y una
            misión que importa.
          </p>
        </section>

        <section
          className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[24px]"
          data-component-id="CMP-LND-FilterChip"
        >
          <ul
            role="tablist"
            aria-label="Filtrar por área"
            className="flex flex-wrap items-center justify-center gap-[8px]"
          >
            {JOB_AREAS.map((a) => {
              const isActive = a.id === active;
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActive(a.id)}
                    className={`flex h-[40px] items-center rounded-[var(--radius-md)] px-[16px] text-[13px] font-semibold transition-colors duration-150 ease-out ${
                      isActive
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/40'
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40`}
                  >
                    {a.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] pb-[80px]"
          data-component-id="CMP-R001.C016-LND-JobList"
        >
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {filtered.map((j) => (
              <li key={j.slug} data-component-id="CMP-LND-JobCard">
                <Link
                  href={`${ROUTES.landing.careers()}/${j.slug}`}
                  className="flex items-center justify-between gap-[24px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <div className="flex flex-1 flex-col gap-[8px]">
                    <h3 className="text-[20px] font-bold text-[var(--color-primary)]">{j.title}</h3>
                    <div className="flex items-center gap-[12px] text-[12px] text-[var(--color-text-muted)]">
                      <span className="rounded-[4px] bg-[var(--color-accent)] px-[8px] py-[2px] font-bold text-[var(--color-primary-deep)]">
                        {j.areaLabel}
                      </span>
                      <span>{j.locationLabel}</span>
                      <span>·</span>
                      <span>{j.type}</span>
                      <span>·</span>
                      <span>{j.salary}</span>
                    </div>
                    <p className="text-[13px] text-[var(--color-text)]">{j.meta}</p>
                  </div>
                  <span className="text-[14px] font-semibold text-[var(--color-primary)]">
                    Ver detalle →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div
            className="mt-[40px] flex w-[1280px] items-center justify-between gap-[24px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-[32px]"
            data-component-id="CMP-LND-CSVCard"
          >
            <div className="flex flex-col gap-[6px]">
              <h3 className="text-[20px] font-bold text-[var(--color-primary)]">¿No ves tu rol?</h3>
              <p className="text-[14px] text-[var(--color-text)]">
                Mándanos tu CV. Si encajas, te contactaremos cuando abramos la posición.
              </p>
            </div>
            <a
              href="mailto:carreras@trainingview.com?subject=CV%20espontáneo"
              className="flex h-[48px] w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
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
