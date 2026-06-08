import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-R001.C001-LND-FinalCTA — réplica fiel del Figma 11148:289 (Sec-CTA).
// bg-[var(--color-surface-muted)] (#f5f5f3, NO bg) · gap-22 · py-84 px-48 (responsive) · centered.
// eyecatch "EMPIEZA HOY" 12px tracking-2px faint + H2 44px extrabold tracking-tight +
// subhead 18px leading-1.55 max-w-600 muted +
// 2 CTAs (gap-14, pt-8): primary lima "Crea tu cuenta gratis" + bordered "Hablar con ventas".
// Mapeo color: bg #f5f5f3 → --color-surface-muted; #8a8e94 → --color-text-faint;
// #5b5d62 → --color-text-muted; lima #cf0 → --color-primary; borde #1a1c1d → --color-text-strong.

export function FinalCta() {
  return (
    <section
      className="flex w-full flex-col items-center gap-5 bg-[var(--color-surface-muted)] px-6 py-20 text-center md:px-12 md:py-[84px] lg:px-20"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
      data-figma-node="11148:289"
    >
      <span className="text-xs font-semibold uppercase tracking-[2px] text-[var(--color-text-faint)]">
        Empieza hoy
      </span>
      <h2 className="w-full max-w-[880px] font-[family-name:var(--font-display)] text-4xl font-extrabold leading-tight tracking-[-0.02em] text-[color:var(--color-text-strong)] md:text-5xl">
        Tu próxima sesión empieza hoy.
      </h2>
      <p className="w-full max-w-[600px] text-lg leading-[1.55] text-[var(--color-text-muted)]">
        Únete a miles de deportistas que ya entrenan de forma inteligente. 14 días de Premium
        gratis, sin tarjeta.
      </p>
      <div className="mt-2 flex w-full flex-col items-center justify-center gap-3.5 sm:flex-row">
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-12 w-full max-w-[280px] items-center justify-center rounded-full bg-[var(--color-primary)] px-[26px] text-md font-semibold text-[var(--color-on-primary)] transition-[filter] duration-150 ease-out hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-deep)] sm:w-auto"
        >
          Crea tu cuenta gratis
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=sales`}
          className="flex h-12 w-full max-w-[280px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-text-strong)] px-[26px] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-strong)] sm:w-auto"
        >
          Hablar con ventas
        </Link>
      </div>
    </section>
  );
}
