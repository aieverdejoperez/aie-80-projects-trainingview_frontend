import { CompanyPillarGlyph } from '@/components/marketing/company-pillar-glyph';
import { PILLARS, QUICK_FACTS, TEAM } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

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
//
// 3) Cinco de las ocho fichas del equipo no eran personas. «Marketing Lead», «AI Science
//    Lead», «Ops Lead», «Growth Lead» y «Data Lead» llevaban las iniciales sacadas del
//    propio título del puesto (MD, AS, OP, GR, DT) y una bio que describe funciones, no
//    una trayectoria. Puestas bajo «Quién está detrás» junto a las tres reales, y con el
//    mismo avatar lima, un visitante cuenta ocho personas donde hay tres. No se borran:
//    `TeamMember.kind` las marca y la página las presenta en su propio bloque, con borde
//    discontinuo y el rótulo «Sin cubrir».

export const metadata = {
  title: 'TrainingView — Sobre nosotros',
  description:
    'Construimos la plataforma deportiva que siempre quisimos usar. Conoce VERDEJO PEREZ AIE.',
};

// Derivado, nunca escrito a mano: quien añada a alguien al equipo solo cambia su `kind`
// en `lib/data/company.ts` y la ficha se muda sola de bloque.
const PERSONAS = TEAM.filter((m) => m.kind === 'persona');
const PUESTOS = TEAM.filter((m) => m.kind === 'puesto');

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
            — Marti Verdejo, founder &amp; CEO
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
              className="flex w-full flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-bg)] p-6 sm:p-8 lg:min-h-[360px]"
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
        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {PERSONAS.map((m) => (
            <article
              key={m.initials}
              className="flex w-full flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center sm:p-6"
              data-component-id="CMP-LND-TeamCard"
            >
              {/* Lima de FONDO, tinta --color-on-primary. Nunca lima sobre lima. */}
              <span
                className="flex h-[80px] w-[80px] items-center justify-center rounded-full bg-[var(--color-primary)] font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--color-on-primary)] sm:h-[96px] sm:w-[96px] sm:text-3xl"
                aria-hidden="true"
              >
                {m.initials}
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

        {PUESTOS.length > 0 ? (
          <div className="flex w-full max-w-[1280px] flex-col items-center gap-6 border-t border-[var(--color-border)] pt-10">
            <header className="flex flex-col items-center gap-2">
              <h3 className="text-center font-[family-name:var(--font-display)] text-xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-2xl">
                Funciones que aún no tienen titular
              </h3>
              <p className="max-w-[60ch] text-center text-sm leading-normal text-[var(--color-text-muted)]">
                Las mantenemos a la vista porque describen cómo está pensado el equipo, no quién lo
                forma hoy.
              </p>
            </header>
            <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {PUESTOS.map((m) => (
                <li
                  key={m.initials}
                  className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  data-component-id="CMP-LND-TeamOpenRole"
                >
                  <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                    Sin cubrir
                  </span>
                  <h4 className="text-sm font-bold leading-tight text-[color:var(--color-text-strong)]">
                    {m.role}
                  </h4>
                  <p className="text-xs leading-normal text-[var(--color-text)]">{m.bio}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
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
            className="flex h-[52px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px]"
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
