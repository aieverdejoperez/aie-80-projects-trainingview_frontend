'use client';

// CMP-R012.C001-EDITOR-Header — top bar del editor SIKU.
// Fila 1: Atleta · Temporada · Fecha · Hora + acciones (cloud sync · refresh · download · share · settings).
// Fila 2: SportProfileBar embebido (sport · specific · intensity · material) — un solo card.
// Tokens-only (no hex literales). A11y: cada selector con aria-label, acciones con title + sr-only.

import { useMyTeamQuery } from '@/features/planning/my-team/api/queries';
import { sessionErrorMessage } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useUpdateSessionMutation } from '@/features/planning/sessions/api/queries';
import { toSessionDraft, toUpdateSessionRequest } from '@/lib/data/session-editor-mappers';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import { Cloud, CloudOff, Loader2, Settings as SettingsIcon, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';

// Formatea ISO YYYY-MM-DD → "02 May 2026"
function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

// PillComponents eliminados a favor del diseño estricto de Figma.

// Color de avatar determinista a partir del id (el contrato my-team no trae color).
function athleteAvatarColor(seed: string): string {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `oklch(0.72 0.14 ${hash})`;
}

interface ActionIconProps {
  label: string;
  onClick?: () => void;
  highlight?: boolean;
  spinning?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

function ActionIcon({ label, onClick, highlight, spinning, disabled, children }: ActionIconProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        disabled && 'cursor-not-allowed opacity-50',
        'group/act relative flex h-7 w-7 items-center justify-center rounded-full outline-none',
        'text-[color:var(--color-text-muted)] transition-[transform,background-color,color,box-shadow] duration-150',
        'hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
        'focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)]',
        'active:scale-[0.94]',
        highlight &&
          'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)] shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--color-primary)_30%,transparent)] hover:bg-[color:var(--color-primary-soft)]',
      )}
    >
      <span className={cn('inline-flex', spinning && 'animate-spin')}>{children}</span>
    </button>
  );
}

export function SessionEditorHeader() {
  const draft = useSessionEditorStore((s) => s.draft);
  const setAthlete = useSessionEditorStore((s) => s.setAthlete);
  const setSeason = useSessionEditorStore((s) => s.setSeason);
  const setDate = useSessionEditorStore((s) => s.setDate);
  const setTime = useSessionEditorStore((s) => s.setTime);
  const hydrate = useSessionEditorStore((s) => s.hydrate);
  const reset = useSessionEditorStore((s) => s.reset);
  const [syncError, setSyncError] = useState<string | null>(null);

  // PATCH training-sessions/{id} vía el contrato real (features/planning/sessions/api/
  // contracts/sessions.contract.ts). La respuesta es el recurso ENTERO, no un delta:
  // se vuelca en el store para que el editor muestre exactamente lo persistido
  // (estado incluido). Los fallos de negocio traen su propio errorCode — un 409
  // (transición inválida, sesión completada) no es un fallo de red y se dice tal cual.
  const updateSession = useUpdateSessionMutation({
    onSuccess: (session) => {
      setSyncError(null);
      hydrate(toSessionDraft(session));
    },
    onError: (error) => {
      setSyncError(sessionErrorMessage(error));
    },
  });
  const syncing = updateSession.isPending;
  /** Sin sesión persistida no hay nada que PATCHear: el alta la hace la página. */
  const canSync = Boolean(draft.id);

  // Atleta desde GET planning/my-team (contrato real; MSW mientras el módulo no esté
  // en NEXT_PUBLIC_REAL_APP_MODULES). Fallback al primer atleta del roster.
  const myTeam = useMyTeamQuery();
  const athlete = useMemo(() => {
    const roster = (myTeam.data?.members ?? []).filter((m) => m.role === 'athlete');
    return roster.find((m) => m.id === draft.athleteId) ?? roster[0] ?? null;
  }, [myTeam.data, draft.athleteId]);
  const athleteName = athlete?.name ?? 'Atleta';
  const avatarColor = athleteAvatarColor(athlete?.id ?? athleteName);

  function onSync() {
    if (!canSync) return;
    setSyncError(null);
    updateSession.mutate({ id: draft.id, body: toUpdateSessionRequest(draft) });
  }

  const initials = athleteName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const title = draft.title || 'Palma de Mallorca Cycling';

  return (
    <header
      data-component-id="CMP-R012.C001-EDITOR-Header"
      className="flex items-center justify-between gap-4 py-3"
    >
      <div className="flex items-center gap-3">
        {/* CMP-ICON-Sports Placeholder */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2v20" />
            <path d="M2 12h20" />
          </svg>
        </div>

        {/* Text Col */}
        <div className="flex flex-col gap-0.5">
          <h1 className="text-lg font-bold leading-none text-[color:var(--color-text-strong)]">
            {title}
          </h1>
          <div className="flex items-center gap-1.5 text-xs text-[color:var(--color-text-muted)] font-medium">
            <div
              className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{
                background: `linear-gradient(135deg, ${avatarColor}, color-mix(in oklch, ${avatarColor} 70%, var(--color-primary)))`,
              }}
              aria-hidden
            >
              {initials}
            </div>
            <span>{athleteName}</span>
            <span>&middot;</span>
            <span>
              {formatDate(draft.date)} &middot; {draft.time}
            </span>
            {syncError && (
              <>
                <span>&middot;</span>
                <span className="text-[color:var(--color-danger)]">{syncError}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-2">
        <ActionIcon
          label={
            !canSync ? 'Sin sesión guardada' : draft.dirty ? 'Guardar cambios' : 'Sincronizado'
          }
          onClick={onSync}
          highlight={canSync && (draft.dirty || Boolean(syncError))}
          spinning={syncing}
          disabled={!canSync}
        >
          {syncing ? (
            <Loader2 className="h-4 w-4" aria-hidden />
          ) : syncError || draft.dirty ? (
            <CloudOff className="h-4 w-4" aria-hidden />
          ) : (
            <Cloud className="h-4 w-4" aria-hidden />
          )}
        </ActionIcon>
        <ActionIcon label="Compartir con coach">
          <Share2 className="h-4 w-4" aria-hidden />
        </ActionIcon>
        <ActionIcon label="Opciones">
          <SettingsIcon className="h-4 w-4" aria-hidden />
        </ActionIcon>
      </div>
    </header>
  );
}
