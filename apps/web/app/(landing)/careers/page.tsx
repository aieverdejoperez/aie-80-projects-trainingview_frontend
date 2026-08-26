'use client';

import { Icon } from '@/components/ui/icon';
import { JOBS, JOB_AREAS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

// PAGE-R001.C016-carreras-list — Hero + filtros + lista de vacantes + CTA de CV.
//
// POR QUÉ SE REESCRIBIÓ EL LAYOUT
//
// La versión anterior era una transcripción literal del marco de Figma 8454:66, con los
// anchos del artboard metidos en el código: `px-20` en las tres secciones, `h-[360px]` en
// el hero, `text-5xl` en el h1 y `w-[1280px]` tanto en la lista de vacantes como en la
// tarjeta de CV. A 360 px de ancho eso no encoge — el tema declara `overflow-x: clip` en
// app/theme.css:224, así que lo que se sale NO produce barra de scroll: se recorta y
// desaparece sin dejar rastro. Medido en beta a 360×780: `scrollWidth` seguía valiendo 360
// y aun así las tarjetas de vacante se veían como filas blancas vacías, porque todo su
// contenido caía en x > 360. El h1 a `text-5xl` partía una palabra por línea.
//
// El criterio del arreglo es móvil primero, el mismo que ya está aplicado en /cases y
// /company: una sola columna hasta `lg`, anchos por `max-w` en vez de `w`, padding
// escalando 20 -> 32 -> 48 -> 80 px, alturas fijas solo a partir de `lg`, y las filas
// horizontales apiladas (`flex-col lg:flex-row`). El artboard de escritorio queda idéntico
// a partir de `lg`.

export default function CarrerasPage() {
  const [active, setActive] = useState<string>('all');

  const filtered = useMemo(() => {
    if (active === 'all') return JOBS;
    if (active === 'remote') return JOBS.filter((j) => j.location === 'remote');
    if (active === 'hybrid-palma') return JOBS.filter((j) => j.location === 'hybrid-palma');
    return JOBS.filter((j) => j.area === active);
  }, [active]);

  return (
    <div data-page-id="PAGE-R001.C016-carreras-list" data-figma-frame="R001.C016">
      <section
        className="flex h-auto min-h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[360px] lg:px-20 lg:py-0"
        data-component-id="CMP-R001.C016-LND-CarrerasHero"
      >
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Carreras
        </span>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          Construye con nosotros la plataforma deportiva del futuro.
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Buscamos talento sport-tech remoto y on-site (Palma de Mallorca). Equity, autonomía
          radical y una misión que importa.
        </p>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-6 sm:px-8 md:px-12 lg:px-20"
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
                  className={`flex h-[36px] items-center rounded-[var(--radius-md)] px-3 text-xs font-semibold transition-colors duration-150 ease-out sm:h-[40px] sm:px-4 sm:text-sm ${
                    isActive
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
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
        className="flex flex-col items-center bg-[var(--color-surface)] px-5 pb-14 sm:px-8 md:px-12 lg:px-20 lg:pb-20"
        data-component-id="CMP-R001.C016-LND-JobList"
      >
        <ul className="flex w-full max-w-[1280px] flex-col gap-3">
          {filtered.map((j) => (
            <li key={j.slug} data-component-id="CMP-LND-JobCard">
              <Link
                href={`${ROUTES.landing.careers()}/${j.slug}`}
                className="flex flex-col items-start gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
              >
                <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
                  <h3 className="text-lg font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-xl">
                    {j.title}
                  </h3>
                  {/* flex-wrap: cinco metadatos en una fila rígida se salían del viewport
                      de 360 y quedaban recortados por el overflow-x: clip del tema. */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--color-text-muted)]">
                    {/* Lima de FONDO, tinta --color-on-primary. Nunca lima sobre lima. */}
                    <span className="rounded-sm bg-[var(--color-accent)] px-2 py-0.5 font-bold text-[var(--color-on-primary)]">
                      {j.areaLabel}
                    </span>
                    <span>{j.locationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{j.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{j.salary}</span>
                  </div>
                  <p className="text-sm text-[var(--color-text)]">{j.meta}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[color:var(--color-text-strong)] sm:text-base">
                  Ver detalle
                  <Icon name="arrow-right" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div
          className="mt-8 flex w-full max-w-[1280px] flex-col items-start gap-5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 sm:p-8 lg:mt-10 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
          data-component-id="CMP-LND-CSVCard"
        >
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-lg font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-xl">
              ¿No ves tu rol?
            </h3>
            <p className="text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
              Mándanos tu CV. Si encajas, te contactaremos cuando abramos la posición.
            </p>
          </div>
          <a
            href="mailto:carreras@trainingview.es?subject=CV%20espontáneo"
            className="flex h-[48px] w-full max-w-[280px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-base font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[220px]"
          >
            Envía tu CV
          </a>
        </div>
      </section>
    </div>
  );
}
