import type { LegalDoc } from '@/lib/data/legal';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-LND-LegalLayout — réplica fiel layout C024-C027 legal docs.
// Hero (titulo + version-chip) + body 2 cols (TOC sticky + main sections) + contact CTA.

export function LegalLayout({ doc }: { doc: LegalDoc }) {
  return (
    <main data-page-id={`PAGE-R001-legal-${doc.slug}`} data-figma-frame={`R001.legal-${doc.slug}`}>
      <section
        className="flex flex-col items-center gap-[16px] bg-[var(--color-bg)] px-[80px] py-[64px]"
        data-component-id="CMP-LND-LegalHero"
      >
        <nav aria-label="Breadcrumb" className="text-[12px] text-[var(--color-text-muted)]">
          <Link href="/" className="hover:text-[var(--color-primary)]">
            Inicio
          </Link>
          <span aria-hidden="true"> › </span>
          <Link href={ROUTES.landing.legal.notice()} className="hover:text-[var(--color-primary)]">
            Legal
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="font-semibold text-[var(--color-primary)]">{doc.title}</span>
        </nav>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
          {doc.title}
        </h1>
        <span className="rounded-[var(--radius-xl)] bg-[var(--color-surface)] px-[16px] py-[6px] text-[12px] font-medium text-[var(--color-text)]">
          Versión {doc.version} · Última actualización: {doc.updatedAt}
        </span>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-[80px] py-[64px]">
        <div className="flex w-[1280px] gap-[40px]">
          <aside className="sticky top-[88px] flex h-fit w-[240px] flex-col gap-[16px]">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
              Contenido
            </p>
            <ul className="flex flex-col gap-[8px]">
              {doc.toc.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="text-[14px] text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[var(--color-primary)]"
                  >
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          <article className="flex w-[720px] flex-col gap-[40px]">
            <p className="text-[15px] leading-[1.6] text-[var(--color-text)]">{doc.lead}</p>

            <div
              role="alert"
              className="flex items-start gap-[12px] rounded-[var(--radius-md)] border border-[var(--color-warn)]/30 bg-[var(--color-warn)] p-[16px]"
            >
              <span aria-hidden="true" className="text-[18px]">
                ⚠
              </span>
              <p className="text-[13px] leading-[1.55] text-[var(--color-warn)]">{doc.alert}</p>
            </div>

            {doc.sections.map((s) => (
              <section key={s.id} id={s.id} className="flex flex-col gap-[12px]">
                <h2 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-[var(--color-primary)]">
                  {s.title}
                </h2>
                <p className="text-[14px] leading-[1.6] text-[var(--color-text)]">{s.body}</p>
                {s.bullets && (
                  <ul className="flex flex-col gap-[8px]">
                    {s.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-[10px] text-[14px] leading-[1.5] text-[var(--color-text)]"
                      >
                        <span
                          className="mt-[8px] h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-primary)]"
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
        className="flex items-center justify-center gap-[40px] bg-[var(--color-bg)] px-[80px] py-[40px]"
        data-component-id="CMP-LND-LegalContactCta"
      >
        <div className="flex max-w-[800px] flex-1 flex-col gap-[4px]">
          <h3 className="font-[family-name:var(--font-display)] text-[20px] font-bold text-[var(--color-primary)]">
            ¿Dudas sobre este documento?
          </h3>
          <p className="text-[13px] text-[var(--color-text)]">
            Contacta con dpo@trainingview.com o usa el formulario de contacto.
          </p>
        </div>
        <Link
          href={ROUTES.landing.contact()}
          className="flex h-[48px] w-[160px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Contactar
        </Link>
      </section>
    </main>
  );
}
