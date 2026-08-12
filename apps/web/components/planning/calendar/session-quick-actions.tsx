'use client';

// R011 Calendar — menú de acciones rápidas en SessionCard (Radix DropdownMenu).
// Visible al hover sobre la card. Acciones: completar, marcar perdida, duplicar, eliminar.
//
// TODO(R12/TV-863) cablear "Marcar completada" a useRecordActivityResultMutation
// (features/planning/activities). Bloqueado, con motivo: este menú opera sobre
// useCalendarStore, cuyas sesiones son fixtures locales (lib/data/calendar-mocks)
// con ids `sess_*` que NO son el activityId (uuid) del backend — CalendarSession ni
// siquiera tiene ese campo. Disparar hoy la mutación enviaría ids ficticios y el
// parse del contrato (activityId uuid) fallaría. El cableado limpio exige que el
// calendario renderice desde useCalendarViewQuery (uuids reales), refactor en curso
// en PR #69 / worktree tv-fe-calendario que no se duplica aquí. Al aterrizar:
// sustituir update(id, { status: 'completed' }) por la mutación (con estado
// optimista + rollback: la latencia se vuelve visible al dejar el store local).

import { useCalendarStore } from '@/lib/data/calendar-store';
import type { CalendarSession } from '@/lib/data/calendar-types';
import { addDays, isoDate, parseISODate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { CheckCircle2, Copy, MoreHorizontal, Trash2, XCircle } from 'lucide-react';

interface Props {
  session: CalendarSession;
}

export function SessionQuickActions({ session }: Props) {
  const update = useCalendarStore((s) => s.updateSession);
  const remove = useCalendarStore((s) => s.removeSession);
  const add = useCalendarStore((s) => s.addSession);

  const duplicate = () => {
    const next = parseISODate(session.date);
    add({
      ...session,
      id: `sess_${Date.now().toString(36)}`,
      date: isoDate(addDays(next, 1)),
      status: 'planned',
      source: 'manual',
    });
  };

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Acciones de sesión"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded text-[color:var(--color-text-faint)] opacity-0 transition outline-none',
            'group-hover/card:opacity-100 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
            'focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
            'data-[state=open]:opacity-100 data-[state=open]:bg-[color:var(--color-surface-muted)]',
          )}
        >
          <MoreHorizontal size={12} strokeWidth={2.25} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          onCloseAutoFocus={(e) => e.preventDefault()}
          className="tv-anim-popover z-50 min-w-[180px] overflow-hidden rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
        >
          <Item
            onSelect={() => update(session.id, { status: 'completed' })}
            disabled={session.status === 'completed'}
          >
            <CheckCircle2 size={13} strokeWidth={2} className="text-[color:var(--color-success)]" />
            Marcar completada
          </Item>
          {/* Duda 4 de R12: `missed` es DERIVADO en backend (planificada, en el
              pasado y sin resultado — así lo calcula ya la adherencia) y NO se
              persiste: no existe ni existirá endpoint que respalde esta acción.
              Queda degradada a marca visual de cliente sobre el store local; si el
              producto quiere distinguir "no la hice y lo declaro" (skipped), esa
              distinción pertenece a la sesión prescriptiva (R11), no al resultado. */}
          <Item
            onSelect={() => update(session.id, { status: 'missed' })}
            disabled={session.status === 'missed'}
          >
            <XCircle size={13} strokeWidth={2} className="text-[color:var(--color-danger)]" />
            Marcar perdida
          </Item>
          <DropdownMenu.Separator className="my-1 h-px bg-[color:var(--color-border-soft)]" />
          <Item onSelect={duplicate}>
            <Copy size={13} strokeWidth={2} className="text-[color:var(--color-text-muted)]" />
            Duplicar al día siguiente
          </Item>
          <DropdownMenu.Separator className="my-1 h-px bg-[color:var(--color-border-soft)]" />
          <Item destructive onSelect={() => remove(session.id)}>
            <Trash2 size={13} strokeWidth={2} />
            Eliminar
          </Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Item({
  children,
  onSelect,
  disabled,
  destructive,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <DropdownMenu.Item
      disabled={disabled}
      onSelect={(e) => {
        e.preventDefault();
        onSelect();
      }}
      className={cn(
        'flex cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs outline-none transition',
        destructive
          ? 'text-[color:var(--color-danger)] focus:bg-[color-mix(in_oklch,var(--color-danger)_8%,transparent)]'
          : 'text-[color:var(--color-text)] focus:bg-[color:var(--color-surface-muted)]',
        'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
      )}
    >
      {children}
    </DropdownMenu.Item>
  );
}
