import Link from 'next/link';
import type { LegalDoc } from '@/lib/data/legal';

// CMP-LND-LegalLayout — réplica fiel layout C024-C027 legal docs.
// Hero (titulo + version-chip) + body 2 cols (TOC sticky + main sections) + contact CTA.

export function LegalLayout({ doc }: { doc: LegalDoc }) {
  return (
    <main data-page-id={`PAGE-R001-legal-${doc.slug}`} data-figma-frame={`R001.legal-${doc.slug}`}>
      <section
        className="flex flex-col items-center gap-[16px] bg-[#fbfbf9] px-[80px] py-[64px]"
        data-component-id="CMP-LND-LegalHero"
      >
        <nav aria-label="Breadcrumb" className="text-[12px] text-[#737373]">
          <Link href="/" className="hover:text-[#1e3575]">
            Inicio
          </Link>
          <span aria-hidden="true"> › </span>
          <Link href="/legal/notice" className="hover:text-[#1e3575]">
            Legal
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="font-semibold text-[#1e3575]">{doc.title}</span>
        </nav>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
          {doc.title}
        </h1>
        <span className="rounded-[16px] bg-white px-[16px] py-[6px] text-[12px] font-medium text-[#404040]">
          Versión {doc.version} · Última actualización: {doc.updatedAt}
        </span>
      </section>

      <section className="flex justify-center bg-white px-[80px] py-[64px]">
        <div className="flex w-[1280px] gap-[40px]">
          <aside className="sticky top-[88px] flex h-fit w-[240px] flex-col gap-[16px]">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
              Contenido
            </p>
            <ul className="flex flex-col gap-[8px]">
              {doc.toc.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="text-[14px] text-[#404040] transition-colors duration-150 ease-out hover:text-[#1e3575]"
                  >
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          <article className="flex w-[720px] flex-col gap-[40px]">
            <p className="text-[15px] leading-[1.6] text-[#404040]">{doc.lead}</p>

            <div
              role="alert"
              className="flex items-start gap-[12px] rounded-[8px] border border-[#f59e0b]/30 bg-[#fffbeb] p-[16px]"
            >
              <span aria-hidden="true" className="text-[18px]">
                ⚠
              </span>
              <p className="text-[13px] leading-[1.55] text-[#92400e]">{doc.alert}</p>
            </div>

            {doc.sections.map((s) => (
              <section key={s.id} id={s.id} className="flex flex-col gap-[12px]">
                <h2 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-[#1e3575]">
                  {s.title}
                </h2>
                <p className="text-[14px] leading-[1.6] text-[#404040]">{s.body}</p>
                {s.bullets && (
                  <ul className="flex flex-col gap-[8px]">
                    {s.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-[10px] text-[14px] leading-[1.5] text-[#404040]"
                      >
                        <span
                          className="mt-[8px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#1e3575]"
                          aria-hidden="true"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </article>
        </div>
      </section>

      <section
        className="flex items-center justify-center gap-[40px] bg-[#fbfbf9] px-[80px] py-[40px]"
        data-component-id="CMP-LND-LegalContactCta"
      >
        <div className="flex max-w-[800px] flex-1 flex-col gap-[4px]">
          <h3 className="font-[family-name:var(--font-display)] text-[20px] font-bold text-[#1e3575]">
            ¿Dudas sobre este documento?
          </h3>
          <p className="text-[13px] text-[#404040]">
            Contacta con dpo@trainingview.com o usa el formulario de contacto.
          </p>
        </div>
        <Link
          href="/contact"
          className="flex h-[48px] w-[160px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
        >
          Contactar
        </Link>
      </section>
    </main>
  );
}
