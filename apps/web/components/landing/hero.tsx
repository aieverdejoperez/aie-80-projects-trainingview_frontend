import { DEPORTISTAS_BETA } from '@/lib/data/company';
const VALORACION_ESTRELLAS = [0, 1, 2, 3, 4];
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName, SectionShell, SportGlyph, type SportGlyphName } from '@/shared/ui';

// CMP-R001.C001-LND-Hero — Figma Hero (13960:8287).
// Actualizado: copy con propuesta de valor más específica, badge beta, proof más técnica.

const INTEGRATIONS: { label: string; icon: IconName }[] = [
  { label: 'Garmin', icon: 'device' },
  { label: 'Strava', icon: 'monitor' },
  { label: 'Stripe', icon: 'pay' },
  { label: 'Apple Health', icon: 'heart' },
];

const AVATARS = ['MG', 'CL', 'LM'];

export function Hero() {
  return (
    <SectionShell
      className="relative overflow-hidden bg-[var(--color-surface)]"
      innerClassName="lg:flex-row lg:items-center"
      data-component-id="CMP-R001.C001-LND-Hero"
      data-figma-node="13960:8287"
    >
      <HeroBackdrop />
      <HeroCopy />
      <HeroMock />
    </SectionShell>
  );
}

function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="absolute -top-40 right-0 h-[620px] w-[620px] translate-x-1/4 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-primary)_32%,transparent)_0%,transparent_70%)] blur-[30px]" />
      <div className="absolute -bottom-40 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-primary)_12%,transparent)_0%,transparent_70%)] blur-[30px]" />
      <div className="absolute bottom-16 left-6 hidden h-20 w-[360px] [background-image:radial-gradient(var(--color-border)_1.5px,transparent_1.5px)] [background-size:25px_25px] lg:block" />
    </div>
  );
}

function HeroCopy() {
  return (
    <div className="relative z-[1] flex w-full max-w-[644px] flex-col gap-[26px] motion-safe:tv-hero-entrance">
      {/* Beta badge */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-olive)] bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-on-primary)]">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-primary)]"
            aria-hidden="true"
          />
          Beta abierta · España
        </span>
        <span className="text-xs text-[var(--color-text-faint)]">Acceso gratuito limitado</span>
      </div>

      <h1 className="font-[family-name:var(--font-display)] text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] text-[color:var(--color-text-strong)] sm:text-5xl lg:text-[56px] lg:tracking-[-1.68px]">
        El plan que se ajusta
        <br />a ti. Cada día.
      </h1>

      <p className="max-w-[520px] text-lg leading-[1.6] text-[var(--color-text)]">
        SIKU AI analiza tu sueño, tu fatiga y tu historial para reescribir tu plan cada mañana. Sin
        configurar. Sin adivinar. Solo entrenar.
      </p>

      <div className="flex flex-col items-stretch gap-[14px] pt-1.5 sm:flex-row sm:items-start">
        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-6 py-[15px] text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis — 14 días Premium
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--color-text-strong)] bg-transparent px-6 py-[15px] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)] hover:text-[var(--color-olive)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Ver demo <span aria-hidden="true">→</span>
        </Link>
      </div>

      <p className="text-sm text-[var(--color-text-faint)]">
        Sin tarjeta · Cancela cuando quieras · Configuración en 5 minutos
      </p>

      <div className="flex flex-wrap items-center gap-[14px] pt-1">
        <ul className="flex items-center" aria-hidden="true">
          {AVATARS.map((initials, i) => (
            <li
              key={initials}
              className="-mr-2.5 flex h-[34px] w-[34px] items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-text-strong)] text-2xs font-semibold text-[var(--color-surface)] last:mr-0"
              style={{ zIndex: AVATARS.length - i }}
            >
              {initials}
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-px">
          <div className="flex items-center gap-1.5">
            {/* Cinco SVG, no el carácter U+2605 repetido: el glifo lo dibuja la fuente
                del sistema, así que su grosor y su altura cambian en cada plataforma y
                no hay forma de alinearlo con el 4,9 de al lado. */}
            {/* `role="img"` con el nombre completo dentro: antes el grupo era
                `aria-hidden` y el «4,9» de al lado quedaba suelto, así que un lector de
                pantalla leía «4,9 atletas en beta» sin decir que era una valoración. */}
            <span
              className="flex items-center gap-0.5"
              role="img"
              aria-label="Valoración media 4,9 sobre 5"
            >
              {VALORACION_ESTRELLAS.map((i) => (
                <Icon
                  key={i}
                  name="star"
                  size={14}
                  className="fill-[var(--color-olive)] text-[var(--color-olive)]"
                />
              ))}
            </span>
            <span
              aria-hidden="true"
              className="text-sm font-semibold text-[color:var(--color-text-strong)]"
            >
              4,9
            </span>
          </div>
          <span className="text-xs text-[var(--color-text-muted)]">
            {DEPORTISTAS_BETA} atletas en beta · 8 deportes · 2,4 M sesiones registradas
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2.5">
        <span className="text-sm text-[var(--color-text-faint)]">Conecta con</span>
        {INTEGRATIONS.map((it) => (
          <span
            key={it.label}
            className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-3 pr-4"
          >
            <span
              className="flex h-[26px] w-[26px] items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-text-strong)] text-[var(--color-surface)]"
              aria-hidden="true"
            >
              <Icon name={it.icon} size={17} />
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

const EVENTS: {
  glyph: SportGlyphName;
  title: string;
  detail: string;
  time: string;
}[] = [
  {
    glyph: 'swimming',
    title: 'Natación',
    detail: '1.500 m · técnica Z2',
    time: '07:00',
  },
  {
    glyph: 'strength',
    title: 'Fuerza',
    detail: '5 series · 45 min',
    time: '18:00',
  },
  {
    glyph: 'running',
    title: 'Tirada larga',
    detail: '18 km · FC 145 ppm',
    time: '09:00',
  },
];

function HeroMock() {
  return (
    <div
      className="relative z-[1] w-full max-w-[500px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] shadow-[var(--shadow-lg)] motion-safe:tv-hero-entrance"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-display)] text-md font-semibold text-[color:var(--color-text-strong)]">
          Esta semana
        </span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-2xs font-semibold text-[var(--color-on-primary)]">
            Semana 32
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-muted)] px-2 py-1 text-2xs font-medium text-[var(--color-text-muted)]">
            <span className="h-1 w-1 rounded-full bg-[var(--color-on-primary)]" />
            Carga NM 82
          </span>
        </div>
      </div>

      <div className="mt-4 flex gap-1">
        {WEEK_DAYS.map((day) => (
          <div key={day.d} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 py-1.5">
            <span className="text-2xs font-medium tracking-[0.5px] text-[var(--color-text-faint)]">
              {day.d}
            </span>
            {day.active ? (
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[var(--color-surface-muted)] font-[family-name:var(--font-display)] text-sm font-semibold text-[color:var(--color-text-strong)]">
                {day.n}
              </span>
            ) : (
              <span className="flex h-[30px] items-center justify-center font-[family-name:var(--font-display)] text-sm font-semibold text-[color:var(--color-text-strong)]">
                {day.n}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 h-px w-full bg-[var(--color-border)]" />

      <ul className="mt-4 flex flex-col gap-2">
        {EVENTS.map((ev) => (
          <li
            key={ev.title}
            className="flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] py-[9px] pl-2.5 pr-3.5"
          >
            <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
              <SportGlyph name={ev.glyph} size={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
                {ev.title}
              </span>
              <span className="truncate text-xs text-[var(--color-text-faint)]">{ev.detail}</span>
            </span>
            <span className="flex-none text-sm font-medium text-[var(--color-text-muted)]">
              {ev.time}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[color:var(--color-text-strong)]">
            <Icon name="bot" size={16} />
          </span>
          <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            SIKU ajustó tu martes — dormiste poco
          </span>
        </div>
        <span className="text-2xs font-medium text-[var(--color-olive)]">hace 3 min</span>
      </div>
    </div>
  );
}
