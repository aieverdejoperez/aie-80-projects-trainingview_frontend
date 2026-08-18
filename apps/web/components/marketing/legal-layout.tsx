'use client';

import type { LegalDoc } from '@/lib/data/legal';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { FileDown, History, ScrollText, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

// CMP-LND-LegalLayout — rediseño fiel a Figma 13394→13536:7300 (Legal/Privacy y hermanos).
// Hero alineado a la izquierda · TOC numerado con sección activa (scroll-spy) + bloque
// Versiones · alerta "Documento legal vinculante" · secciones numeradas · CTA en tarjeta.
// Layout compartido por C024-C027 (privacy/terms/cookies/notice).

// Los títulos de sección ya vienen numerados en los datos ("1. Responsable…"); separamos
// el número para colorearlo (lima) sin duplicarlo.
function splitTitle(title: string): { num: string | null; text: string } {
  const m = title.match(/^(\d+)\.\s*(.+)$/);
  if (m?.[1] && m[2]) return { num: m[1], text: m[2] };
  return { num: null, text: title };
}

export function LegalLayout({ doc }: { doc: LegalDoc }) {
  const [activeId, setActiveId] = useState<string>(doc.sections[0]?.id ?? '');

  useEffect(() => {
    const els = doc.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        const topmost = visible.reduce((a, b) =>
          a.boundingClientRect.top < b.boundingClientRect.top ? a : b,
        );
        setActiveId(topmost.target.id);
      },
      { rootMargin: '-88px 0px -70% 0px', threshold: 0 },
    );
    for (const el of els) observer.observe(el);
    return () => observer.disconnect();
  }, [doc.sections]);

  return (
    <main data-page-id={`PAGE-R001-legal-${doc.slug}`} data-figma-frame={`R001.legal-${doc.slug}`}>
      {/* Hero — alineado a la izquierda */}
      <section
        className="flex justify-center bg-[var(--color-bg)] px-6 py-12 lg:px-20 lg:py-16"
        data-component-id="CMP-LND-LegalHero"
      >
        <div className="flex w-full max-w-[1280px] flex-col gap-3">
          <span className="flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
            <ShieldCheck size={14} strokeWidth={2} className="text-[var(--color-primary-deep)]" />
            Legal
          </span>
          <h1 className="max-w-[24ch] font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
            {doc.title}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Versión {doc.version} · Última actualización: {doc.updatedAt}
          </p>
        </div>
      </section>

      {/* Body — TOC sticky + secciones */}
      <section className="flex justify-center bg-[var(--color-surface)] px-6 py-12 lg:px-20 lg:py-16">
        <div className="flex w-full max-w-[1280px] flex-col gap-8 lg:flex-row lg:gap-16">
          <aside className="flex h-fit w-full flex-col gap-6 lg:sticky lg:top-[88px] lg:w-[240px]">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Contenido
              </p>
              <ul className="flex flex-col gap-1">
                {doc.sections.map((s) => {
                  const active = s.id === activeId;
                  const { num, text } = splitTitle(s.title);
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        aria-current={active ? 'true' : undefined}
                        className={`flex items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm leading-snug transition-colors duration-150 ease-out ${
                          active
                            ? 'bg-[var(--color-text-strong)] font-semibold text-[var(--color-surface)]'
                            : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                        }`}
                      >
                        {num && (
                          <span
                            className={
                              active
                                ? 'text-[var(--color-primary)]'
                                : 'text-[var(--color-text-faint)]'
                            }
                          >
                            {num}.
                          </span>
                        )}
                        {text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-[var(--color-border)] pt-5">
              <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Versiones
              </p>
              <button
                type="button"
                className="flex items-center gap-2 text-sm text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
              >
                <History size={15} strokeWidth={1.9} aria-hidden="true" />
                Ver historial
              </button>
              <button
                type="button"
                className="flex items-center gap-2 text-sm text-[var(--color-text)] transition-colors duration-150 ease-out hover:text-[color:var(--color-text-strong)]"
              >
                <FileDown size={15} strokeWidth={1.9} aria-hidden="true" />
                Descargar PDF
              </button>
            </div>
          </aside>

          <article className="flex w-full min-w-0 flex-col gap-8 lg:w-[720px] lg:gap-10">
            <p className="text-md leading-relaxed text-[var(--color-text)]">{doc.lead}</p>

            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border-l-2 border-[var(--color-primary)] bg-[var(--color-primary)]/[0.06] p-4">
              <ScrollText
                size={18}
                strokeWidth={2}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-[var(--color-primary-deep)]"
              />
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-bold text-[color:var(--color-text-strong)]">
                  Documento legal vinculante
                </p>
                <p className="text-sm leading-normal text-[var(--color-text)]">{doc.alert}</p>
              </div>
            </div>

            {doc.sections.map((s) => {
              const { num, text } = splitTitle(s.title);
              return (
                <section key={s.id} id={s.id} className="flex scroll-mt-[88px] flex-col gap-3">
                  <h2 className="flex items-baseline gap-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)]">
                    {num && <span className="text-[var(--color-primary-deep)]">{num}.</span>}
                    {text}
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
                            className="mt-1.5 h-[7px] w-[7px] shrink-0 rounded-sm bg-[var(--color-primary)]"
                            aria-hidden="true"
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </article>
        </div>
      </section>

      {/* CTA contacto */}
      <section
        className="flex justify-center bg-[var(--color-bg)] px-6 py-12 lg:px-20"
        data-component-id="CMP-LND-LegalContactCta"
      >
        <div className="flex w-full max-w-[1280px] flex-col items-start gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              ¿Dudas sobre este documento?
            </h3>
            <p className="text-sm text-[var(--color-text)]">
              Contacta con nuestro equipo en dpo@trainingview.com y te respondemos en 24-48 h.
            </p>
          </div>
          <Link
            href={ROUTES.landing.contact()}
            className="flex h-[48px] w-full shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 lg:w-auto"
          >
            Escríbenos
          </Link>
        </div>
      </section>
    </main>
  );
}
