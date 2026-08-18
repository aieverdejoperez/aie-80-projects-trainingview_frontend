// CMP-R001.C001-LND-Audiences — réplica fiel del Figma Sec-Roles (13960:8826).
// Sec: bg var(--color-surface-muted) (#fafaf9) · py-80 px-48 · gap-36 · header (eyebrow PARA QUIÉN texto plano + H2 38px, sin subhead) · grid 2 roles.
// Card: header row [icono 48×48 chip GRIS #f3f3f5→surface-muted con icono onyx + (título 24px extrabold + subtítulo 15px muted)], divisor 1px,
// checklist de 5 items (<Icon name="check">), y CTA full-width al fondo.
// Deportistas → CTA "Empieza gratis" (lima relleno). Entrenadores → CTA "Prueba 14 días gratis" (outline oscuro).

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName, SectionHeader, SectionShell } from '@/shared/ui';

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
    <SectionShell
      className="bg-[var(--color-surface-muted)]"
      id="para-quien"
      data-component-id="CMP-R001.C001-LND-Audiences"
      data-figma-node="13960:8826"
    >
      <SectionHeader eyebrow="PARA QUIÉN" title="Una plataforma, dos formas de usarla." />

      <div className="grid w-full grid-cols-1 items-stretch gap-6 md:grid-cols-2">
        {ROLES.map((role, idx) => (
          <article
            key={role.title}
            className="flex w-full flex-col gap-[18px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-[var(--shadow-md)] motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center gap-3.5">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
                aria-hidden="true"
              >
                <Icon name={role.icon} size={24} strokeWidth={2} />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-[-0.48px] text-[color:var(--color-text-strong)]">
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
    </SectionShell>
  );
}
