import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

// CMP-R001.C001-LND-Hero — headline + dual CTA + stats preview.

export function Hero() {
  return (
    <section
      className="relative overflow-hidden border-b border-[color:var(--color-border)] bg-white"
      data-component-id="CMP-R001.C001-LND-Hero"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 20%, rgba(56,89,247,0.08), transparent 40%), radial-gradient(circle at 85% 0%, rgba(15,184,130,0.06), transparent 45%)',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-[1280px] grid-cols-[1.1fr_0.9fr] items-center gap-14 px-14 py-20">
        <div className="flex flex-col gap-7">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[color:var(--color-training)]/30 bg-[color:var(--color-training-soft,rgb(230,248,240))] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[rgb(6,95,70)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-training)]" /> Beta
            abierta en España
          </span>

          <h1
            className="font-[family-name:var(--font-display)] text-[64px] font-normal leading-[1.05] tracking-[-0.035em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            Tu entrenamiento deportivo,{' '}
            <span className="text-[color:var(--color-primary)]">inteligente</span> y{' '}
            <span className="text-[color:var(--color-training)]">conectado</span>.
          </h1>

          <p className="max-w-[520px] text-[17px] leading-[1.6] text-[color:var(--color-text-muted)]">
            La primera plataforma deportiva holística que unifica planificación, registro, análisis,
            entrenadores y comunidad en un solo lugar.
          </p>

          <div className="flex items-center gap-3">
            <Link href="/register">
              <Button size="lg">Empieza gratis</Button>
            </Link>
            <Link href="/pricing">
              <Button variant="secondary" size="lg">
                Ver planes Pro
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-5 text-[12.5px] text-[color:var(--color-text-muted)]">
            <span className="flex items-center gap-1.5">
              <Icon name="profile" size={14} />
              +1.200 pioneros
            </span>
            <span className="flex items-center gap-1.5">
              <Icon name="mountain" size={14} />8 deportes al lanzamiento
            </span>
            <span className="flex items-center gap-1.5">
              <Icon name="star" size={14} />
              4.8★ en beta
            </span>
          </div>
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-[color:var(--color-primary)]/10 to-[color:var(--color-training)]/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-danger)]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-warn)]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-success)]/70" />
          </div>
          <span className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
            app.trainingview.com
          </span>
        </div>
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                Semana 14
              </div>
              <div className="mt-1 font-[family-name:var(--font-display)] text-[20px] text-[color:var(--color-text-strong)]">
                Resumen de la semana
              </div>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[11px] font-bold text-white">
              MV
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { v: '58', l: 'km', tone: 'primary' },
              { v: '62', l: 'TSS', tone: 'training' },
              { v: '94%', l: 'adh.', tone: 'success' },
            ].map((s) => (
              <div
                key={s.l}
                className="rounded-lg border border-[color:var(--color-border-soft)] bg-white p-3"
              >
                <div className="font-[family-name:var(--font-display)] text-[24px] leading-none text-[color:var(--color-text-strong)]">
                  {s.v}
                </div>
                <div className="mt-1 text-[11px] text-[color:var(--color-text-muted)]">{s.l}</div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-primary-soft)] p-3">
            <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[color:var(--color-primary-deep)]">
              <Icon name="perf" size={14} /> Próxima: Intervalos Z4 · 5×4' · hoy 18:30
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: static preview bars
                key={i}
                className="h-6 flex-1 rounded-sm"
                style={{
                  background: `rgba(56,89,247,${0.15 + (i % 5) * 0.15})`,
                  height: `${12 + (i % 6) * 4}px`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
