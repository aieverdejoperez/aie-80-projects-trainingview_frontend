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
          className="flex h-[360px] flex-col items-center justify-center gap-[16px] bg-[var(--color-bg)] px-[80px]"
          data-component-id="CMP-R001.C015-LND-EmpresaHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            Sobre nosotros
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
            Construimos la plataforma deportiva que siempre quisimos usar.
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
            Somos VERDEJO PEREZ AIE. Una agrupación de profesionales del deporte y la tecnología que
            decidió arreglar la fragmentación del entrenamiento digital.
          </p>
        </section>

        <section className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[80px]">
          <blockquote className="flex w-[880px] flex-col gap-[16px]">
            <p className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.4] text-[var(--color-primary)]">
              «El deportista actual vive fragmentado entre apps que no se hablan. Una para
              registrar, otra para planificar, un Excel del entrenador, un WhatsApp del equipo.
              Decidimos eliminar esa fragmentación.»
            </p>
            <footer className="text-[13px] text-[var(--color-text-muted)]">
              — Marti Verdejo, founder & CEO
            </footer>
          </blockquote>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-[var(--color-bg)] px-[80px] py-[80px]">
          <header className="flex flex-col items-center gap-[12px]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-training)]">
              Tres pilares
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-[36px] font-bold text-[var(--color-primary)]">
              Nuestra arquitectura de valor
            </h2>
          </header>
          <div className="grid grid-cols-3 gap-[24px]">
            {PILLARS.map((p) => (
              <article
                key={p.title}
                className="flex h-[360px] w-[410px] flex-col gap-[16px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[32px]"
                data-component-id="CMP-LND-PillarCard"
              >
                <span className="text-[48px]" aria-hidden="true">
                  {p.emoji}
                </span>
                <h3 className="text-[20px] font-bold text-[var(--color-primary)]">{p.title}</h3>
                <p className="text-[14px] leading-[1.55] text-[var(--color-text)]">{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-[var(--color-surface)] px-[80px] py-[80px]">
          <header className="flex flex-col items-center gap-[12px]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-training)]">
              Equipo
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-[36px] font-bold text-[var(--color-primary)]">
              Quién está detrás
            </h2>
          </header>
          <div className="grid grid-cols-4 gap-[24px]">
            {TEAM.map((m) => (
              <article
                key={m.initials}
                className="flex w-[280px] flex-col items-center gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px] text-center"
                data-component-id="CMP-LND-TeamCard"
              >
                <span
                  className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-[var(--color-primary)] text-[28px] font-bold text-white"
                  aria-hidden="true"
                >
                  {m.initials}
                </span>
                <h3 className="text-[16px] font-bold text-[var(--color-primary)]">{m.name}</h3>
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-training)]">
                  {m.role}
                </p>
                <p className="text-[13px] leading-[1.5] text-[var(--color-text)]">{m.bio}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-[20px] bg-[var(--color-bg)] px-[80px] py-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[var(--color-primary)]">
            ¿Quieres unirte al equipo?
          </h2>
          <div className="flex items-center gap-[12px]">
            <Link
              href={ROUTES.landing.careers()}
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Ver vacantes
            </Link>
            <Link
              href={ROUTES.landing.contact()}
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[15px] font-semibold text-[var(--color-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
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
