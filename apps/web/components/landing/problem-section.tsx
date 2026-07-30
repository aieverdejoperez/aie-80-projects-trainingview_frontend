import { Icon, type IconName, SectionShell } from '@/shared/ui';

// CMP-R001.C001-LND-Problem — sección de dolor antes de "Cómo funciona".
// Nombra el problema del atleta antes de presentar la solución.

const PAINS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'sliders',
    title: '4 apps abiertas, cero coherencia',
    body: 'Garmin para los datos, Strava para el historial, Excel para el plan, WhatsApp para el coach. Ninguna sabe lo que hacen las demás.',
  },
  {
    icon: 'bell',
    title: 'Un plan que ignora tu vida real',
    body: 'Dormiste 5 horas y tu plan dice "rodaje al umbral". Tu app no lo sabe. Tu cuerpo sí.',
  },
  {
    icon: 'dashboard',
    title: 'Datos que se acumulan sin decirte nada',
    body: 'Tienes meses de métricas: TSS, CTL, ATL, HRV. Pero sigues sin saber si hoy debes entrenar duro o recuperar.',
  },
  {
    icon: 'pay',
    title: 'Un coach de élite cuesta lo que no tienes',
    body: 'El análisis personalizado que necesitas cuesta €150–300/mes. O lo haces tú mismo con herramientas complejas.',
  },
];

export function ProblemSection() {
  return (
    <SectionShell
      className="bg-[var(--color-surface-muted)]"
      data-component-id="CMP-R001.C001-LND-Problem"
    >
      <div className="flex w-full max-w-[1184px] flex-col items-center gap-12">
        <div className="flex max-w-[640px] flex-col items-center gap-4 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary-deep)]">
            El problema
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-[1.08] tracking-[-0.76px] text-[color:var(--color-text-strong)]">
            Entrenas mucho.
            <br />
            Planificas poco. Y mal.
          </h2>
          <p className="text-lg leading-[1.58] text-[var(--color-text-muted)]">
            No es culpa tuya — es el problema de toda la industria. Los datos están fragmentados,
            los planes son genéricos y la IA brilla por su ausencia.
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PAINS.map((pain, idx) => (
            <article
              key={pain.title}
              className="flex flex-col gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 motion-safe:tv-fade-up"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
                aria-hidden="true"
              >
                <Icon name={pain.icon} size={20} />
              </span>
              <h3 className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-[1.3] text-[color:var(--color-text-strong)]">
                {pain.title}
              </h3>
              <p className="text-[14px] leading-[1.6] text-[var(--color-text-muted)]">
                {pain.body}
              </p>
            </article>
          ))}
        </div>

        {/* Transición al siguiente punto */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--color-border)]" />
          <span className="flex items-center gap-2 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-4 py-2 text-sm font-semibold text-[color:var(--color-text-strong)]">
            <Icon name="bot" size={16} className="text-[color:var(--color-text-strong)]" />
            TrainingView resuelve esto
          </span>
          <div className="h-px flex-1 bg-[var(--color-border)]" />
        </div>
      </div>
    </SectionShell>
  );
}
