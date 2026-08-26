import { Icon } from '@/shared/ui';

interface BadgeIconProps {
  iconName: string;
  level?: 1 | 2 | 3 | 4 | 5;
  size?: 'sm' | 'md' | 'lg';
}

const CYCLE_COLORS = {
  1: 'ring-[color:var(--color-cycle-1)] text-[color:var(--color-cycle-1)]', // blue
  2: 'ring-[color:var(--color-cycle-2)] text-[color:var(--color-cycle-2)]', // green
  3: 'ring-[color:var(--color-cycle-3)] text-[color:var(--color-cycle-3)]', // amber
  4: 'ring-[color:var(--color-cycle-4)] text-[color:var(--color-cycle-4)]', // red
  5: 'ring-[color:var(--color-cycle-5)] text-[color:var(--color-cycle-5)]', // purple
} as const;

const SIZES = {
  sm: 'w-10 h-10',
  md: 'w-16 h-16 ring-4',
  lg: 'w-24 h-24 ring-8',
};

const ICON_SIZES = {
  sm: 16,
  md: 24,
  lg: 40,
};

export function BadgeIcon({ iconName, level = 1, size = 'md' }: BadgeIconProps) {
  const colorClasses = CYCLE_COLORS[level] || CYCLE_COLORS[1];
  const sizeClasses = SIZES[size];

  return (
    <div
      className={`relative flex items-center justify-center rounded-[color:var(--radius-badge)] bg-[color:var(--color-surface-muted)] ring-2 ring-offset-2 ring-offset-[color:var(--color-surface)] ${colorClasses} ${sizeClasses} transition-transform duration-[color:var(--motion-duration-fast)] ease-[color:var(--motion-ease)] hover:scale-105`}
    >
      <Icon name={iconName} size={ICON_SIZES[size]} />
    </div>
  );
}
