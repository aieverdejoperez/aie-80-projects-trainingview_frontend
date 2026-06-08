import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName } from '@/shared/ui';

// CMP-R001.C001-LND-Hero — réplica fiel del Figma Hero (11118:175).
// Izq (Hero-Copy 11118:176): H1 + subhead + 2 CTAs (Empieza gratis / Ver demo →) +
//   microcopy + social-proof (avatares + 4,9 + atletas) + "Sincroniza con" chips.
// Der (Hero-Mock 11119:175): WeekCard "Esta semana" · pill Semana 32 · strip LUN-DOM
//   (VIE 16 activo) · 3 eventos + footer SIKU.

const INTEGRATIONS: { label: string; icon: IconName }[] = [
  { label: 'Garmin', icon: 'device' },
  { label: 'Strava', icon: 'monitor' },
  { label: 'Stripe', icon: 'pay' },
  { label: 'Apple Health', icon: 'heart' },
];

const AVATARS = ['MG', 'CL', 'LM'];

export function Hero() {
  return (
    <section
      className="relative flex flex-col items-center gap-12 overflow-hidden bg-[var(--color-bg)] px-6 py-16 md:px-12 lg:flex-row lg:items-center lg:gap-12 lg:px-12 lg:py-20"
      data-component-id="CMP-R001.C001-LND-Hero"
      data-figma-node="11118:175"
    >
      <HeroCopy />
      <HeroMock />
    </section>
  );
}

function HeroCopy() {
  return (
    <div className="flex w-full max-w-[644px] flex-col gap-7 motion-safe:tv-hero-entrance">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-[color:var(--color-text-strong)] sm:text-5xl lg:text-6xl">
        Entrena con datos. Progresa con intención.
      </h1>

      <p className="max-w-[520px] text-lg leading-relaxed text-[var(--color-text)]">
        Planificación, análisis, comunidad y marketplace en una sola plataforma — potenciada por
        SIKU AI. Diseñada para 8 deportes y todos los niveles.
      </p>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start">
        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex h-[48px] items-center justify-center rounded-full bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="inline-flex h-[48px] items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] px-6 text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Ver demo <span aria-hidden="true">→</span>
        </Link>
      </div>

      <p className="text-sm text-[var(--color-text-muted)]">
        Sin tarjeta de crédito · Cancela cuando quieras
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <ul className="flex items-center" aria-hidden="true">
          {AVATARS.map((initials, i) => (
            <li
              key={initials}
              className="-ml-2 flex h-[34px] w-[34px] items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-surface-muted)] text-2xs font-bold text-[color:var(--color-text-strong)] first:ml-0"
              style={{ zIndex: AVATARS.length - i }}
            >
              {initials}
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[var(--color-primary)]" aria-hidden="true">
              ★★★★★
            </span>
            <span className="text-sm font-bold text-[color:var(--color-text-strong)]">4,9</span>
          </div>
          <span className="text-xs text-[var(--color-text-muted)]">
            +12.000 atletas ya entrenan con TrainingView
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <span className="text-sm text-[var(--color-text-muted)]">Sincroniza con</span>
        {INTEGRATIONS.map((it) => (
          <span
            key={it.label}
            className="inline-flex h-[46px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-text-strong)] text-[var(--color-surface)]"
              aria-hidden="true"
            >
              <Icon name={it.icon} size={16} />
            </span>
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              {it.label}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

const WEEK_DAYS = [
  { d: 'LUN', n: '12' },
  { d: 'MAR', n: '13' },
  { d: 'MIÉ', n: '14' },
  { d: 'JUE', n: '15' },
  { d: 'VIE', n: '16', active: true },
  { d: 'SÁB', n: '17' },
  { d: 'DOM', n: '18' },
];

const EVENTS: { icon: IconName; title: string; detail: string; time: string }[] = [
  { icon: 'monitor', title: 'Natación', detail: '1.500 m · técnica', time: '07:00' },
  { icon: 'session', title: 'Fuerza', detail: '5 series · 45 min', time: '18:00' },
  { icon: 'route', title: 'Tirada larga', detail: '18 km · Z2', time: '09:00' },
];

function HeroMock() {
  return (
    <div
      className="w-full max-w-[500px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] motion-safe:tv-hero-entrance"
      style={{ boxShadow: '0px 24px 48px 0px rgba(26, 38, 77, 0.08)' }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold text-[color:var(--color-text-strong)]">Esta semana</span>
        <span className="inline-flex items-center rounded-full bg-[var(--color-accent)] px-2.5 py-1 text-2xs font-semibold text-[var(--color-primary-deep)]">
          Semana 32
        </span>
      </div>

      <div className="mt-5 flex">
        {WEEK_DAYS.map((day) => (
          <div key={day.d} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="text-2xs font-semibold text-[var(--color-text-muted)]">{day.d}</span>
            {day.active ? (
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[var(--color-primary)] text-md font-bold text-[var(--color-on-primary)]">
                {day.n}
              </span>
            ) : (
              <span className="flex h-[30px] items-center justify-center text-md font-bold text-[color:var(--color-text-strong)]">
                {day.n}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 h-px w-full bg-[var(--color-border)]" />

      <ul className="mt-3 flex flex-col gap-2">
        {EVENTS.map((ev) => (
          <li
            key={ev.title}
            className="flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] px-2.5 py-2"
          >
            <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-text-strong)] text-[var(--color-surface)]">
              <Icon name={ev.icon} size={18} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                {ev.title}
              </span>
              <span className="truncate text-xs text-[var(--color-text-muted)]">{ev.detail}</span>
            </span>
            <span className="flex-none text-sm font-semibold text-[var(--color-text-muted)]">
              {ev.time}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-accent)] px-3 py-2.5">
        <span className="text-[var(--color-primary-deep)]">
          <Icon name="zap" size={16} />
        </span>
        <span className="text-sm font-semibold text-[var(--color-primary-deep)]">
          SIKU AI optimizó tu semana
        </span>
      </div>
    </div>
  );
}
