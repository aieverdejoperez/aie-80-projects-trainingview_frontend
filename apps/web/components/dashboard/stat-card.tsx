import { cn } from '@/lib/utils/cn';
import { Card, Heading, Text } from '@/shared/ui';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: ReactNode;
  delta?: string;
  deltaTone?: 'up' | 'down' | 'neutral';
}

export function StatCard({ label, value, delta, deltaTone = 'up' }: StatCardProps) {
  return (
    <Card
      padding="none"
      radius="xl"
      className="relative border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[22px] pb-5 pt-[22px]"
    >
      <span
        className="absolute left-[22px] right-[22px] top-0 h-px opacity-25"
        style={{
          background: 'linear-gradient(90deg, var(--color-primary), transparent 60%)',
        }}
        aria-hidden="true"
      />
      <Text tone="faint" className="mb-3 text-2xs font-semibold uppercase tracking-widest">
        {label}
      </Text>
      <Heading
        level={3}
        family="display"
        className="text-5xl font-normal leading-none tracking-tight text-[color:var(--color-text-strong)]"
      >
        {value}
      </Heading>
      {delta && (
        <Text
          family="mono"
          className={cn(
            'mt-2 text-xs',
            deltaTone === 'down' && 'text-[color:var(--color-danger)]',
            deltaTone === 'up' && 'text-[color:var(--color-success)]',
            deltaTone === 'neutral' && 'text-[color:var(--color-text-muted)]',
          )}
        >
          {delta}
        </Text>
      )}
    </Card>
  );
}
