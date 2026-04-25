import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Audiences — 3 actores del ecosistema, cada uno con sus 3 features clave.

const AUDIENCES = [
  {
    tone: 'var(--color-primary)',
    icon: 'profile',
    title: 'Para Deportistas',
    desc: 'Registra, planifica y conecta con la comunidad. Gratuito para siempre con el plan base.',
    bullets: [
      'SIKU AI ajusta tu plan',
      '8 deportes, niveles independientes',
      'Wearables Garmin · Apple · Strava',
    ],
    cta: 'Crea tu cuenta gratis',
    href: '/register',
  },
  {
    tone: 'var(--color-accent)',
    icon: 'coach',
    title: 'Para Entrenadores',
    desc: 'Gestiona tu cartera de atletas. Monetiza servicios profesionales en Train-Link.',
    bullets: [
      'Editor de plan + biblioteca',
      'Train-Link · Stripe Connect',
      'Reporting multi-atleta',
    ],
    cta: 'Prueba 14 días gratis',
    href: '/register?role=coach',
  },
  {
    tone: 'var(--color-sport-strength)',
    icon: 'team',
    title: 'Para Clubs y Centros',
    desc: 'Equipos, temporadas, cuotas. Reporting agregado, KYB verificado, facturación centralizada.',
    bullets: [
      'Multi-equipo · multi-rol',
      'KYB + facturación VeriFactu',
      'Comunicación interna',
    ],
    cta: 'Solicita una demo',
    href: '/contact?intent=demo',
  },
];

export function Audiences() {
  return (
    <section
      className="bg-[color:var(--color-surface)] py-24"
      data-component-id="CMP-R001.C001-LND-Audiences"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 flex flex-col gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
            Cada actor del ecosistema
          </span>
          <h2
            className="max-w-[24ch] font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.05] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Una plataforma. Múltiples roles. Cada uno con su flujo.
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {AUDIENCES.map((a) => (
            <article
              key={a.title}
              className="group relative flex flex-col gap-5 overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-7 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[color:var(--color-primary)]/30"
              style={{ ['--tone' as string]: a.tone } as CSSProperties}
            >
              <span
                className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)]"
                style={{
                  background: `color-mix(in oklch, ${a.tone} 14%, transparent)`,
                  color: a.tone,
                }}
              >
                <Icon name={a.icon} size={22} />
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-[20px] font-bold tracking-[-0.018em] text-[color:var(--color-text-strong)]">
                  {a.title}
                </h3>
                <p className="text-[14px] leading-[1.55] text-[color:var(--color-text-muted)]">
                  {a.desc}
                </p>
              </div>

              <ul className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-4">
                {a.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-2 text-[13px] text-[color:var(--color-text)]">
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded-full"
                      style={{ background: `color-mix(in oklch, ${a.tone} 18%, transparent)`, color: a.tone }}
                    >
                      <Icon name="check" size={10} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>

              <Link href={a.href} className="mt-auto">
                <Button full variant="secondary" size="md" className="gap-2">
                  {a.cta}
                  <Icon name="chevron-right" size={14} />
                </Button>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
