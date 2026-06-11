'use client';

// figma-frame: /planning/my-team
// my-team-view.tsx — visual PURO de planning/my-team (mi equipo). Recibe
// MyTeamViewProps; NO importa api/ runtime (B8): sólo el tipo TeamMember del
// contrato. v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { TeamMember } from '../api/contracts/my-team.contract';
import type { MyTeamViewProps } from './my-team-view-props';

const ROLE_LABEL: Record<TeamMember['role'], string> = {
  athlete: 'Atleta',
  assistant_coach: 'Coach asistente',
  staff: 'Staff',
};

const STATUS: Record<TeamMember['status'], { label: string; tone: 'success' | 'primary' }> = {
  active: { label: 'Activo', tone: 'success' },
  invited: { label: 'Invitado', tone: 'primary' },
};

export function MyTeamView({ members, teamName, loading, error, onInvite }: MyTeamViewProps) {
  return (
    <div data-page-id="PAGE-R015-MyTeam" data-figma-frame="R015" className="flex flex-col gap-6">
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
              Planning
            </Text>
            <Pill tone="primary" variant="solid">
              R015
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {teamName ?? 'Mi Equipo'}
          </Text>
          <Text as="p" size="sm" tone="muted">
            Roster del equipo: atletas, coaches asistentes y staff.
          </Text>
        </div>
        <Button eventId="planning.team.invite" size="sm" onClick={onInvite}>
          Invitar
        </Button>
      </header>

      {loading ? (
        <TeamSkeleton />
      ) : error ? (
        <EmptyHint>No se pudo cargar el equipo. Reintenta en unos segundos.</EmptyHint>
      ) : members.length === 0 ? (
        <EmptyHint>El equipo aún no tiene miembros. Invita al primero.</EmptyHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {members.map((member) => {
            const status = STATUS[member.status];
            return (
              <li key={member.id}>
                <Card padding="none">
                  <CardBody className="flex-row items-center gap-4 px-4 py-3">
                    <Avatar name={member.name} avatarUrl={member.avatarUrl} />
                    <div className="min-w-0 flex-1">
                      <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                        {member.name}
                      </Text>
                      <Text as="p" size="xs" tone="muted" className="mt-0.5">
                        {ROLE_LABEL[member.role]}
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
