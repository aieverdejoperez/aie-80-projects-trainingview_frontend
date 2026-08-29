import { CompanyPillarGlyph } from '@/components/marketing/company-pillar-glyph';
import { PILLARS, QUICK_FACTS, TEAM } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import Image from 'next/image';

// PAGE-R001.C015-empresa-about — Hero + ficha + cita + pilares + equipo + CTA.
//
// DOS COSAS CAMBIARON RESPECTO A LA TRANSCRIPCIÓN DEL FIGMA 8454:62
//
// 1) Responsive. El artboard traía sus anchos literales dentro del código: `px-20` en las
//    cinco secciones, `h-[360px]` en el hero y, el peor, `w-[880px]` en la cita del CEO.
//    A 360 px de ancho (Huawei P30) eso no encoge — el tema declara `overflow-x: clip` en
//    app/theme.css:224, así que lo que se sale no genera scroll: se recorta y desaparece
//    sin dejar rastro. Los dos botones del CTA sumaban 200+200+12 = 412 px en una fila:
//    el segundo quedaba fuera de pantalla. Ahora se apilan hasta `sm`.
//
// 2) La página no decía qué es la empresa. Hablaba de la visión, de los pilares y del
//    equipo, pero no de la entidad: ni año, ni sede, ni sector, ni en qué fase está. Esos
//    cuatro datos ya estaban escritos y publicados en /press (`QUICK_FACTS`), así que se
//    reutiliza esa MISMA constante en lugar de copiar los valores aquí. Un hecho vive en
//    un sitio; si mañana cambia el estado a "lanzado", cambia en las dos páginas a la vez.

export const metadata = {
  title: 'TrainingView — Sobre nosotros',
  description:
    'Construimos la plataforma deportiva que siempre quisimos usar. Conoce VERDEJO PEREZ AIE.',
};

export default function EmpresaPage() {
  return (
    <div data-page-id="PAGE-R001.C015-empresa-about" data-figma-frame="R001.C015">
      <section
        className="flex h-auto min-h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[360px] lg:px-20 lg:py-0"
        data-component-id="CMP-R001.C015-LND-EmpresaHero"
      >
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Sobre nosotros
        </span>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          Construimos la plataforma deportiva que siempre quisimos usar.
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Somos VERDEJO PEREZ AIE. Una agrupación de profesionales del deporte y la tecnología que
          decidió arreglar la fragmentación del entrenamiento digital.
        </p>
      </section>

      <section
        className="flex justify-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10"
        data-component-id="CMP-LND-CompanyFacts"
      >
        <dl className="grid w-full max-w-[1280px] grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {QUICK_FACTS.map((f) => (
            <div
              key={f.title}
              className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6"
            >
              <dt className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                {f.title}
              </dt>
              <dd className="font-[family-name:var(--font-display)] text-xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-2xl">
                {f.value}
              </dd>
              <dd className="text-xs leading-snug text-[var(--color-text-muted)]">{f.sub}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col items-center bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <blockquote className="flex w-full max-w-[880px] flex-col gap-4 border-l-[3px] border-[var(--color-primary)] pl-5 sm:pl-8">
          <p className="font-[family-name:var(--font-display)] text-xl font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-2xl lg:text-3xl">
            «El deportista actual vive fragmentado entre apps que no se hablan. Una para registrar,
            otra para planificar, un Excel del entrenador, un WhatsApp del equipo. Decidimos
            eliminar esa fragmentación.»
          </p>
          <footer className="text-sm text-[var(--color-text-muted)]">
            — Martí V., CEO y fundador
          </footer>
        </blockquote>
      </section>

      <section className="flex flex-col items-center gap-8 bg-[var(--color-surface)] px-5 py-14 sm:gap-10 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <header className="flex flex-col items-center gap-3">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
            Cuatro pilares
          </span>
          <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
            Nuestra arquitectura de valor
          </h2>
        </header>
        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <article
              key={p.title}
              className="flex w-full flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] sm:p-8"
              data-component-id="CMP-LND-PillarCard"
            >
              <span
                className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)] sm:h-[64px] sm:w-[64px]"
                aria-hidden="true"
              >
                <CompanyPillarGlyph name={p.icon} />
              </span>
              <h3 className="text-lg font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-xl">
                {p.title}
              </h3>
              <p className="text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
                {p.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:gap-10 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <header className="flex flex-col items-center gap-3">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
            Equipo
          </span>
          <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
            Quién está detrás
          </h2>
        </header>
        <div className="grid w-full max-w-[1280px] grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {TEAM.map((m) => (
            <article
              key={m.initials}
              className="group flex w-full flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center transition-[border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-lg)] sm:p-6"
              data-component-id="CMP-LND-TeamCard"
            >
              {/* Retrato real, el mismo que publica aieverdejoperez.com. El aro lima se
                  enciende al pasar el ratón: es la única pieza de la tarjeta que puede
                  moverse sin desplazar el texto. */}
              <span className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-full ring-2 ring-[var(--color-border)] transition-[box-shadow] duration-200 ease-out group-hover:ring-[var(--color-primary)] sm:h-[112px] sm:w-[112px]">
                <Image
                  src={m.photo}
                  alt={m.name}
                  fill
                  sizes="112px"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
              </span>
              <h3 className="text-md font-bold leading-tight text-[color:var(--color-text-strong)]">
                {m.name}
              </h3>
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                {m.role}
              </p>
              <p className="text-sm leading-normal text-[var(--color-text)]">{m.bio}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center gap-5 bg-[var(--color-surface)] px-5 py-14 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <h2 className="max-w-[22ch] text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
          ¿Quieres unirte al equipo?
        </h2>
        <p className="max-w-[60ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
          Publicamos las vacantes abiertas con su rango salarial. Y si prefieres ver antes lo que
          hacemos, empieza por los{' '}
          <Link
            href={ROUTES.landing.cases()}
            className="font-semibold text-[color:var(--color-text-strong)] underline underline-offset-2 hover:text-[var(--color-primary-deep)]"
          >
            casos de clubs y federaciones
          </Link>
          .
        </p>
        <div className="flex w-full max-w-[420px] flex-col items-stretch gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
          <Link
            href={ROUTES.landing.careers()}
            className="flex h-[52px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px]"
          >
            Ver vacantes
          </Link>
          <Link
            href={ROUTES.landing.contact()}
            className="flex h-[52px] w-full items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-6 text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px]"
          >
            Contacta
          </Link>
        </div>
      </section>
    </div>
  );
}
