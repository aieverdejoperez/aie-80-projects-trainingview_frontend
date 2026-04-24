import type { IconName } from '@/components/ui/icon';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Features — 6 feature cards.

interface Feature {
  icon: IconName | string;
  tint: string;
  title: string;
  desc: string;
}

const FEATURES: Feature[] = [
  {
    icon: 'chart',
    tint: 'var(--color-primary)',
    title: 'SIKU AI',
    desc: 'Tu coach inteligente. Genera planes adaptativos, ajusta cargas en tiempo real y responde en lenguaje natural.',
  },
  {
    icon: 'calendar',
    tint: 'rgb(15,184,130)',
    title: 'Calendario inteligente',
    desc: 'Planifica semanas enteras. Arrastra sesiones, detecta solapes, sincroniza con Google Calendar y Apple.',
  },
  {
    icon: 'perf',
    tint: 'rgb(245,158,11)',
    title: 'Performance Analytics',
    desc: 'CTL, ATL, TSB, zonas de FC, pace y power. Los datos que usan los profesionales, para todos.',
  },
  {
    icon: 'link',
    tint: 'rgb(140,92,245)',
    title: 'Train-Link Marketplace',
    desc: 'Contrata entrenadores certificados. Contratos, pagos en custodia y reviews. Todo integrado.',
  },
  {
    icon: 'users',
    tint: 'rgb(6,182,212)',
    title: 'Red social deportiva',
    desc: 'Grupos, retos, rutas, eventos y gamificación. Entrena con tu gente o conoce a atletas de tu nivel.',
  },
  {
    icon: 'mountain',
    tint: 'rgb(239,68,68)',
    title: 'Multi-deporte con niveles',
    desc: 'Running, trail, ciclismo, natación, fuerza, yoga, triatlón, escalada. Perfiles por deporte y zonas independientes.',
  },
];

export function Features() {
  return (
    <section
      className="bg-[color:var(--color-surface-muted)] py-24"
      id="producto"
      data-component-id="CMP-R001.C001-LND-Features"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <div className="mb-14 flex flex-col items-center gap-3 text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-primary)]">
            Plataforma integral
          </span>
          <h2
            className="max-w-[720px] font-[family-name:var(--font-display)] text-[44px] font-normal leading-[1.1] tracking-[-0.03em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Todo lo que necesitas para entrenar mejor
          </h2>
          <p className="max-w-[600px] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
            Una sola plataforma. Planificación, registro, análisis, marketplace profesional y
            comunidad, conectados entre sí.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-white p-6 transition hover:border-[color:var(--color-primary)]/40 hover:shadow-lg"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: `${f.tint}1A`, color: f.tint }}
              >
                <Icon name={f.icon} size={20} />
              </span>
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
                {f.title}
              </h3>
              <p className="text-[13.5px] leading-[1.55] text-[color:var(--color-text-muted)]">
                {f.desc}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
