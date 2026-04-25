import Link from 'next/link';
import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { HELP_CATEGORIES, POPULAR_ARTICLES } from '@/lib/data/helphub';

// PAGE-R001.C018-soporte-helphub — réplica fiel del Figma 8455:2.

export const metadata = {
  title: 'TrainingView — Centro de ayuda',
  description: 'Encuentra tutoriales, guías y soluciones para empezar, integrar Garmin/Strava, usar SIKU AI y más.',
};

export default function SoportePage() {
  return (
    <div data-page-id="PAGE-R001.C018-soporte-helphub" data-figma-frame="R001.C018">
      <TopBar />
      <main>
        <section
          className="flex h-[440px] flex-col items-center justify-center gap-[20px] bg-[#fbfbf9] px-[80px]"
          data-component-id="CMP-LND-HelpSearchHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            Centro de ayuda
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
            ¿En qué podemos ayudarte?
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[#404040]">
            Encuentra tutoriales, guías y soluciones a las dudas más frecuentes.
          </p>
          <form
            action="/soporte/buscar"
            method="get"
            className="flex h-[56px] w-[640px] items-center gap-[8px] rounded-[12px] border border-[#e5e5e5] bg-white pl-[20px] pr-[8px]"
          >
            <span aria-hidden="true" className="text-[18px] text-[#737373]">🔍</span>
            <input
              type="search"
              name="q"
              placeholder='Busca: ej. "cómo conectar Garmin", "facturación anual", "SIKU AI"...'
              aria-label="Buscar en el centro de ayuda"
              className="flex-1 bg-transparent text-[14px] text-[#171717] placeholder:text-[#a3a3a3] focus-visible:outline-none"
            />
            <button
              type="submit"
              className="flex h-[40px] w-[140px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              Buscar
            </button>
          </form>
        </section>

        <section
          className="flex flex-col items-center gap-[40px] bg-white px-[80px] py-[80px]"
          data-component-id="CMP-LND-HelpCategoryGrid"
        >
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[#1e3575]">
            Explora por categoría
          </h2>
          <div className="grid grid-cols-3 gap-[24px]">
            {HELP_CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={`/soporte/categoria/${c.slug}`}
                className="flex h-[208px] w-[410px] flex-col gap-[12px] rounded-[16px] border border-[#e5e5e5] bg-white p-[24px] transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#1e3575]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
                data-component-id="CMP-LND-HelpCategoryCard"
              >
                <span className="text-[40px]" aria-hidden="true">{c.emoji}</span>
                <h3 className="text-[18px] font-bold text-[#1e3575]">{c.title}</h3>
                <p className="flex-1 text-[13px] text-[#404040]">{c.desc}</p>
                <span className="text-[12px] font-semibold text-[#0d9488]">{c.count} artículos →</span>
              </Link>
            ))}
          </div>
        </section>

        <section
          className="flex flex-col items-center gap-[40px] bg-[#fbfbf9] px-[80px] py-[80px]"
          data-component-id="CMP-LND-HelpPopularArticles"
        >
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[#1e3575]">
            Artículos populares
          </h2>
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {POPULAR_ARTICLES.map((a) => (
              <li key={a.slug} data-component-id="CMP-LND-HelpArticleRow">
                <Link
                  href={`/soporte/articulo/${a.slug}`}
                  className="flex items-center justify-between gap-[16px] rounded-[12px] border border-[#e5e5e5] bg-white px-[24px] py-[16px] transition-[border-color] duration-150 ease-out hover:border-[#1e3575]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
                >
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[15px] font-semibold text-[#1e3575]">{a.title}</span>
                    <span className="text-[12px] text-[#737373]">
                      {a.category} · {a.readMin} min lectura
                    </span>
                  </div>
                  <span className="text-[12px] font-semibold text-[#0d9488]">{a.views} vistas →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex h-[280px] flex-col items-center justify-center gap-[16px] bg-white px-[80px]">
          <h2 className="font-[family-name:var(--font-display)] text-[28px] font-bold text-[#1e3575]">
            ¿No encuentras lo que buscas?
          </h2>
          <p className="text-[14px] text-[#404040]">
            Nuestro equipo te responde en menos de 24h laborables.
          </p>
          <div className="flex items-center gap-[12px]">
            <Link
              href="/contact"
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              Contacta soporte
            </Link>
            <a
              href="https://status.trainingview.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[52px] w-[180px] items-center justify-center rounded-[8px] border-[1.5px] border-[#1e3575] bg-white text-[14px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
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
