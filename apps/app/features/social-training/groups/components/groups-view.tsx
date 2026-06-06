'use client';

// figma-frame: R023
// groups-view.tsx — visual PURO de social-training/groups. Recibe GroupsViewProps; NO
// importa runtime de api/ (B8). v0 estructura-antes-de-mockup: Laurent refina contra
// el contrato. Tipos del contrato permitidos vía `import type` (B8).

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { GroupSport } from '../api/contracts/groups.contract';
import type { GroupsViewProps } from './groups-view-props';

const SPORT_LABEL: Record<GroupSport, string> = {
  running: 'Running',
  trail: 'Trail',
  cycling: 'Ciclismo',
  swimming: 'Natación',
  triathlon: 'Triatlón',
};

export function GroupsView({
  groups,
  loading,
  error,
  pendingId,
  onJoin,
  onLeave,
}: GroupsViewProps) {
  return (
    <div data-page-id="PAGE-R023-Groups" data-figma-frame="R023" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Social Training
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R023
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Grupos
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Comunidades por deporte, ciudad o equipo. Únete y entrena acompañado.
        </p>
      </header>

      {loading ? (
        <GroupsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los grupos. Reintenta en unos segundos.
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no hay grupos disponibles para descubrir.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {groups.map((group) => (
            <li key={group.id}>
              <Card>
                <CardBody className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                    <Icon name="group" size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
                        {group.name}
                      </span>
                      {group.isMember ? (
                        <Pill tone="success" variant="outline">
                          Miembro
                        </Pill>
                      ) : null}
                    </div>
                    <div className="mt-0.5 truncate text-[12.5px] text-[color:var(--color-text-muted)]">
                      {SPORT_LABEL[group.sport]} · {group.memberCount}{' '}
                      {group.memberCount === 1 ? 'miembro' : 'miembros'}
                    </div>
                  </div>
                  {group.isMember ? (
                    <Button
                      eventId="social.groups.leave"
                      eventProps={{ sport: group.sport }}
                      variant="ghost"
                      size="sm"
                      loading={pendingId === group.id}
                      onClick={() => onLeave(group)}
                    >
                      Salir
                    </Button>
                  ) : (
                    <Button
                      eventId="social.groups.join"
                      eventProps={{ sport: group.sport }}
                      size="sm"
                      loading={pendingId === group.id}
                      onClick={() => onJoin(group)}
                    >
                      Unirse
                    </Button>
                  )}
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GroupsSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
