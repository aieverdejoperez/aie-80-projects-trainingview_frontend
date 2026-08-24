import { FAQ_ITEMS } from '@/lib/data/faq';
import { HELP_CATEGORIES, type HelpCategoryIcon, POPULAR_ARTICLES } from '@/lib/data/helphub';
import { Link } from '@/lib/i18n/link';
import { EXTERNAL, ROUTES } from '@/lib/routes/gen';
import {
  BarChart3,
  Bot,
  CalendarDays,
  CreditCard,
  LifeBuoy,
  type LucideIcon,
  Plug,
  Rocket,
  Search,
  ShieldCheck,
} from 'lucide-react';

// PAGE-R001.C018-soporte-helphub — centro de ayuda.
//
// Esta página tenía doce enlaces internos rotos: el buscador apuntaba a
// `/support/buscar`, las seis tarjetas de categoría a `/support/categoria/<slug>` y los
// cinco artículos destacados a `/support/articulo/<slug>`. Ninguna de esas rutas existe
// en el filesystem ni está declarada en el registro de rutas.
//
// El daño no era solo el 404 al pulsar. Next hace prefetch de cada `<Link>` al entrar en
// viewport: los doce quedaban colgados, el capturador global de errores los reportaba y
// la cola de analítica reprogramaba temporizadores cada 5 s. La página no alcanzaba
// estado ocioso de red nunca — Playwright agotaba 90 s esperando.
//
// La corrección no inventa páginas nuevas: apunta a `/faq`, que SÍ existe y que ya tiene
// implementado el filtrado por categoría, la búsqueda con debounce y el acordeón. Ahora
// `FaqAccordion` lee `?cat=`, `?q=` y `?open=` del querystring, así que el buscador de
// aquí busca de verdad y un artículo destacado abre directamente su respuesta.
//
// Los recuentos ya no se escriben a mano (anunciaban 110 artículos inexistentes): se
// derivan de `FAQ_ITEMS` en `lib/data/helphub.ts`.

const HELP_ICON: Record<HelpCategoryIcon, LucideIcon> = {
  start: Rocket,
  siku: Bot,
  calendar: CalendarDays,
  performance: BarChart3,
  integrations: Plug,
  billing: CreditCard,
  privacy: ShieldCheck,
  support: LifeBuoy,
};

export const metadata = {
  title: 'TrainingView — Centro de ayuda',
  description:
    'Encuentra guías y respuestas para empezar, conectar Garmin y Strava, usar SIKU AI, gestionar tu plan y tus datos.',
};

function plural(n: number, singular: string, plural_: string) {
  return `${n} ${n === 1 ? singular : plural_}`;
}

export default function SoportePage() {
  return (
    <div data-page-id="PAGE-R001.C018-soporte-helphub" data-figma-frame="R001.C018">
      <section
        className="flex h-auto min-h-[320px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[440px] lg:px-20 lg:py-0"
        data-component-id="CMP-LND-HelpSearchHero"
      >
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Centro de ayuda
        </span>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          ¿En qué podemos ayudarte?
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Busca entre las {FAQ_ITEMS.length} preguntas más frecuentes o explora por categoría.
        </p>
        <form
          action={ROUTES.landing.faq()}
          method="get"
          className="flex h-[52px] w-full max-w-[640px] items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-4 pr-2 sm:h-[56px] sm:pl-5"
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
            placeholder="Busca: Garmin, facturación, SIKU…"
            aria-label="Buscar en el centro de ayuda"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none sm:text-base"
          />
          <button
            type="submit"
            className="flex h-[38px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-[15px] font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:h-[40px] sm:w-[140px] sm:px-0 sm:text-base"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center gap-8 bg-[var(--color-surface)] px-5 py-14 sm:px-8 md:px-12 lg:gap-10 lg:px-20 lg:py-20"
        data-component-id="CMP-LND-HelpCategoryGrid"
      >
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
          Explora por categoría
        </h2>
        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {HELP_CATEGORIES.map((c) => {
            const Icono = HELP_ICON[c.icon];
            return (
              <Link
                key={c.cat}
                href={`${ROUTES.landing.faq()}?cat=${c.cat}`}
                className="flex h-auto min-h-[180px] w-full flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 lg:h-[208px] lg:p-6"
                data-component-id="CMP-LND-HelpCategoryCard"
              >
                <span
                  className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)] sm:h-[56px] sm:w-[56px]"
                  aria-hidden="true"
                >
                  <Icono size={26} strokeWidth={1.9} />
                </span>
                <h3 className="text-base font-bold text-[color:var(--color-text-strong)] sm:text-lg">
                  {c.title}
                </h3>
                <p className="flex-1 text-[13px] text-[var(--color-text)] sm:text-sm">{c.desc}</p>
                <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                  {plural(c.count, 'pregunta', 'preguntas')} →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section
        className="flex flex-col items-center gap-8 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:gap-10 lg:px-20 lg:py-20"
        data-component-id="CMP-LND-HelpPopularArticles"
      >
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
          Las más consultadas
        </h2>
        <ul className="flex w-full max-w-[1280px] flex-col gap-3">
          {POPULAR_ARTICLES.map((a) => (
            <li key={a.id} data-component-id="CMP-LND-HelpArticleRow">
              <Link
                href={`${ROUTES.landing.faq()}?cat=${a.cat}&open=${a.id}`}
                className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5 transition-[border-color] duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:px-6 sm:py-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-[15px] font-semibold text-[color:var(--color-text-strong)] sm:text-md">
                    {a.title}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">{a.category}</span>
                </div>
                <span
                  className="shrink-0 text-xs font-semibold text-[color:var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="flex flex-col items-center gap-8 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-14 sm:px-8 md:px-12 lg:px-20 lg:py-16"
        data-component-id="CMP-LND-HelpQuickFaqs"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--color-olive)] sm:text-xs">
            Preguntas frecuentes
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
            Respuestas rápidas a tus dudas
          </h2>
          <p className="max-w-[60ch] text-[13px] text-[var(--color-text-muted)] sm:text-sm">
            Las dudas más habituales sobre sincronización, planes y el funcionamiento de SIKU AI.
          </p>
        </div>

        <div className="grid w-full max-w-[1280px] grid-cols-1 gap-4 md:grid-cols-2">
          {FAQ_ITEMS.slice(0, 6).map((faq) => (
            <div
              key={faq.id}
              className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-4 transition-colors duration-150 hover:border-[var(--color-primary)]/40 sm:p-5"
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
          className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-[var(--color-olive)] hover:underline"
        >
          Ver las {FAQ_ITEMS.length} preguntas frecuentes →
        </Link>
      </section>

      <section className="flex h-auto min-h-[240px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:h-[280px] lg:px-20 lg:py-0">
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)] sm:text-3xl">
          ¿No encuentras lo que buscas?
        </h2>
        <p className="text-center text-[15px] text-[var(--color-text)] sm:text-base">
          Escríbenos y te respondemos en horario laborable.
        </p>
        <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Link
            href={ROUTES.landing.contact()}
            className="flex h-[52px] w-full max-w-[280px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px]"
          >
            Contacta soporte
          </Link>
          <a
            href={EXTERNAL.status}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-[52px] w-full max-w-[280px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] text-base font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[180px]"
          >
            Estado del servicio
          </a>
        </div>
      </section>
    </div>
  );
}
