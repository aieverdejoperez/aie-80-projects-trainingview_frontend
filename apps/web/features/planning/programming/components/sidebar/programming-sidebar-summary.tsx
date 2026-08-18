import { cn } from '@/lib/utils/cn';
import { Card, Icon, Text } from '@/shared/ui';

interface StatItem {
  icon: string;
  label: string;
  value: string;
}

interface ProgrammingSidebarSummaryProps {
  weekStats: StatItem[];
  editableStats: Record<string, string>;
  editingStatLabel: string | null;
  onStatChange: (label: string, newVal: string) => void;
  onSetEditingStatLabel: (label: string | null) => void;
}

export function ProgrammingSidebarSummary({
  weekStats,
  editableStats,
  editingStatLabel,
  onStatChange,
  onSetEditingStatLabel,
}: ProgrammingSidebarSummaryProps) {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 px-5 pt-5">
      <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
          Resumen semana
        </Text>
        <div className="grid grid-cols-2 gap-3">
          {weekStats.map((stat) => {
            const currentVal = editableStats[stat.label] ?? stat.value;
            const isEditing = editingStatLabel === stat.label;
            return (
              <div
                key={stat.label}
                onClick={() => onSetEditingStatLabel(stat.label)}
                className="bg-[color:var(--color-surface-muted)] hover:bg-[color:var(--color-surface-muted)]/80 rounded-lg p-3 flex flex-col gap-1 items-start cursor-pointer transition relative group"
              >
                <div className="flex items-center justify-between w-full text-[color:var(--color-text-faint)]">
                  <div className="flex items-center gap-1.5">
                    <Icon name={stat.icon as React.ComponentProps<typeof Icon>['name']} size={14} />
                    <span className="text-3xs uppercase tracking-widest font-bold">
                      {stat.label}
                    </span>
                  </div>
                  <Icon
                    name="pencil"
                    size={10}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />
                </div>
                {isEditing ? (
                  <input
                    type="text"
                    value={currentVal}
                    onChange={(e) => onStatChange(stat.label, e.target.value)}
                    onBlur={() => onSetEditingStatLabel(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSetEditingStatLabel(null);
                    }}
                    className="w-full bg-[color:var(--color-surface)] text-xs font-bold text-[color:var(--color-text-strong)] px-1.5 py-0.5 rounded border border-[color:var(--color-primary)] outline-none"
                  />
                ) : (
                  <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">
                    {currentVal}
                  </Text>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
          Distribución por zonas
        </Text>
        <div className="flex flex-col gap-3">
          {[
            { label: 'Z1', percent: 0, colorVar: '--color-zone-1' },
            { label: 'Z2', percent: 0, colorVar: '--color-zone-2' },
            { label: 'Z3', percent: 0, colorVar: '--color-zone-3' },
            { label: 'Z4', percent: 0, colorVar: '--color-zone-4' },
            { label: 'Z5', percent: 0, colorVar: '--color-zone-5' },
          ].map((z) => (
            <div key={z.label} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold w-4">{z.label}</span>
                <span className="text-xs text-[color:var(--color-text-faint)]">{z.percent}%</span>
              </div>
              <div className="w-full bg-[color:var(--color-surface-muted)] h-1.5 rounded-full overflow-hidden flex">
                <div
                  className="h-full"
                  style={{
                    width: `${z.percent}%`,
                    backgroundColor: `var(${z.colorVar})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card
        padding="lg"
        radius="lg"
        className="border-[color:var(--color-card-border)] flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <Text className="text-base font-bold text-[color:var(--color-text-strong)]">
            Carga semanal
          </Text>
          <Text tone="muted" className="text-xs">
            6 sem
          </Text>
        </div>
        <div className="h-32 flex items-end justify-between px-2 gap-2 mt-2">
          {[516, 517, 518, 519, 520, 521].map((weekNum, idx) => {
            const isCurrent = idx === 5;
            const heights = ['h-16', 'h-14', 'h-14', 'h-14', 'h-[90%]', 'h-14'];
            const values = [600, 516, 510, 517, 680, 518];
            return (
              <div key={weekNum} className="flex flex-col items-center gap-1 w-full flex-1">
                <span className="text-3xs text-[color:var(--color-text-muted)]">{values[idx]}</span>
                <div
                  className={cn(
                    'w-full rounded-t-sm transition-colors',
                    heights[idx],
                    isCurrent ? 'bg-[color:var(--color-primary)]' : 'bg-slate-200',
                  )}
                />
                <span className="text-3xs text-[color:var(--color-text-muted)]">{weekNum}</span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
