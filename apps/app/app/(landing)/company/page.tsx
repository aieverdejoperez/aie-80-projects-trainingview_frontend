import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { PILLARS, TEAM } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// PAGE-R001.C015-empresa-about — réplica fiel del Figma 8454:62.

export const metadata = {
  title: 'TrainingView — Sobre nosotros',
  description:
    'Construimos la plataforma deportiva que siempre quisimos usar. Conoce VERDEJO PEREZ AIE.',
};

export default function EmpresaPage() {
  return (
    <div data-page-id="PAGE-R001.C015-empresa-about" data-figma-frame="R001.C015">
      <TopBar />
      <main>
        <section
          className="flex h-[360px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20"
          data-component-id="CMP-R001.C015-LND-EmpresaHero"
        >
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
            Sobre nosotros
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            Construimos la plataforma deportiva que siempre quisimos usar.
          </h1>
          <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
            Somos VERDEJO PEREZ AIE. Una agrupación de profesionales del deporte y la tecnología que
            decidió arreglar la fragmentación del entrenamiento digital.
          </p>
        </section>

        <section className="flex flex-col items-center bg-[var(--color-surface)] px-20 py-20">
          <blockquote className="flex w-[880px] flex-col gap-4">
            <p className="font-[family-name:var(--font-display)] text-3xl font-bold leading-snug text-[color:var(--color-text-strong)]">
              «El deportista actual vive fragmentado entre apps que no se hablan. Una para
              registrar, otra para planificar, un Excel del entrenador, un WhatsApp del equipo.
              Decidimos eliminar esa fragmentación.»
            </p>
            <footer className="text-sm text-[var(--color-text-muted)]">
              — Marti Verdejo, founder & CEO
            </footer>
          </blockquote>
        </section>

        <section className="flex flex-col items-center gap-10 bg-[var(--color-bg)] px-20 py-20">
          <header className="flex flex-col items-center gap-3">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
              Tres pilares
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
              Nuestra arquitectura de valor
            </h2>
          </header>
          <div className="grid grid-cols-3 gap-6">
            {PILLARS.map((p) => (
              <article
                key={p.title}
                className="flex h-[360px] w-[410px] flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8"
                data-component-id="CMP-LND-PillarCard"
              >
                <span className="text-5xl" aria-hidden="true">
                  {p.emoji}
                </span>
                <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
                  {p.title}
                </h3>
                <p className="text-base leading-normal text-[var(--color-text)]">{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-10 bg-[var(--color-surface)] px-20 py-20">
          <header className="flex flex-col items-center gap-3">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
              Equipo
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
              Quién está detrás
            </h2>
          </header>
          <div className="grid grid-cols-4 gap-6">
            {TEAM.map((m) => (
              <article
                key={m.initials}
                className="flex w-[280px] flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center"
                data-component-id="CMP-LND-TeamCard"
              >
                <span
                  className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-[var(--color-primary)] text-3xl font-bold text-[var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  {m.initials}
                </span>
                <h3 className="text-md font-bold text-[color:var(--color-text-strong)]">
                  {m.name}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
                  {m.role}
                </p>
                <p className="text-sm leading-normal text-[var(--color-text)]">{m.bio}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-5 bg-[var(--color-bg)] px-20 py-20">
          <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
            ¿Quieres unirte al equipo?
          </h2>
          <div className="flex items-center gap-3">
            <Link
              href={ROUTES.landing.careers()}
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-md font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Ver vacantes
            </Link>
            <Link
              href={ROUTES.landing.contact()}
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Contacta
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
