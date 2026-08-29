'use client';

// CMP-R012.C001-EDITOR-Header — top bar del editor SIKU.
// Fila 1: Atleta · Temporada · Fecha · Hora + acciones (cloud sync · refresh · download · share · settings).
// Fila 2: SportProfileBar embebido (sport · specific · intensity · material) — un solo card.
// Tokens-only (no hex literales). A11y: cada selector con aria-label, acciones con title + sr-only.

import { useMyTeamQuery } from '@/features/planning/my-team/api/queries';
import { sessionErrorMessage } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useUpdateSessionMutation } from '@/features/planning/sessions/api/queries';
import { toSessionDraft, toUpdateSessionRequest } from '@/lib/data/session-editor-mappers';
import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportGlyphForCode } from '@/shared/sports-catalog';
import { SportGlyph } from '@/shared/ui';
import {
  Activity,
  Clock,
  Cloud,
  CloudOff,
  Gauge,
  Loader2,
  Settings as SettingsIcon,
  Share2,
  Timer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SportProfileBar } from './sport-profile-bar';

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

/** Hoy / Mañana / fecha larga — Figma escribe "Hoy · 07:00" en la fila de métricas. */
function whenLabelFor(iso: string): string {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (iso === today) return 'Hoy';
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;
  if (iso === tomorrow) return 'Mañana';
  return formatDate(iso);
}

/**
 * `SportId` (ActivityType) → glifo. Delega en la fuente única
 * (`shared/sports-catalog/sport-presentation.ts`) en vez de repetir aquí el mapa.
 */
function sportGlyphFor(sportId: string) {
  return sportGlyphForCode(sportId) ?? 'running';
}

/** Métrica de la fila bajo el título: icono gris + valor en onyx. */
function MetaItem({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-medium text-[color:var(--color-text-strong)]">
      <span className="shrink-0 text-[color:var(--color-label)]">{icon}</span>
      {children}
    </span>
  );
}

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

  // Métricas de la fila bajo el título (Figma: "Hoy · 07:00 · 39 min · Z1 – Z4 · 65 Carga").
  // Duración y Carga salen de `selectTotals`, el mismo cálculo que usa la cabecera de la
  // estructura, para que las dos zonas de la pantalla no puedan contradecirse.
  const totals = useMemo(() => selectTotals(draft), [draft]);
  const zoneRange = useMemo(() => {
    const zoneNumbers = draft.blocks
      .map((b) => Number(String(b.intensity ?? '').replace(/\D/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (zoneNumbers.length === 0) return null;
    const min = Math.min(...zoneNumbers);
    const max = Math.max(...zoneNumbers);
    return min === max ? `Z${min}` : `Z${min} – Z${max}`;
  }, [draft.blocks]);
  const totalMinutes = totals.durationMin;
  const estimatedLoad = totals.load;
  const whenLabel = whenLabelFor(draft.date);
  const sportColor = defaultSportColor(draft.sportId);
  const sportGlyphName = sportGlyphFor(draft.sportId);

  return (
    <header data-component-id="CMP-R012.C001-EDITOR-Header" className="flex flex-col gap-2 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Figma 18869:28288 — chip de deporte + título, y debajo la fila de métricas
          (fecha·hora · duración · rango de zonas · Carga). El placeholder naranja con la
          diana SVG que había aquí no existe en el diseño. */}
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-white"
              style={{ backgroundColor: sportColor }}
            >
              <SportGlyph name={sportGlyphName as never} size={18} className="text-white" />
            </span>
            <h1 className="truncate text-lg font-bold leading-none text-[color:var(--color-text-strong)]">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <MetaItem icon={<Clock className="h-3.5 w-3.5" aria-hidden />}>
              {whenLabel} &middot; {draft.time}
            </MetaItem>
            {totalMinutes > 0 && (
              <MetaItem icon={<Timer className="h-3.5 w-3.5" aria-hidden />}>
                {totalMinutes} min
              </MetaItem>
            )}
            {zoneRange && (
              <MetaItem icon={<Activity className="h-3.5 w-3.5" aria-hidden />}>
                {zoneRange}
              </MetaItem>
            )}
            {estimatedLoad > 0 && (
              <MetaItem icon={<Gauge className="h-3.5 w-3.5" aria-hidden />}>
                {estimatedLoad} Carga
              </MetaItem>
            )}
            <MetaItem
              icon={
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{
                    background: `linear-gradient(135deg, ${avatarColor}, color-mix(in oklch, ${avatarColor} 70%, var(--color-primary)))`,
                  }}
                  aria-hidden
                >
                  {initials}
                </span>
              }
            >
              {athleteName}
            </MetaItem>
            {syncError && (
              <span className="text-xs font-medium text-[color:var(--color-danger)]">
                {syncError}
              </span>
            )}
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
      </div>

      {/* Fila 2 — perfil deportivo (sport · specialidad · zonas · material). Existía como
          componente probado (`sport-profile-bar.tsx`) pero nunca se montaba en ninguna
          pantalla: sin esto no había NINGUNA vía de UI para poner `draft.sportId` en algo
          distinto de 'swimming' (el valor fijo de `emptyDraft()`), así que el catálogo de
          campos por deporte del editor de pasos nunca se podía activar de verdad. */}
      <SportProfileBar variant="embedded" />
    </header>
  );
}
