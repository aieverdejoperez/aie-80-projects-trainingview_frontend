'use client';

import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { PRESS_ASSETS, PRESS_BOILERPLATE, QUICK_FACTS } from '@/lib/data/company';
import { useState } from 'react';

// PAGE-R001.C022-press-kit — réplica fiel del Figma 8455:18.

export default function PressPage() {
  const [copied, setCopied] = useState(false);

  async function copyBoilerplate() {
    try {
      await navigator.clipboard.writeText(PRESS_BOILERPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div data-page-id="PAGE-R001.C022-press-kit" data-figma-frame="R001.C022">
      <TopBar />
      <main>
        <section className="flex h-[300px] flex-col items-center justify-center gap-[16px] bg-[var(--color-bg)] px-[80px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            Press kit
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
            Recursos para periodistas y partners
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] text-[var(--color-text)]">
            Logo pack, screenshots HD, fact sheet, biografías y guía de marca.
          </p>
        </section>

        <section className="flex justify-center bg-[var(--color-surface)] px-[80px] py-[40px]">
          <ul className="grid w-[1280px] grid-cols-4 gap-[24px]">
            {QUICK_FACTS.map((f) => (
              <li
                key={f.title}
                className="flex flex-col gap-[6px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[24px]"
                data-component-id="CMP-LND-QuickFactCard"
              >
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">
                  {f.title}
                </span>
                <span className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[var(--color-primary)]">
                  {f.value}
                </span>
                <span className="text-[12px] text-[var(--color-text-muted)]">{f.sub}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-center gap-[24px] bg-[var(--color-bg)] px-[80px] py-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[var(--color-primary)]">
            Recursos descargables
          </h2>
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {PRESS_ASSETS.map((a) => (
              <li
                key={a.title}
                className="flex items-center justify-between gap-[24px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[20px]"
                data-component-id="CMP-LND-PressAssetRow"
              >
                <div className="flex items-start gap-[16px]">
                  <span className="text-[28px]" aria-hidden="true">
                    {a.emoji}
                  </span>
                  <div className="flex flex-col gap-[2px]">
                    <span className="text-[15px] font-bold text-[var(--color-primary)]">
                      {a.title}
                    </span>
                    <span className="text-[12px] text-[var(--color-text-muted)]">{a.desc}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="flex h-[36px] w-[140px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[12px] font-semibold text-[var(--color-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                  onClick={() =>
                    alert('Descarga signed URL pendiente — POST /api/v1/press/assets/[id]')
                  }
                >
                  ↓ Descargar
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex justify-center bg-[var(--color-surface)] px-[80px] py-[80px]">
          <div
            className="flex w-[1080px] flex-col gap-[20px]"
            data-component-id="CMP-LND-BoilerplateBlock"
          >
            <h2 className="font-[family-name:var(--font-display)] text-[28px] font-bold text-[var(--color-primary)]">
              Boilerplate corporativo
            </h2>
            <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-[40px] text-[14px] leading-[1.7] text-[var(--color-text)]">
              {PRESS_BOILERPLATE}
            </p>
            <button
              type="button"
              onClick={copyBoilerplate}
              className="flex h-[40px] w-[180px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[12px] font-semibold text-[var(--color-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              {copied ? '✓ Copiado al portapapeles' : '📋 Copiar texto'}
            </button>
          </div>
        </section>

        <section className="flex h-[180px] flex-col items-center justify-center gap-[12px] bg-[var(--color-bg)] px-[80px]">
          <h3 className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[var(--color-primary)]">
            Contacto prensa
          </h3>
          <p className="text-[13px] text-[var(--color-text)]">
            prensa@trainingview.com · Respuesta &lt;24h laborables
          </p>
          <a
            href="mailto:prensa@trainingview.com"
            className="flex h-[44px] w-[180px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[13px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Enviar email
          </a>
        </section>
      </main>
      <Footer />
    </div>
  );
}
