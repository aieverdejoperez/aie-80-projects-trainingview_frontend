import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { SectionHeader, SectionShell } from '@/shared/ui';

// CMP-R001.C001-LND-FinalCTA — réplica fiel del Figma 13960:8920 (Sec-CTA).
// bg-[var(--color-surface-muted)] (#f5f5f3, NO bg) · gap-22 · py-84 px-48 (responsive) · centered.
// eyecatch "EMPIEZA HOY" 12px tracking-2px faint + H2 44px extrabold tracking-tight +
// subhead 18px leading-1.55 max-w-600 muted +
// 2 CTAs (gap-14, pt-8): primary lima "Crea tu cuenta gratis" + bordered "Hablar con ventas".
// Mapeo color: bg #f5f5f3 → --color-surface-muted; #8a8e94 → --color-text-faint;
// #5b5d62 → --color-text-muted; lima #cf0 → --color-primary; borde #1a1c1d → --color-text-strong.

export function FinalCta() {
  return (
    <SectionShell
      className="bg-[var(--color-surface-muted)]"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
      data-figma-node="13960:8920"
    >
      <SectionHeader
        eyebrow="Empieza hoy"
        title="Tu próxima sesión empieza hoy."
        titleClassName="text-[44px] tracking-[-0.88px]"
        subtitle="Únete a miles de deportistas que ya entrenan de forma inteligente. 14 días de Premium gratis, sin tarjeta."
      />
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
    </SectionShell>
  );
}
