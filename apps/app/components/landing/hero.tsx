import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName, SectionShell, SportGlyph, type SportGlyphName } from '@/shared/ui';

// CMP-R001.C001-LND-Hero — réplica fiel del Figma Hero (13960:8287).
// Figma: gap-40 px-48 py-76 · bg --color-bg + Hero-BG decorativo (13960:8288): glow lima
//   top-right (ellipse 620), glow suave bottom-left (520), grid de puntos bottom-left y
//   línea-gráfico tenue cruzando a media altura. Reconstruido con tokens (radial-gradient
//   sobre --color-primary + SVG), anclado a esquinas para sobrevivir al layout responsive.
// Izq (Hero-Copy 13960:8341, gap-26): H1 56px/-1.68px/leading-1.02 en 2 líneas + subhead 18px
//   + 2 CTAs (Empieza gratis / Ver demo →) + microcopy 13px + social-proof (3 avatares + ★ 4,9)
//   + "Sincroniza con" + 4 chips integración.
// Der (Hero-Mock 13960:8369, w-500): WeekCard p-22 r-20 "Esta semana" · pill Semana 32 · strip
//   LUN-DOM (VIE 16 activo GRIS #f3f3f5 → surface-muted, NO lima — así está en este frame) ·
//   3 eventos (sport-glyph) + footer SIKU (bot, primary-soft).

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
      className="relative overflow-hidden bg-[var(--color-bg)]"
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

// Hero-BG (Figma 13960:8288): decoración reconstruida con tokens y anclada a esquinas para
// sobrevivir al layout responsive (el Figma es un lienzo fijo de 1280×739). Glows lima +
// grid de puntos + línea-gráfico; aria-hidden y detrás del contenido (z-0).
function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="absolute -top-40 right-0 h-[620px] w-[620px] translate-x-1/4 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-primary)_32%,transparent)_0%,transparent_70%)] blur-[30px]" />
      <div className="absolute -bottom-40 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--color-primary)_12%,transparent)_0%,transparent_70%)] blur-[30px]" />
      <div className="absolute bottom-16 left-6 hidden h-20 w-[360px] [background-image:radial-gradient(var(--color-border)_1.5px,transparent_1.5px)] [background-size:25px_25px] lg:block" />
      <svg
        className="absolute inset-x-0 top-1/2 hidden h-24 w-full -translate-y-1/2 text-[color-mix(in_oklch,var(--color-text-strong)_12%,transparent)] lg:block"
        viewBox="0 0 1000 96"
        fill="none"
        preserveAspectRatio="none"
      >
        <polyline
          points="0,66 100,58 200,70 300,48 400,60 500,40 600,52 700,38 800,50 900,32 1000,44"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function HeroCopy() {
  return (
    <div className="relative z-[1] flex w-full max-w-[644px] flex-col gap-[26px] motion-safe:tv-hero-entrance">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] text-[color:var(--color-text-strong)] sm:text-5xl lg:text-[56px] lg:tracking-[-1.68px]">
        Entrena con datos.
        <br />
        Progresa con intención.
      </h1>

      <p className="max-w-[520px] text-lg leading-[1.6] text-[var(--color-text)]">
        Planificación, análisis, comunidad y marketplace en una sola plataforma — potenciada por
        SIKU AI. Diseñada para 8 deportes y todos los niveles.
      </p>

      <div className="flex flex-col items-stretch gap-[14px] pt-1.5 sm:flex-row sm:items-start">
        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-6 py-[15px] text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--color-text-strong)] bg-transparent px-6 py-[15px] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)] hover:text-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Ver demo <span aria-hidden="true">→</span>
        </Link>
      </div>

      <p className="text-sm text-[var(--color-text-faint)]">
        Sin tarjeta de crédito · Cancela cuando quieras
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
            <span
              className="text-sm tracking-[1px] text-[var(--color-primary-deep)]"
              aria-hidden="true"
            >
              ★★★★★
            </span>
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">4,9</span>
          </div>
          <span className="text-xs text-[var(--color-text-muted)]">
            +12.000 atletas ya entrenan con TrainingView
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2.5">
        <span className="text-sm text-[var(--color-text-faint)]">Sincroniza con</span>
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

// Eventos del WeekCard: el Figma usa CMP-ICON-Sports (pictogramas de disciplina),
// no iconos genéricos. Natación→swimming, Fuerza→strength, Tirada larga→running.
const EVENTS: { glyph: SportGlyphName; title: string; detail: string; time: string }[] = [
  { glyph: 'swimming', title: 'Natación', detail: '1.500 m · técnica', time: '07:00' },
  { glyph: 'strength', title: 'Fuerza', detail: '5 series · 45 min', time: '18:00' },
  { glyph: 'running', title: 'Tirada larga', detail: '18 km · Z2', time: '09:00' },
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
        <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-2xs font-semibold text-[var(--color-primary-deep)]">
          Semana 32
        </span>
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

      <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] px-3 py-2.5">
        <span className="text-[var(--color-primary-deep)]">
          <Icon name="bot" size={16} />
        </span>
        <span className="text-xs font-semibold text-[var(--color-primary-deep)]">
          SIKU AI optimizó tu semana
        </span>
      </div>
    </div>
  );
}
