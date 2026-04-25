import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Hero — eyebrow + headline + dual CTA + trust marks + app preview.

export function Hero() {
  return (
    <section
      className="relative overflow-hidden border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
      data-component-id="CMP-R001.C001-LND-Hero"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(60% 60% at 12% 18%, color-mix(in oklch, var(--color-primary) 10%, transparent), transparent 70%), radial-gradient(50% 60% at 88% 0%, color-mix(in oklch, var(--color-accent) 8%, transparent), transparent 70%)',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1280px] grid-cols-[1.05fr_0.95fr] items-center gap-12 px-14 pb-24 pt-20">
        <div className="flex flex-col gap-7">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)]/55 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-accent)]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 rounded-full bg-[color:var(--color-accent)] opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[color:var(--color-accent)]" />
            </span>
            SIKU AI · Beta abierta en España
          </span>

          <h1
            className="max-w-[14ch] font-[family-name:var(--font-display)] text-[60px] font-bold leading-[1.04] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Tu entrenamiento deportivo,{' '}
            <span className="text-[color:var(--color-primary)]">inteligente</span> y{' '}
            <span className="text-[color:var(--color-accent)]">conectado</span>.
          </h1>

          <p className="max-w-[60ch] text-[17px] leading-[1.55] text-[color:var(--color-text-muted)]">
            Planifica, entrena, analiza y conecta con la primera plataforma deportiva que integra IA
            generativa, marketplace profesional y red social en un ecosistema multi-deporte.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/register">
              <Button size="lg" className="gap-2">
                Empieza gratis
                <Icon name="chevron-right" size={16} />
              </Button>
            </Link>
            <Link href="/contact?intent=demo">
              <Button variant="secondary" size="lg">
                Solicita una demo
              </Button>
            </Link>
          </div>

          <ul
            className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[12.5px] text-[color:var(--color-text-muted)]"
            aria-label="Garantías de la beta"
          >
            {[
              'Sin tarjeta',
              '14 días Pro gratis',
              'Cancela cuando quieras',
            ].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]">
                  <Icon name="check" size={10} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div className="relative" aria-hidden="true">
      <div
        className="pointer-events-none absolute -inset-6 rounded-[24px]"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 50%, color-mix(in oklch, var(--color-primary) 16%, transparent), transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
      <div
        className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center gap-2 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-2.5">
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-danger)]/60" />
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-warn)]/60" />
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-success)]/60" />
          <span className="ml-2 font-mono text-[10px] tracking-tight text-[color:var(--color-text-faint)]">
            app.trainingview.com / planning / week
          </span>
        </div>

        <div className="p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                Semana 14 · Abril
              </div>
              <div className="mt-0.5 font-[family-name:var(--font-display)] text-[19px] font-bold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                Volumen 8h 32min · TSS 412
              </div>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))' }}
            >
              MV
            </span>
          </div>

          <WeekCalendarMini />

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[
              { l: 'CTL', v: '58', d: '+3', tone: 'positive' as const },
              { l: 'ATL', v: '62', d: '-2', tone: 'neutral' as const },
              { l: 'TSB', v: '-4', d: '↑', tone: 'caution' as const },
            ].map((s) => (
              <div
                key={s.l}
                className="rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3"
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                  {s.l}
                </div>
                <div className="mt-1 font-[family-name:var(--font-display)] text-[24px] font-bold leading-none text-[color:var(--color-text-strong)]">
                  {s.v}
                </div>
                <div
                  className={`mt-1 font-mono text-[11px] ${
                    s.tone === 'positive'
                      ? 'text-[color:var(--color-success)]'
                      : s.tone === 'caution'
                        ? 'text-[color:var(--color-warn)]'
                        : 'text-[color:var(--color-text-muted)]'
                  }`}
                >
                  {s.d}
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-4 flex items-center gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-primary)]/15 bg-[color:var(--color-primary-soft)] px-3 py-2.5 text-[12px]"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-white">
              <Icon name="zap" size={11} />
            </span>
            <span className="font-medium text-[color:var(--color-primary-deep)]">SIKU sugiere:</span>
            <span className="text-[color:var(--color-text)]">recuperación activa mañana, fatiga TSB &lt; 0.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const WEEK_DAYS: { d: string; n: string; type?: 'z2' | 'z3' | 'siku' | 'test' | 'long'; label?: string }[] = [
  { d: 'L', n: '6', type: 'z2', label: 'Z2 · 60′' },
  { d: 'M', n: '7', type: 'siku', label: 'SIKU' },
  { d: 'X', n: '8' },
  { d: 'J', n: '9', type: 'z3', label: 'Z3 · 90′' },
  { d: 'V', n: '10', type: 'test', label: 'Test' },
  { d: 'S', n: '11', type: 'long', label: 'Long 2h' },
  { d: 'D', n: '12' },
];

function WeekCalendarMini() {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {WEEK_DAYS.map((day) => (
        <div
          key={day.d + day.n}
          className="flex flex-col gap-1 rounded-[var(--radius-sm)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-2"
        >
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
              {day.d}
            </span>
            <span className="font-[family-name:var(--font-display)] text-[14px] font-bold leading-none text-[color:var(--color-text-strong)]">
              {day.n}
            </span>
          </div>
          {day.type ? (
            <span
              className="mt-1 truncate rounded-[var(--radius-sm)] px-1.5 py-1 text-[9px] font-semibold"
              style={getDayChipStyle(day.type)}
              title={day.label}
            >
              {day.label}
            </span>
          ) : (
            <span className="mt-1 h-5 rounded-[var(--radius-sm)] border border-dashed border-[color:var(--color-border)]" />
          )}
        </div>
      ))}
    </div>
  );
}

function getDayChipStyle(type: 'z2' | 'z3' | 'siku' | 'test' | 'long'): React.CSSProperties {
  switch (type) {
    case 'z2':
      return { background: 'color-mix(in oklch, var(--color-sport-running) 14%, transparent)', color: 'var(--color-sport-running)' };
    case 'z3':
      return { background: 'color-mix(in oklch, var(--color-sport-cycling) 16%, transparent)', color: 'var(--color-sport-cycling)' };
    case 'siku':
      return { background: 'color-mix(in oklch, var(--color-primary) 14%, transparent)', color: 'var(--color-primary)' };
    case 'test':
      return { background: 'color-mix(in oklch, var(--color-sport-strength) 14%, transparent)', color: 'var(--color-sport-strength)' };
    case 'long':
      return { background: 'color-mix(in oklch, var(--color-accent) 18%, transparent)', color: 'var(--color-accent)' };
  }
}
