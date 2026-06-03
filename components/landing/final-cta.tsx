import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-R001.C001-LND-FinalCTA — réplica fiel del Figma 8454:6 / 8458:220.
// h=360 · bg navy #1e3575 · py-96 px-80 · gap-24 · centered.
// H2 40px bold white + subhead 17px white/80 + 2 CTAs 220×56: teal #0d9488 white "Crea tu cuenta gratis" + bordered white "Solicita una demo".

export function FinalCta() {
  return (
    <section
      className="flex h-[360px] flex-col items-center gap-[24px] bg-[var(--color-primary)] px-[80px] py-[96px] text-white"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
      data-figma-node="8458:220"
    >
      <h2 className="h-[52px] w-[880px] text-center text-[40px] font-bold text-white">
        Empieza a entrenar de forma inteligente hoy
      </h2>
      <p className="h-[24px] w-[880px] text-center text-[17px] text-white/80">
        Únete a la beta abierta. Sin tarjeta. Cancela cuando quieras.
      </p>
      <div className="flex items-start gap-[12px]">
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-[56px] w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-training)] text-[16px] font-semibold text-white transition-[filter] duration-150 ease-out hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-training)]/60"
        >
          Crea tu cuenta gratis
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="flex h-[56px] w-[220px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-surface)] text-[16px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Solicita una demo
        </Link>
      </div>
    </section>
  );
}
