import type { LegalDoc } from '@/lib/data/legal';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-LND-LegalLayout — réplica fiel layout C024-C027 legal docs.
// Hero (titulo + version-chip) + body 2 cols (TOC sticky + main sections) + contact CTA.

export function LegalLayout({ doc }: { doc: LegalDoc }) {
  return (
    <main data-page-id={`PAGE-R001-legal-${doc.slug}`} data-figma-frame={`R001.legal-${doc.slug}`}>
      <section
        className="flex flex-col items-center gap-4 bg-[var(--color-bg)] px-6 py-12 lg:px-20 lg:py-16"
        data-component-id="CMP-LND-LegalHero"
      >
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--color-text-muted)]">
          <Link href="/" className="hover:text-[color:var(--color-text-strong)]">
            Inicio
          </Link>
          <span aria-hidden="true"> › </span>
          <Link
            href={ROUTES.landing.legal.notice()}
            className="hover:text-[color:var(--color-text-strong)]"
          >
            Legal
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="font-semibold text-[color:var(--color-text-strong)]">{doc.title}</span>
        </nav>
        <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
          {doc.title}
        </h1>
        <span className="rounded-[var(--radius-xl)] bg-[var(--color-surface)] px-4 py-1.5 text-xs font-medium text-[var(--color-text)]">
          Versión {doc.version} · Última actualización: {doc.updatedAt}
        </span>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-6 py-12 lg:px-20 lg:py-16">
        <div className="flex w-full max-w-[1280px] flex-col gap-8 lg:flex-row lg:gap-10">
          <aside className="flex h-fit w-full flex-col gap-4 lg:sticky lg:top-[88px] lg:w-[240px]">
            <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
              Contenido
            </p>
            <ul className="flex flex-col gap-2">
              {doc.toc.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="text-base text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
                  >
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          <article className="flex w-full min-w-0 flex-col gap-8 lg:w-[720px] lg:gap-10">
            <p className="text-md leading-relaxed text-[var(--color-text)]">{doc.lead}</p>

            <div
              role="alert"
              className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-warn)]/30 bg-[var(--color-warn)]/10 p-4"
            >
              <span aria-hidden="true" className="text-lg">
                ⚠
              </span>
              <p className="text-sm leading-normal text-[var(--color-text)]">{doc.alert}</p>
            </div>

            {doc.sections.map((s) => (
              <section key={s.id} id={s.id} className="flex flex-col gap-3">
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)]">
                  {s.title}
                </h2>
                <p className="text-base leading-relaxed text-[var(--color-text)]">{s.body}</p>
                {s.bullets && (
                  <ul className="flex flex-col gap-2">
                    {s.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2.5 text-base leading-normal text-[var(--color-text)]"
                      >
                        <span
                          className="mt-2 h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-primary)]"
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
        className="flex flex-col items-start gap-6 bg-[var(--color-bg)] px-6 py-10 lg:flex-row lg:items-center lg:justify-center lg:gap-10 lg:px-20"
        data-component-id="CMP-LND-LegalContactCta"
      >
        <div className="flex max-w-[800px] flex-1 flex-col gap-1">
          <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
            ¿Dudas sobre este documento?
          </h3>
          <p className="text-sm text-[var(--color-text)]">
            Contacta con dpo@trainingview.com o usa el formulario de contacto.
          </p>
        </div>
        <Link
          href={ROUTES.landing.contact()}
          className="flex h-[48px] w-full shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[160px]"
        >
          Contactar
        </Link>
      </section>
    </main>
  );
}
