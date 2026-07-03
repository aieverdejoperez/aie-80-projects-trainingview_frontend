import { Icon, type IconName, SectionShell } from '@/shared/ui';

// CMP-R001.C001-LND-LogoWall — trust signals: integraciones + métricas técnicas.
// Se coloca justo después de Stats para reforzar credibilidad técnica.

const INTEGRATIONS: { label: string; icon: IconName; detail: string }[] = [
  { label: 'Garmin Connect', icon: 'device', detail: 'Sync automático' },
  { label: 'Strava', icon: 'monitor', detail: 'Actividades + kudos' },
  { label: 'Apple Health', icon: 'heart', detail: 'Sueño + FC' },
  { label: 'Stripe', icon: 'pay', detail: 'Pagos seguros' },
  { label: 'Polar', icon: 'device', detail: 'HRV + potencia' },
  { label: 'Wahoo', icon: 'route', detail: 'Rodillos + GPS' },
];

const TECH_BADGES: { label: string }[] = [
  { label: 'SOC 2 Type II' },
  { label: 'GDPR compliant' },
  { label: 'ISO 27001' },
  { label: '99,9% uptime SLA' },
  { label: 'End-to-end encrypted' },
];

export function LogoWall() {
  return (
    <SectionShell
      className="border-t border-[var(--color-border)] bg-[var(--color-surface)]"
      data-component-id="CMP-R001.C001-LND-LogoWall"
    >
      <div className="flex w-full max-w-[1184px] flex-col gap-10">
        <p className="text-center text-sm font-medium text-[var(--color-text-faint)]">
          Integrado con las herramientas que ya usas
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {INTEGRATIONS.map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4 transition-shadow hover:shadow-[var(--shadow-sm)]"
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-text-strong)] text-[var(--color-surface)]"
                aria-hidden="true"
              >
                <Icon name={item.icon} size={20} />
              </span>
              <span className="text-center text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                {item.label}
              </span>
              <span className="text-center text-[11px] text-[var(--color-text-faint)]">
                {item.detail}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {TECH_BADGES.map((b) => (
            <span
              key={b.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-muted)]"
            >
              <Icon name="check" size={12} className="text-[color:var(--color-primary-deep)]" />
              {b.label}
            </span>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
