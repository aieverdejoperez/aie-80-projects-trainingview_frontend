// CMP-R001.C001-LND-Audiences — réplica fiel del Figma Sec-Roles (11142:278).
// Sec: bg var(--color-surface-muted) (#fafaf9) · py-80 px-48 · gap-36 · header (eyebrow PARA QUIÉN texto plano + H2 38px, sin subhead) · grid 2 roles.
// Card: header row [icono 48×48 con tinte lima 18% + (título 24px bold + subtítulo 15px muted)], divisor 1px,
// checklist de 5 items (<Icon name="check">), y CTA full-width al fondo.
// Deportistas → CTA "Empieza gratis" (lima relleno). Entrenadores → CTA "Prueba 14 días gratis" (outline oscuro).

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName } from '@/shared/ui';

interface Role {
  icon: IconName;
  title: string;
  subtitle: string;
  features: string[];
  cta: string;
  href: string;
  featured: boolean;
}

const ROLES: Role[] = [
  {
    icon: 'monitor',
    title: 'Para Deportistas',
    subtitle: 'Tu entrenamiento, bajo control.',
    features: [
      'Planifica y registra tus entrenamientos',
      'Análisis de rendimiento con SIKU AI',
      'Sincroniza Garmin, Strava y wearables',
      'Comunidad, retos y feed social',
      'Marketplace de entrenadores y planes',
    ],
    cta: 'Empieza gratis',
    href: `${ROUTES.auth.signUp()}?intent=athlete`,
    featured: true,
  },
  {
    icon: 'users',
    title: 'Para Entrenadores',
    subtitle: 'Gestiona y haz crecer a tus atletas.',
    features: [
      'Gestiona múltiples atletas desde un panel',
      'Crea plantillas y programas reutilizables',
      'Dashboard de seguimiento y alertas',
      'Sesiones en directo con tus atletas',
      'Vende tus servicios en el Marketplace',
    ],
    cta: 'Prueba 14 días gratis',
    href: `${ROUTES.auth.signUp()}?intent=coach`,
    featured: false,
  },
];

export function Audiences() {
  return (
    <section
      className="flex flex-col items-center gap-9 bg-[var(--color-surface-muted)] px-6 py-20 md:px-12 lg:px-20"
      id="para-quien"
      data-component-id="CMP-R001.C001-LND-Audiences"
      data-figma-node="11142:278"
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-3">
        <span className="text-sm font-semibold uppercase tracking-[2px] text-[var(--color-text-muted)]">
          PARA QUIÉN
        </span>
        <h2 className="w-full text-center font-[family-name:var(--font-display)] text-[38px] font-bold leading-tight tracking-[-0.76px] text-[color:var(--color-text-strong)]">
          Una plataforma, dos formas de usarla.
        </h2>
      </header>

      <div className="grid w-full max-w-[1280px] grid-cols-1 items-stretch gap-6 md:grid-cols-2">
        {ROLES.map((role, idx) => (
          <article
            key={role.title}
            className="flex w-full flex-col gap-[18px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-[var(--shadow-lg)] motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center gap-3.5">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary)]/[0.18] text-[color:var(--color-primary-deep)]"
                aria-hidden="true"
              >
                <Icon name={role.icon} size={24} strokeWidth={2} />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight tracking-[-0.48px] text-[color:var(--color-text-strong)]">
                  {role.title}
                </h3>
                <p className="text-md text-[var(--color-text-muted)]">{role.subtitle}</p>
              </div>
            </div>

            <div className="h-px w-full bg-[var(--color-border)]" />

            <ul className="flex flex-col gap-[13px]">
              {role.features.map((f) => (
                <li
                  key={f}
                  className="flex items-center gap-2.5 text-md leading-normal text-[var(--color-text)]"
                >
                  <Icon
                    name="check"
                    size={18}
                    className="shrink-0 text-[color:var(--color-text-strong)]"
                    strokeWidth={2.5}
                  />
                  <span className="flex-1">{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={role.href}
              className={`mt-auto flex w-full items-center justify-center rounded-full px-6 py-3.5 text-md font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                role.featured
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-deep)]'
                  : 'border-[1.5px] border-[var(--color-text-strong)] bg-transparent text-[color:var(--color-text-strong)] hover:bg-[var(--color-text-strong)]/5'
              }`}
            >
              {role.cta}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
