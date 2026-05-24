import { Icon, type IconName } from '@/components/ui/icon';

interface StubPageProps {
  frameId: string;
  title: string;
  subtitle?: string;
  icon?: IconName | string;
  phase: string;
  artifacts?: string[];
}

// Reusable stub for sidebar routes not yet implemented.
// Keeps the AppShell visible so users don't lose context.

export function StubPage({
  frameId,
  title,
  subtitle,
  icon = 'square',
  phase,
  artifacts,
}: StubPageProps) {
  return (
    <div data-page-id={`PAGE-${frameId}-stub`} data-figma-frame={frameId}>
      <div className="mb-8 flex items-center gap-3">
        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
          Sección en desarrollo
        </span>
        <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
          {frameId}
        </span>
        <span className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[color:var(--color-text-muted)]">
          {phase}
        </span>
      </div>

      <h1
        className="mb-3 font-[family-name:var(--font-display)] text-[52px] font-bold leading-[1.02] tracking-[-0.02em] text-[color:var(--color-text-strong)]"
        style={{ textTransform: 'var(--display-transform)' as 'none' }}
      >
        {title}
      </h1>
      {subtitle && (
        <p className="max-w-[640px] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
          {subtitle}
        </p>
      )}

      <div className="mt-10 flex items-center gap-4 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
          <Icon name={icon} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold text-[color:var(--color-text)]">
            Esta sección aún no está implementada
          </div>
          <div className="mt-0.5 text-[12.5px] text-[color:var(--color-text-muted)]">
            Frame inventariado en TrainingView pero pendiente del sprint{' '}
            <span className="font-mono">{phase}</span>.
          </div>
        </div>
      </div>

      {artifacts && artifacts.length > 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-5">
          <div className="mb-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Artefactos previstos
          </div>
          <ul className="flex flex-col gap-1.5 text-[13px] text-[color:var(--color-text)]">
            {artifacts.map((a) => (
              <li key={a} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-[color:var(--color-text-faint)]" />
                <code className="font-mono text-[12.5px]">{a}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
