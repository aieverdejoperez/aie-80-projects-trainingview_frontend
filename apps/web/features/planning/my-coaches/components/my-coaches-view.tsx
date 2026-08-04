'use client';

// figma-frame: /season/[seasonSlug]/my-coaches
// my-coaches-view.tsx — visual PURO de planning/my-coaches (mis coaches). Recibe
// MyCoachesViewProps; NO importa api/ runtime (B8): sólo el tipo Coach del
// contrato. v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { Coach } from '../api/contracts/my-coaches.contract';
import type { MyCoachesViewProps } from './my-coaches-view-props';

export function MyCoachesView({ coaches, loading, error, onInvite }: MyCoachesViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const relationship: Record<
    Coach['relationship'],
    { label: string; tone: 'success' | 'primary' | 'neutral' }
  > = {
    active: { label: t.rel_active, tone: 'success' },
    invited: { label: t.rel_invited, tone: 'primary' },
    past: { label: t.rel_past, tone: 'neutral' },
  };
  return (
    <div data-page-id="PAGE-R014-MyCoaches" data-figma-frame="R014" className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Text
              as="span"
              family="mono"
              size="xs"
              weight="semibold"
              tone="faint"
              className="uppercase tracking-widest"
            >
              {t.eyebrow}
            </Text>
            <Pill tone="primary" variant="solid">
              R014
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {t.title}
          </Text>
          <Text as="p" size="sm" tone="muted">
            {t.subtitle}
          </Text>
        </div>
        <Button eventId="planning.coaches.invite" size="sm" onClick={onInvite}>
          {t.invite}
        </Button>
      </header>

      {loading ? (
        <CoachesSkeleton />
      ) : error ? (
        <EmptyHint>{t.error}</EmptyHint>
      ) : coaches.length === 0 ? (
        <EmptyHint>{t.empty}</EmptyHint>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {coaches.map((coach) => {
            const rel = relationship[coach.relationship];
            return (
              <li key={coach.id}>
                <Card className="h-full">
                  <CardBody className="flex-row items-center gap-4">
                    <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                          {coach.name}
                        </Text>
                        <Pill tone={rel.tone} variant="outline">
                          {rel.label}
                        </Pill>
                      </div>
                      <Text as="p" size="xs" tone="muted" truncate className="mt-0.5">
                        {coach.sports.length > 0 ? coach.sports.join(' · ') : t.no_disciplines}
                      </Text>
                    </div>
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <Text as="span" size="sm" weight="semibold" tone="primary">
          {initials}
        </Text>
      )}
    </span>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {children}
      </Text>
    </div>
  );
}

function CoachesSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[88px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
