import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-FinalCTA — closing CTA. Dark navy, accent teal CTA primario.

export function FinalCta() {
  return (
    <section
      className="relative overflow-hidden bg-[color:var(--color-primary-deep)] py-28 text-white"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'radial-gradient(50% 60% at 18% 20%, color-mix(in oklch, var(--color-accent) 18%, transparent), transparent 60%), radial-gradient(40% 50% at 86% 80%, color-mix(in oklch, var(--color-primary-light) 22%, transparent), transparent 60%)',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1280px] grid-cols-[1.4fr_0.8fr] items-center gap-10 px-14">
        <div className="flex flex-col gap-5">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            Beta abierta · España
          </span>
          <h2
            className="max-w-[22ch] font-[family-name:var(--font-display)] text-[48px] font-bold leading-[1.05] tracking-[-0.025em] text-white"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Empieza a entrenar de forma inteligente hoy.
          </h2>
          <p className="max-w-[60ch] text-[16px] leading-[1.55] text-white/75">
            Únete a la beta. Sin tarjeta, sin compromiso, cancela cuando quieras. Tu cuenta de
            deportista se queda gratis para siempre.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link href="/register">
              <Button
                size="lg"
                className="gap-2 bg-[color:var(--color-accent)] text-white hover:brightness-110 focus-visible:ring-[color:var(--color-accent)]/40"
              >
                Crea tu cuenta gratis
                <Icon name="chevron-right" size={16} />
              </Button>
            </Link>
            <Link href="/contact?intent=demo">
              <Button
                size="lg"
                variant="secondary"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                Solicita una demo
              </Button>
            </Link>
          </div>
        </div>

        <ul className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-white/10 bg-white/[0.04] p-5">
          {[
            { label: 'Setup en 3 minutos', meta: 'Sin tarjeta' },
            { label: '14 días Pro gratis', meta: 'Pruebas todo el ecosistema' },
            { label: 'Soporte humano', meta: 'Lun-Vie · ES · CA · EN' },
          ].map((item) => (
            <li key={item.label} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent)]/15 text-[color:var(--color-accent)]">
                <Icon name="check" size={11} />
              </span>
              <span className="flex flex-col">
                <span className="text-[14px] font-semibold text-white">{item.label}</span>
                <span className="text-[12.5px] text-white/65">{item.meta}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
