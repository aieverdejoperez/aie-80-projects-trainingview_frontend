'use client';

import {
  PRESS_ASSETS,
  PRESS_BOILERPLATE,
  type PressAssetIcon,
  QUICK_FACTS,
} from '@/lib/data/company';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  type LucideIcon,
  Package,
  Palette,
  Users,
} from 'lucide-react';
import { useState } from 'react';

const PRESS_ICON: Record<PressAssetIcon, LucideIcon> = {
  logo: Package,
  screenshots: ImageIcon,
  factsheet: FileText,
  bios: Users,
  brand: Palette,
};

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
      <section className="flex h-[300px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
          Press kit
        </span>
        <h1 className="text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
          Recursos para periodistas y partners
        </h1>
        <p className="max-w-[80ch] text-center text-md text-[var(--color-text)]">
          Logo pack, screenshots HD, fact sheet, biografías y guía de marca.
        </p>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-20 py-10">
        <ul className="grid w-[1280px] grid-cols-4 gap-6">
          {QUICK_FACTS.map((f) => (
            <li
              key={f.title}
              className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
              data-component-id="CMP-LND-QuickFactCard"
            >
              <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                {f.title}
              </span>
              <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
                {f.value}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">{f.sub}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-center gap-6 bg-[var(--color-bg)] px-20 py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
          Recursos descargables
        </h2>
        <ul className="flex w-[1280px] flex-col gap-3">
          {PRESS_ASSETS.map((a) => (
            <li
              key={a.title}
              className="flex items-center justify-between gap-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
              data-component-id="CMP-LND-PressAssetRow"
            >
              <div className="flex items-start gap-4">
                {(() => {
                  const Icon = PRESS_ICON[a.icon];
                  return (
                    <span
                      className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
                      aria-hidden="true"
                    >
                      <Icon size={24} strokeWidth={1.9} />
                    </span>
                  );
                })()}
                <div className="flex flex-col gap-0.5">
                  <span className="text-md font-bold text-[color:var(--color-text-strong)]">
                    {a.title}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">{a.desc}</span>
                </div>
              </div>
              <button
                type="button"
                className="flex h-[36px] w-[140px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                onClick={() =>
                  alert('Descarga signed URL pendiente — POST /api/v1/press/assets/[id]')
                }
              >
                <Download size={14} strokeWidth={1.9} aria-hidden="true" />
                Descargar
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-20 py-20">
        <div
          className="flex w-[1080px] flex-col gap-5"
          data-component-id="CMP-LND-BoilerplateBlock"
        >
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
            Boilerplate corporativo
          </h2>
          <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-10 text-base leading-relaxed text-[var(--color-text)]">
            {PRESS_BOILERPLATE}
          </p>
          <button
            type="button"
            onClick={copyBoilerplate}
            className="flex h-[40px] w-[200px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            {copied ? (
              <>
                <Check size={14} strokeWidth={2} aria-hidden="true" />
                Copiado al portapapeles
              </>
            ) : (
              <>
                <Copy size={14} strokeWidth={1.9} aria-hidden="true" />
                Copiar texto
              </>
            )}
          </button>
        </div>
      </section>

      <section className="flex h-[180px] flex-col items-center justify-center gap-3 bg-[var(--color-bg)] px-20">
        <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
          Contacto prensa
        </h3>
        <p className="text-sm text-[var(--color-text)]">
          prensa@trainingview.com · Respuesta &lt;24h laborables
        </p>
        <a
          href="mailto:prensa@trainingview.com"
          className="flex h-[44px] w-[180px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Enviar email
        </a>
      </section>
    </div>
  );
}
