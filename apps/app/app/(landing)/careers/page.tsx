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
          className="flex h-[360px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20"
          data-component-id="CMP-R001.C016-LND-CarrerasHero"
        >
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
            Carreras
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            Construye con nosotros la plataforma deportiva del futuro.
          </h1>
          <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
            Buscamos talento sport-tech remoto y on-site (Valencia). Equity, autonomía radical y una
            misión que importa.
          </p>
        </section>

        <section
          className="flex flex-col items-center bg-[var(--color-surface)] px-20 py-6"
          data-component-id="CMP-LND-FilterChip"
        >
          <ul
            role="tablist"
            aria-label="Filtrar por área"
            className="flex flex-wrap items-center justify-center gap-2"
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
                    className={`flex h-[40px] items-center rounded-[var(--radius-md)] px-4 text-sm font-semibold transition-colors duration-150 ease-out ${
                      isActive
                        ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)]'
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
          className="flex flex-col items-center bg-[var(--color-surface)] px-20 pb-20"
          data-component-id="CMP-R001.C016-LND-JobList"
        >
          <ul className="flex w-[1280px] flex-col gap-3">
            {filtered.map((j) => (
              <li key={j.slug} data-component-id="CMP-LND-JobCard">
                <Link
                  href={`${ROUTES.landing.careers()}/${j.slug}`}
                  className="flex items-center justify-between gap-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <div className="flex flex-1 flex-col gap-2">
                    <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
                      {j.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                      <span className="rounded-sm bg-[var(--color-accent)] px-2 py-0.5 font-bold text-[var(--color-primary-deep)]">
                        {j.areaLabel}
                      </span>
                      <span>{j.locationLabel}</span>
                      <span>·</span>
                      <span>{j.type}</span>
                      <span>·</span>
                      <span>{j.salary}</span>
                    </div>
                    <p className="text-sm text-[var(--color-text)]">{j.meta}</p>
                  </div>
                  <span className="text-base font-semibold text-[color:var(--color-text-strong)]">
                    Ver detalle →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div
            className="mt-10 flex w-[1280px] items-center justify-between gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-8"
            data-component-id="CMP-LND-CSVCard"
          >
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
                ¿No ves tu rol?
              </h3>
              <p className="text-base text-[var(--color-text)]">
                Mándanos tu CV. Si encajas, te contactaremos cuando abramos la posición.
              </p>
            </div>
            <a
              href="mailto:carreras@trainingview.com?subject=CV%20espontáneo"
              className="flex h-[48px] w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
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
