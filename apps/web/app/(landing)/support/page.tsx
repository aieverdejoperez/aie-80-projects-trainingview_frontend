import { FAQ_ITEMS } from '@/lib/data/faq';
import { HELP_CATEGORIES, type HelpCategoryIcon, POPULAR_ARTICLES } from '@/lib/data/helphub';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import {
  BarChart3,
  Bot,
  CalendarDays,
  CreditCard,
  type LucideIcon,
  Plug,
  Rocket,
  Search,
} from 'lucide-react';

const HELP_ICON: Record<HelpCategoryIcon, LucideIcon> = {
  start: Rocket,
  siku: Bot,
  calendar: CalendarDays,
  performance: BarChart3,
  integrations: Plug,
  billing: CreditCard,
};

// PAGE-R001.C018-soporte-helphub — réplica fiel del Figma 8455:2.

export const metadata = {
  title: 'TrainingView — Centro de ayuda',
  description:
    'Encuentra tutoriales, guías y soluciones para empezar, integrar Garmin/Strava, usar SIKU AI y más.',
};

export default function SoportePage() {
  return (
    <div data-page-id="PAGE-R001.C018-soporte-helphub" data-figma-frame="R001.C018">
      <section
        className="flex h-[440px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-20"
        data-component-id="CMP-LND-HelpSearchHero"
      >
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
          Centro de ayuda
        </span>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
          ¿En qué podemos ayudarte?
        </h1>
        <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
          Encuentra tutoriales, guías y soluciones a las dudas más frecuentes.
        </p>
        <form
          action={`${ROUTES.landing.support()}/buscar`}
          method="get"
          className="flex h-[56px] w-[640px] items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-5 pr-2"
        >
          <Search
            size={20}
            strokeWidth={1.9}
            aria-hidden="true"
            className="shrink-0 text-[var(--color-text-muted)]"
          />
          <input
            type="search"
            name="q"
            placeholder='Busca: ej. "cómo conectar Garmin", "facturación anual", "SIKU AI"...'
            aria-label="Buscar en el centro de ayuda"
            className="flex-1 bg-transparent text-base text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none"
          />
          <button
            type="submit"
            className="flex h-[40px] w-[140px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center gap-10 bg-[var(--color-surface)] px-20 py-20"
        data-component-id="CMP-LND-HelpCategoryGrid"
      >
        <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
          Explora por categoría
        </h2>
        <div className="grid grid-cols-3 gap-6">
          {HELP_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`${ROUTES.landing.support()}/categoria/${c.slug}`}
              className="flex h-[208px] w-[410px] flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              data-component-id="CMP-LND-HelpCategoryCard"
            >
              {(() => {
                const Icon = HELP_ICON[c.icon];
                return (
                  <span
                    className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
                    aria-hidden="true"
                  >
                    <Icon size={28} strokeWidth={1.9} />
                  </span>
                );
              })()}
              <h3 className="text-lg font-bold text-[color:var(--color-text-strong)]">{c.title}</h3>
              <p className="flex-1 text-sm text-[var(--color-text)]">{c.desc}</p>
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {c.count} artículos →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="flex flex-col items-center gap-10 bg-[var(--color-bg)] px-20 py-20"
        data-component-id="CMP-LND-HelpPopularArticles"
      >
        <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
          Artículos populares
        </h2>
        <ul className="flex w-[1280px] flex-col gap-3">
          {POPULAR_ARTICLES.map((a) => (
            <li key={a.slug} data-component-id="CMP-LND-HelpArticleRow">
              <Link
                href={`${ROUTES.landing.support()}/articulo/${a.slug}`}
                className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4 transition-[border-color] duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-md font-semibold text-[color:var(--color-text-strong)]">
                    {a.title}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {a.category} · {a.readMin} min lectura
                  </span>
                </div>
                <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                  {a.views} vistas →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Sección FAQ Destacada */}
      <section
        className="flex flex-col items-center gap-8 bg-[var(--color-surface)] px-20 py-16 border-t border-[var(--color-border)]"
        data-component-id="CMP-LND-HelpQuickFaqs"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-primary)]">
            Preguntas Frecuentes
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
            Respuestas rápidas a tus dudas
          </h2>
          <p className="max-w-[60ch] text-sm text-[var(--color-text-muted)]">
            Consulta las dudas más habituales sobre sincronización, planes y el funcionamiento de
            SIKU AI.
          </p>
        </div>

        <div className="grid w-full max-w-[1280px] grid-cols-1 md:grid-cols-2 gap-4">
          {FAQ_ITEMS.slice(0, 6).map((faq) => (
            <div
              key={faq.id}
              className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 transition-colors duration-150 hover:border-[var(--color-primary)]/40"
            >
              <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                {faq.question}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--color-text)]">{faq.answer}</p>
            </div>
          ))}
        </div>

        <Link
          href={ROUTES.landing.faq()}
          className="inline-flex items-center gap-2 text-sm font-bold text-[color:var(--color-primary)] hover:underline mt-2"
        >
          Ver todas las preguntas frecuentes ({FAQ_ITEMS.length}) →
        </Link>
      </section>

      <section className="flex h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
          ¿No encuentras lo que buscas?
        </h2>
        <p className="text-base text-[var(--color-text)]">
          Nuestro equipo te responde en menos de 24h laborables.
        </p>
        <div className="flex items-center gap-3">
          <Link
            href={ROUTES.landing.contact()}
            className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Contacta soporte
          </Link>
          <a
            href="https://status.trainingview.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[52px] w-[180px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-base font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Status del servicio
          </a>
        </div>
      </section>
    </div>
  );
}
