import type { CSSProperties } from 'react';
import type { IconName } from '@/components/ui/icon';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Features — 6 capabilities. Layout asimétrico (2 destacadas + 4 estándar)
// para evitar el "identical card grid" cliché que /impeccable banea.

interface Feature {
  icon: IconName | string;
  tone: string;
  title: string;
  desc: string;
  meta?: string;
  size?: 'wide' | 'std';
}

const FEATURES: Feature[] = [
  {
    icon: 'zap',
    tone: 'var(--color-primary)',
    title: 'SIKU AI',
    desc: 'Tu coach inteligente. Genera planes adaptativos, ajusta cargas en tiempo real y responde en lenguaje natural — periodización, zonas y notación técnica incluidas.',
    meta: 'Núcleo de la plataforma',
    size: 'wide',
  },
  {
    icon: 'link',
    tone: 'var(--color-accent)',
    title: 'Train-Link Marketplace',
    desc: 'Contrata entrenadores, fisios y nutricionistas certificados. Contratos, pagos en custodia con Stripe Connect y reviews. Todo dentro de la app.',
    meta: 'Monetización integrada',
    size: 'wide',
  },
  {
    icon: 'calendar',
    tone: 'var(--color-sport-cycling)',
    title: 'Calendario inteligente',
    desc: 'Planifica semanas. Arrastra sesiones, detecta solapes, sincroniza con Google Calendar y Apple.',
    size: 'std',
  },
  {
    icon: 'chart',
    tone: 'var(--color-sport-strength)',
    title: 'Performance Analytics',
    desc: 'CTL · ATL · TSB · ACWR · zonas FC/pace/power. La telemetría que usan los pros, para todos.',
    size: 'std',
  },
  {
    icon: 'users',
    tone: 'var(--color-sport-triathlon)',
    title: 'Red social deportiva',
    desc: 'Grupos, retos, rutas, eventos y gamificación. Entrena con tu gente, sin ruido externo.',
    size: 'std',
  },
  {
    icon: 'mountain',
    tone: 'var(--color-sport-trail)',
    title: 'Multi-deporte real',
    desc: '8 deportes desde el lanzamiento, modelo de datos unificado, FIT export y wearables.',
    size: 'std',
  },
];

export function Features() {
  return (
    <section
      className="bg-[color:var(--color-surface-muted)] py-28"
      id="producto"
      data-component-id="CMP-R001.C001-LND-Features"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 grid max-w-[820px] gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
            Plataforma completa
          </span>
          <h2
            className="font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.05] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Todo lo que necesitas para entrenar mejor.
          </h2>
          <p className="max-w-[60ch] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
            Una sola plataforma donde convergen planificación, registro, análisis, marketplace
            profesional y comunidad. Sin saltar entre apps.
          </p>
        </div>

        <div className="grid grid-cols-12 gap-5">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} feature={f} />
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ feature: f }: { feature: Feature }) {
  const span = f.size === 'wide' ? 'col-span-6' : 'col-span-3';
  return (
    <article
      className={`${span} group relative flex flex-col gap-4 overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[color:var(--color-primary)]/30 hover:[box-shadow:var(--shadow-md)]`}
    >
      <span
        className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)]"
        style={{
          background: `color-mix(in oklch, ${f.tone} 14%, transparent)`,
          color: f.tone,
        } as CSSProperties}
      >
        <Icon name={f.icon} size={20} />
      </span>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[17px] font-semibold tracking-[-0.012em] text-[color:var(--color-text-strong)]">
            {f.title}
          </h3>
          {f.meta && (
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
              {f.meta}
            </span>
          )}
        </div>
        <p className="text-[13.5px] leading-[1.55] text-[color:var(--color-text-muted)]">{f.desc}</p>
      </div>
    </article>
  );
}
