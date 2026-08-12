import type { ComplianceStatus } from '../api/contracts/coach.contract';

interface TrafficLightBadgeProps {
  status: ComplianceStatus;
  percentage: number;
}

const CONFIG: Record<ComplianceStatus, { bg: string; dot: string; label: string }> = {
  green: {
    bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    dot: 'bg-emerald-400',
    label: 'Excelente',
  },
  yellow: {
    bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    dot: 'bg-amber-400',
    label: 'Atención',
  },
  red: {
    bg: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
    dot: 'bg-rose-400',
    label: 'Riesgo',
  },
};

export function TrafficLightBadge({ status, percentage }: TrafficLightBadgeProps) {
  const config = CONFIG[status] ?? CONFIG.green;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      <span>{percentage}%</span>
      <span className="opacity-75">({config.label})</span>
    </span>
  );
}
