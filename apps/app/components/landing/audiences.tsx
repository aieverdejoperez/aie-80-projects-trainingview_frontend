// CMP-R001.C001-LND-Audiences — réplica fiel del Figma Sec-Roles (11142:278).
// h≈638 · bg var(--color-bg) · py-120 px-80 · header (chip PARA QUIÉN + H2 display, sin subhead) · grid 2 roles.
// Card: header row [icono 48×48 con tinte acento + (título 24px bold + subtítulo 14px muted)], divisor 1px,
// checklist de 5 items (<Icon name="check">), y CTA full-width al fondo.
// Deportistas → CTA "Empieza gratis" (lime relleno). Entrenadores → CTA "Prueba 14 días gratis" (outline).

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
      className="flex flex-col items-center gap-12 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="para-quien"
      data-component-id="CMP-R001.C001-LND-Audiences"
      data-figma-node="11142:278"
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold tracking-widest text-[var(--color-primary-deep)]">
          PARA QUIÉN
        </span>
        <h2 className="w-full max-w-[880px] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Una plataforma, dos formas de usarla.
        </h2>
      </header>

      <div className="grid w-full max-w-[1280px] grid-cols-1 items-stretch gap-6 md:grid-cols-2">
        {ROLES.map((role, idx) => (
          <article
            key={role.title}
            className="flex w-full flex-col gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-start gap-4">
              <span
                className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]"
                aria-hidden="true"
              >
                <Icon name={role.icon} size={24} strokeWidth={2} />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-2xl font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {role.title}
                </h3>
                <p className="text-base text-[var(--color-text-muted)]">{role.subtitle}</p>
              </div>
            </div>

            <div className="h-px w-full bg-[var(--color-border)]" />

            <ul className="flex flex-col gap-3">
              {role.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-3 text-base leading-normal text-[var(--color-text)]"
                >
                  <Icon
                    name="check"
                    size={18}
                    className="mt-0.5 shrink-0 text-[color:var(--color-text-strong)]"
                    strokeWidth={2.5}
                  />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={role.href}
              className={`mt-auto flex h-[46px] w-full items-center justify-center rounded-full px-6 text-md font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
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
