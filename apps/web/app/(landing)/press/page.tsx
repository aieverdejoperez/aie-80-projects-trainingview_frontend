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

// PAGE-R001.C022-press-kit — Hero + fact sheet + descargables + boilerplate + contacto.
//
// POR QUÉ SE REESCRIBIÓ EL LAYOUT
//
// La versión anterior era una transcripción literal del marco de Figma 8455:18 con los
// anchos del artboard escritos en el código: `px-20` en las cinco secciones, `h-[300px]` y
// `h-[180px]` en hero y contacto, `text-5xl` en el h1, `grid w-[1280px] grid-cols-4` en la
// rejilla de datos, `w-[1280px]` en los descargables y `w-[1080px]` en el boilerplate. A
// 360 px eso no encoge: el tema declara `overflow-x: clip` en app/theme.css:224, así que lo
// que se sale NO genera barra de scroll — se recorta y desaparece sin dejar rastro. Cuatro
// columnas en 360 px dejaban cada tarjeta a 320 px de ancho útil pero empezando en x > 360,
// y el botón "Descargar" de cada fila caía entero fuera de pantalla.
//
// El criterio es el mismo que ya está aplicado en /cases y /company: móvil primero, una
// columna (dos en la rejilla de cifras) hasta `lg`, anchos por `max-w` en vez de `w`,
// padding escalando 20 -> 32 -> 48 -> 80 px, alturas fijas solo a partir de `lg` y filas
// horizontales apiladas con `flex-col lg:flex-row`. El escritorio queda idéntico desde `lg`.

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
      <section className="flex h-auto min-h-[240px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:h-[300px] lg:px-20 lg:py-0">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
          Press kit
        </span>
        <h1 className="max-w-[24ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:max-w-none lg:text-5xl">
          Recursos para periodistas y partners
        </h1>
        <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
          Logo pack, screenshots HD, fact sheet, biografías y guía de marca.
        </p>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10">
        {/* Mismas cifras que /company (QUICK_FACTS), misma rejilla: 2 columnas hasta `lg`. */}
        <ul className="grid w-full max-w-[1280px] grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {QUICK_FACTS.map((f) => (
            <li
              key={f.title}
              className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6"
              data-component-id="CMP-LND-QuickFactCard"
            >
              <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                {f.title}
              </span>
              <span className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-xl">
                {f.value}
              </span>
              <span className="text-xs leading-snug text-[var(--color-text-muted)]">{f.sub}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-center gap-6 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
          Recursos descargables
        </h2>
        <ul className="flex w-full max-w-[1280px] flex-col gap-3">
          {PRESS_ASSETS.map((a) => (
            <li
              key={a.title}
              className="flex flex-col items-start gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
              data-component-id="CMP-LND-PressAssetRow"
            >
              <div className="flex w-full min-w-0 items-start gap-4">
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
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-md font-bold leading-tight text-[color:var(--color-text-strong)]">
                    {a.title}
                  </span>
                  <span className="text-xs leading-snug text-[var(--color-text-muted)]">
                    {a.desc}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="flex h-[36px] w-full shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-auto sm:px-5 lg:w-[140px] lg:px-0"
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

      <section className="flex justify-center bg-[var(--color-surface)] px-5 py-14 sm:px-8 md:px-12 lg:px-20 lg:py-20">
        <div
          className="flex w-full max-w-[1080px] flex-col gap-5"
          data-component-id="CMP-LND-BoilerplateBlock"
        >
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
            Boilerplate corporativo
          </h2>
          <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-[15px] leading-relaxed text-[var(--color-text)] sm:p-8 sm:text-base lg:p-10">
            {PRESS_BOILERPLATE}
          </p>
          <button
            type="button"
            onClick={copyBoilerplate}
            className="flex h-[40px] w-full max-w-[280px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px] sm:px-0"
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

      <section className="flex h-auto min-h-[180px] flex-col items-center justify-center gap-3 bg-[var(--color-bg)] px-5 py-12 sm:px-8 md:px-12 lg:h-[180px] lg:px-20 lg:py-0">
        <h3 className="text-center font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-xl">
          Contacto prensa
        </h3>
        <p className="max-w-full text-center text-xs text-[var(--color-text)] sm:text-sm">
          prensa@trainingview.es · Respuesta &lt;24h laborables
        </p>
        <a
          href="mailto:prensa@trainingview.es"
          className="flex h-[44px] w-full max-w-[280px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-sm font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[180px]"
        >
          Enviar email
        </a>
      </section>
    </div>
  );
}
