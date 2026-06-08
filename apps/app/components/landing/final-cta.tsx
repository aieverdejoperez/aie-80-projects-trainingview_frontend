import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-R001.C001-LND-FinalCTA — réplica fiel del Figma 11148:289 (Sec-CTA).
// h=415 · bg-[var(--color-bg)] · py-80 px-80 · centered.
// eyecatch "EMPIEZA HOY" uppercase muted + H2 44px bold dark + subhead 17px muted +
// 2 CTAs: primary lima "Crea tu cuenta gratis" + bordered "Hablar con ventas".

export function FinalCta() {
  return (
    <section
      className="flex w-full flex-col items-center gap-5 bg-[var(--color-bg)] px-6 py-20 text-center md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
      data-figma-node="11148:289"
    >
      <span className="text-2xs font-bold uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
        Empieza hoy
      </span>
      <h2 className="w-full max-w-[880px] font-[family-name:var(--font-display)] text-4xl font-bold leading-tight text-[color:var(--color-text-strong)] md:text-5xl">
        Tu próxima sesión empieza hoy.
      </h2>
      <p className="w-full max-w-[600px] text-md leading-relaxed text-[var(--color-text-muted)]">
        Únete a miles de deportistas que ya entrenan de forma inteligente. 14 días de Premium
        gratis, sin tarjeta.
      </p>
      <div className="mt-2 flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-12 w-full max-w-[280px] items-center justify-center rounded-full bg-[var(--color-primary)] px-7 text-base font-semibold text-[var(--color-on-primary)] transition-[filter] duration-150 ease-out hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-deep)] sm:w-auto"
        >
          Crea tu cuenta gratis
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=sales`}
          className="flex h-12 w-full max-w-[280px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-text-strong)] px-7 text-base font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-strong)] sm:w-auto"
        >
          Hablar con ventas
        </Link>
      </div>
    </section>
  );
}
