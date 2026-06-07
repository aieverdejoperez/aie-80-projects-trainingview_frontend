import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// CMP-R001.C001-LND-Hero — réplica fiel del Figma 8454:6 / 8458:18.
// h=680 · bg #fbfbf9 · py-96 px-80 · gap-64.
// HL (640×488): chip + H1 56px + subhead + 2 CTAs (200×48) + trust marks.
// HR (576×488): mockup browser con calendario semanal Lun-Dom + 3 stats CTL/ATL/TSB.

export function Hero() {
  return (
    <section
      className="flex min-h-[680px] flex-col items-center gap-12 bg-[var(--color-bg)] px-6 py-24 md:px-12 lg:flex-row lg:gap-16 lg:px-20"
      data-component-id="CMP-R001.C001-LND-Hero"
      data-figma-node="8458:18"
    >
      <HeroLeft />
      <HeroRight />
    </section>
  );
}

function HeroLeft() {
  return (
    <div className="flex w-full max-w-[640px] flex-col gap-6 lg:h-[488px] motion-safe:tv-hero-entrance">
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--color-accent)] px-3 py-1">
        <span
          className="h-[8px] w-[8px] rounded-sm bg-[var(--color-training)]"
          aria-hidden="true"
        />
        <span className="text-xs font-semibold text-[var(--color-primary-deep)]">
          SIKU AI · Beta abierta
        </span>
      </span>

      <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-none tracking-tight text-[color:var(--color-text-strong)] sm:text-5xl lg:text-6xl">
        Tu entrenamiento deportivo,
        <br />
        inteligente y conectado.
      </h1>

      <p className="text-lg leading-normal text-[var(--color-text)]">
        Planifica, entrena, analiza y conecta con la primera plataforma deportiva que integra IA
        generativa, marketplace profesional y red social en un ecosistema multi-deporte.
      </p>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start">
        <Link
          href={ROUTES.auth.signUp()}
          className="flex h-[48px] w-full max-w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Empieza gratis →
        </Link>
        <Link
          href={`${ROUTES.landing.contact()}?intent=demo`}
          className="flex h-[48px] w-full max-w-[200px] items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] px-6 text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary)]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Solicita una demo
        </Link>
      </div>

      <ul
        className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-sm font-medium text-[var(--color-text-muted)]"
        aria-label="Garantías"
      >
        <li>✓&nbsp;&nbsp;Sin tarjeta</li>
        <li>✓&nbsp;&nbsp;14 días Pro gratis</li>
        <li>✓&nbsp;&nbsp;Cancela cuando quieras</li>
      </ul>
    </div>
  );
}

function HeroRight() {
  return (
    <div
      className="flex w-full max-w-[576px] flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 lg:h-[488px] motion-safe:tv-hero-entrance"
      style={{ boxShadow: '0px 24px 48px 0px rgba(26, 38, 77, 0.08)' }}
      aria-hidden="true"
    >
      <div className="flex items-center gap-2">
        <span className="h-[12px] w-[12px] rounded-[var(--radius-sm)] bg-[var(--color-danger)]" />
        <span className="h-[12px] w-[12px] rounded-[var(--radius-sm)] bg-[var(--color-warn)]" />
        <span className="h-[12px] w-[12px] rounded-[var(--radius-sm)] bg-[var(--color-success)]" />
        <span className="ml-1 text-2xs font-medium text-[var(--color-text-faint)]">
          ·&nbsp;&nbsp;app.trainingview.com/calendar
        </span>
      </div>

      <div className="flex w-full max-w-[528px] flex-col gap-4 rounded-[var(--radius-lg)] bg-[var(--color-border-soft)] p-5 lg:h-[400px]">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
            Semana 14 · Abr
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">Volumen 8h 32min · TSS 412</span>
        </div>

        <WeekCalendar />

        <div className="flex h-[80px] gap-3">
          <StatCard label="CTL" value="58" delta="+3" />
          <StatCard label="ATL" value="62" delta="-2" />
          <StatCard label="TSB" value="-4" delta="↑" />
        </div>
      </div>
    </div>
  );
}

const WEEK_DAYS: { d: string; n: string; chip?: { label: string; tone: string } }[] = [
  { d: 'L', n: '6', chip: { label: 'Z2 60min', tone: 'var(--color-training)' } },
  { d: 'M', n: '7', chip: { label: 'SIKU', tone: 'var(--color-primary)' } },
  { d: 'X', n: '8' },
  { d: 'J', n: '9', chip: { label: 'Z3 90min', tone: 'var(--color-training)' } },
  { d: 'V', n: '10', chip: { label: 'Test', tone: 'var(--color-warn)' } },
  { d: 'S', n: '11', chip: { label: 'Long 2h', tone: 'var(--color-primary)' } },
  { d: 'D', n: '12' },
];

function WeekCalendar() {
  return (
    <div className="flex h-[160px] w-full max-w-[488px] gap-1.5">
      {WEEK_DAYS.map((day) => (
        <div
          key={day.d + day.n}
          className="flex h-[160px] min-w-0 flex-1 flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 pt-2"
        >
          <span className="text-2xs font-bold text-[var(--color-text-muted)]">{day.d}</span>
          <span className="text-md font-bold text-[color:var(--color-text-strong)]">{day.n}</span>
          {day.chip && (
            <span
              className="flex h-[60px] w-full flex-col items-start overflow-hidden rounded-sm pl-1.5 pt-1 text-3xs font-semibold text-white"
              style={{ background: day.chip.tone }}
            >
              {day.chip.label}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function StatCard({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <div className="flex h-[80px] min-w-0 flex-1 flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-3.5 pt-3">
      <span className="text-2xs font-medium text-[var(--color-text-muted)]">{label}</span>
      <span className="text-2xl font-bold text-[color:var(--color-text-strong)]">{value}</span>
      <span className="text-2xs font-semibold text-[var(--color-success)]">{delta}</span>
    </div>
  );
}
