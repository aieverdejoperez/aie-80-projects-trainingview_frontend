'use client';

// figma-frame: /season/[seasonSlug]/my-team
// my-team-view.tsx — visual PURO de planning/my-team (mi equipo). Recibe
// MyTeamViewProps; NO importa api/ runtime (B8): sólo el tipo TeamMember del
// contrato. v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { TeamMember } from '../api/contracts/my-team.contract';
import type { MyTeamViewProps } from './my-team-view-props';

export function MyTeamView({ members, teamName, loading, error, onInvite }: MyTeamViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_team;
  const roleLabel: Record<TeamMember['role'], string> = {
    athlete: t.role_athlete,
    assistant_coach: t.role_assistant_coach,
    staff: t.role_staff,
  };
  const statusMap: Record<TeamMember['status'], { label: string; tone: 'success' | 'primary' }> = {
    active: { label: t.status_active, tone: 'success' },
    invited: { label: t.status_invited, tone: 'primary' },
  };
  return (
    <div data-page-id="PAGE-R015-MyTeam" data-figma-frame="R015" className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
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
              R015
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {teamName ?? t.title_default}
          </Text>
          <Text as="p" size="sm" tone="muted">
            {t.subtitle}
          </Text>
        </div>
        <Button eventId="planning.team.invite" size="sm" onClick={onInvite}>
          {t.invite}
        </Button>
      </header>

      {loading ? (
        <TeamSkeleton />
      ) : error ? (
        <EmptyHint>{t.error}</EmptyHint>
      ) : members.length === 0 ? (
        <EmptyHint>{t.empty}</EmptyHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {members.map((member) => {
            const status = statusMap[member.status];
            return (
              <li key={member.id}>
                <Card padding="none">
                  <CardBody className="flex-row items-center gap-4 px-4 py-3">
                    <Avatar name={member.name} avatarUrl={member.avatarUrl ?? undefined} />
                    <div className="min-w-0 flex-1">
                      <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                        {member.name}
                      </Text>
                      <Text as="p" size="xs" tone="muted" className="mt-0.5">
                        {roleLabel[member.role]}
                      </Text>
                    </div>
                    <Pill tone={status.tone} variant="outline">
                      {status.label}
                    </Pill>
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
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <Text as="span" size="xs" weight="semibold" tone="primary">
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

function TeamSkeleton() {
  return (
    <ul className="flex flex-col gap-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[64px] animate-pulse rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
