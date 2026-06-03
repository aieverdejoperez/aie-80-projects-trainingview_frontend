import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { HELP_CATEGORIES, POPULAR_ARTICLES } from '@/lib/data/helphub';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// PAGE-R001.C018-soporte-helphub — réplica fiel del Figma 8455:2.

export const metadata = {
  title: 'TrainingView — Centro de ayuda',
  description:
    'Encuentra tutoriales, guías y soluciones para empezar, integrar Garmin/Strava, usar SIKU AI y más.',
};

export default function SoportePage() {
  return (
    <div data-page-id="PAGE-R001.C018-soporte-helphub" data-figma-frame="R001.C018">
      <TopBar />
      <main>
        <section
          className="flex h-[440px] flex-col items-center justify-center gap-[20px] bg-[var(--color-bg)] px-[80px]"
          data-component-id="CMP-LND-HelpSearchHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            Centro de ayuda
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
            ¿En qué podemos ayudarte?
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
            Encuentra tutoriales, guías y soluciones a las dudas más frecuentes.
          </p>
          <form
            action={`${ROUTES.landing.support()}/buscar`}
            method="get"
            className="flex h-[56px] w-[640px] items-center gap-[8px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-[20px] pr-[8px]"
          >
            <span aria-hidden="true" className="text-[18px] text-[var(--color-text-muted)]">
              🔍
            </span>
            <input
              type="search"
              name="q"
              placeholder='Busca: ej. "cómo conectar Garmin", "facturación anual", "SIKU AI"...'
              aria-label="Buscar en el centro de ayuda"
              className="flex-1 bg-transparent text-[14px] text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none"
            />
            <button
              type="submit"
              className="flex h-[40px] w-[140px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Buscar
            </button>
          </form>
        </section>

        <section
          className="flex flex-col items-center gap-[40px] bg-[var(--color-surface)] px-[80px] py-[80px]"
          data-component-id="CMP-LND-HelpCategoryGrid"
        >
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[var(--color-primary)]">
            Explora por categoría
          </h2>
          <div className="grid grid-cols-3 gap-[24px]">
            {HELP_CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`${ROUTES.landing.support()}/categoria/${c.slug}`}
                className="flex h-[208px] w-[410px] flex-col gap-[12px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                data-component-id="CMP-LND-HelpCategoryCard"
              >
                <span className="text-[40px]" aria-hidden="true">
                  {c.emoji}
                </span>
                <h3 className="text-[18px] font-bold text-[var(--color-primary)]">{c.title}</h3>
                <p className="flex-1 text-[13px] text-[var(--color-text)]">{c.desc}</p>
                <span className="text-[12px] font-semibold text-[var(--color-training)]">
                  {c.count} artículos →
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section
          className="flex flex-col items-center gap-[40px] bg-[var(--color-bg)] px-[80px] py-[80px]"
          data-component-id="CMP-LND-HelpPopularArticles"
        >
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[var(--color-primary)]">
            Artículos populares
          </h2>
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {POPULAR_ARTICLES.map((a) => (
              <li key={a.slug} data-component-id="CMP-LND-HelpArticleRow">
                <Link
                  href={`${ROUTES.landing.support()}/articulo/${a.slug}`}
                  className="flex items-center justify-between gap-[16px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[24px] py-[16px] transition-[border-color] duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                >
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[15px] font-semibold text-[var(--color-primary)]">
                      {a.title}
                    </span>
                    <span className="text-[12px] text-[var(--color-text-muted)]">
                      {a.category} · {a.readMin} min lectura
                    </span>
                  </div>
                  <span className="text-[12px] font-semibold text-[var(--color-training)]">
                    {a.views} vistas →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex h-[280px] flex-col items-center justify-center gap-[16px] bg-[var(--color-surface)] px-[80px]">
          <h2 className="font-[family-name:var(--font-display)] text-[28px] font-bold text-[var(--color-primary)]">
            ¿No encuentras lo que buscas?
          </h2>
          <p className="text-[14px] text-[var(--color-text)]">
            Nuestro equipo te responde en menos de 24h laborables.
          </p>
          <div className="flex items-center gap-[12px]">
            <Link
              href={ROUTES.landing.contact()}
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Contacta soporte
            </Link>
            <a
              href="https://status.trainingview.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[52px] w-[180px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[14px] font-semibold text-[var(--color-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Status del servicio
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
