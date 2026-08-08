'use client';

// intensity-zones-panel.tsx — zonas de intensidad REALES, editables y persistidas.
//
// Vive en `components/` (capa de composición) y no dentro de `features/performance`
// porque cablea OTRA feature: los datos son de `features/user-profile`
// (GET/PUT /users/me/sports/{sportProfileId}/zones) y la regla B1 prohíbe el import
// cruzado entre features. Mismo patrón que components/monitoring/siku-monitoring-chat.
//
// Qué arregla: la tabla de zonas de la pestaña "Zonas y perfil" era editable pero
// escribía en un `useState` local. El usuario editaba, veía el número cambiar, se iba
// de la pantalla y el cambio no existía. Aquí cada fila se guarda contra el backend y
// el estado que se pinta después es el que devuelve el servidor.
//
// Decisiones que conviene no deshacer sin leer antes:
//  · El PUT devuelve el SET COMPLETO ya persistido (ver Z1 en zones.contract.ts). La
//    mutación siembra la caché con esa respuesta: lo que ves tras guardar viene de la
//    base de datos, no de un optimismo local.
//  · Los errores son ESTADO (por fila y de carga), nunca excepciones que tumben la
//    pantalla — CLAUDE.md §3: un 500 del backend no puede dejar la vista en blanco.
//  · NO hay campo de carga/coeficiente. La carga es siempre derivada y no se persiste
//    como entidad; una zona son nombre, color y rango, y nada más.
//  · El label humano de la métrica ('hr' → "Frecuencia cardiaca") se resuelve aquí:
//    el AppApi no expone hoy ningún catálogo de métricas para el producto
//    (sports-catalog solo publica /metrics/volume). Código desconocido → se muestra
//    el propio código, sin inventar traducción.

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  type UpdateIntensityZoneRequest,
  type UserIntensityZone,
  type UserSportProfile,
  ZONE_COLOR_HEX_PATTERN,
  pickDefaultSportProfile,
  useSportProfilesQuery,
  useSportZonesQuery,
  useUpdateSportZoneMutation,
} from '@/features/user-profile';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Check, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';

// ─── Helpers de dominio ──────────────────────────────────────────────────────

/** Etiquetas conocidas; lo demás se muestra con su código crudo (no se inventa). */
const METRIC_LABELS: Record<string, string> = {
  hr: 'Frecuencia cardiaca',
  heart_rate: 'Frecuencia cardiaca',
  power: 'Potencia',
  pace: 'Ritmo',
  pace_100m: 'Ritmo /100 m',
  speed: 'Velocidad',
  cadence: 'Cadencia',
  rpe: 'RPE',
};

function metricLabel(metricCode: string): string {
  return METRIC_LABELS[metricCode] ?? metricCode;
}

function sportProfileLabel(sport: UserSportProfile): string {
  return sport.sportCode.charAt(0).toUpperCase() + sport.sportCode.slice(1);
}

/**
 * `<input type="color">` exige #rrggbb en minúsculas. El backend devuelve el hex en
 * MAYÚSCULAS y las plantillas antiguas podrían traer forma corta: se normaliza para
 * que el selector nunca aparezca vacío por un casing o una abreviatura.
 */
function safeHex(raw: string): string {
  const value = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(value)) return value;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return '#888888';
}

function groupByMetric(zones: readonly UserIntensityZone[]): [string, UserIntensityZone[]][] {
  const groups = new Map<string, UserIntensityZone[]>();
  for (const zone of zones) {
    const bucket = groups.get(zone.metricCode);
    if (bucket) bucket.push(zone);
    else groups.set(zone.metricCode, [zone]);
  }
  return [...groups.entries()];
}

// ─── Borrador editable de una fila ───────────────────────────────────────────

interface ZoneDraft {
  zoneName: string;
  zoneColorHex: string;
  lowerValue: string;
  upperValue: string;
}

function toDraft(zone: UserIntensityZone): ZoneDraft {
  return {
    zoneName: zone.zoneName,
    zoneColorHex: safeHex(zone.zoneColorHex),
    lowerValue: zone.lowerValue === null ? '' : String(zone.lowerValue),
    upperValue: zone.upperValue === null ? '' : String(zone.upperValue),
  };
}

function isDirty(zone: UserIntensityZone, draft: ZoneDraft): boolean {
  const pristine = toDraft(zone);
  return (
    pristine.zoneName !== draft.zoneName ||
    pristine.zoneColorHex !== draft.zoneColorHex ||
    pristine.lowerValue !== draft.lowerValue ||
    pristine.upperValue !== draft.upperValue
  );
}

/** '' → null (límite abierto). Coma decimal admitida. `undefined` = no es un número. */
function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

type DraftValidation =
  | { ok: true; body: UpdateIntensityZoneRequest }
  | { ok: false; reason: 'name' | 'number' };

/**
 * Valida FORMA, no reglas de dominio: el backend no impone lower <= upper ni
 * continuidad entre zonas, así que aquí tampoco se inventan (ver Z3 del contrato).
 */
function validateDraft(draft: ZoneDraft): DraftValidation {
  const zoneName = draft.zoneName.trim();
  if (zoneName.length === 0) return { ok: false, reason: 'name' };

  const lowerValue = parseBoundary(draft.lowerValue);
  const upperValue = parseBoundary(draft.upperValue);
  if (lowerValue === undefined || upperValue === undefined) return { ok: false, reason: 'number' };

  const zoneColorHex = safeHex(draft.zoneColorHex);
  if (!ZONE_COLOR_HEX_PATTERN.test(zoneColorHex)) return { ok: false, reason: 'name' };

  return { ok: true, body: { zoneName, zoneColorHex, lowerValue, upperValue } };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : fallback;
}

// ─── Panel ───────────────────────────────────────────────────────────────────

export function IntensityZonesPanel() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);

  const sportsQuery = useSportProfilesQuery();
  const sports = useMemo(() => sportsQuery.data ?? [], [sportsQuery.data]);

  const [pickedProfileId, setPickedProfileId] = useState<string | null>(null);
  const activeProfile =
    sports.find((sport) => sport.sportProfileId === pickedProfileId) ??
    pickDefaultSportProfile(sports);
  const sportProfileId = activeProfile?.sportProfileId ?? null;

  const zonesQuery = useSportZonesQuery(sportProfileId);
  const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);

  // Borradores por zona: solo existen mientras la fila está tocada. Al guardar se
  // eliminan y la fila vuelve a leer del servidor — sin copias divergentes.
  const [drafts, setDrafts] = useState<Record<string, ZoneDraft>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [savedZoneId, setSavedZoneId] = useState<string | null>(null);

  const clearRowError = (zoneId: string) =>
    setRowErrors((prev) => {
      if (!(zoneId in prev)) return prev;
      const { [zoneId]: _removed, ...rest } = prev;
      return rest;
    });

  const mutation = useUpdateSportZoneMutation({
    onSuccess: (_zones, vars) => {
      setDrafts((prev) => {
        const { [vars.zoneId]: _saved, ...rest } = prev;
        return rest;
      });
      clearRowError(vars.zoneId);
      setSavedZoneId(vars.zoneId);
    },
    onError: (error, vars) => {
      setSavedZoneId(null);
      setRowErrors((prev) => ({
        ...prev,
        [vars.zoneId]: errorMessage(error, dict.zones_load_error_title),
      }));
    },
  });

  const pendingZoneId = mutation.isPending ? (mutation.variables?.zoneId ?? null) : null;

  const editDraft = (zone: UserIntensityZone, patch: Partial<ZoneDraft>) => {
    setSavedZoneId(null);
    clearRowError(zone.zoneId);
    setDrafts((prev) => ({
      ...prev,
      [zone.zoneId]: { ...(prev[zone.zoneId] ?? toDraft(zone)), ...patch },
    }));
  };

  const discardDraft = (zoneId: string) => {
    clearRowError(zoneId);
    setDrafts((prev) => {
      const { [zoneId]: _discarded, ...rest } = prev;
      return rest;
    });
  };

  const saveZone = (zone: UserIntensityZone) => {
    const draft = drafts[zone.zoneId];
    if (!draft || !sportProfileId) return;

    const validation = validateDraft(draft);
    if (!validation.ok) {
      setRowErrors((prev) => ({
        ...prev,
        [zone.zoneId]:
          validation.reason === 'name' ? dict.zones_name_required : dict.zones_number_invalid,
      }));
      return;
    }

    setRowErrors((prev) => {
      const { [zone.zoneId]: _cleared, ...rest } = prev;
      return rest;
    });
    mutation.mutate({
      sportProfileId,
      zoneId: zone.zoneId,
      body: validation.body,
    });
  };

  // ── Estados de carga / vacío / error (estado, nunca excepción) ─────────────

  if (sportsQuery.isPending || (Boolean(sportProfileId) && zonesQuery.isPending)) {
    return <PanelNotice>{dict.zones_loading}</PanelNotice>;
  }

  if (sportsQuery.isError) {
    return (
      <LoadFailure
        title={dict.zones_load_error_title}
        message={errorMessage(sportsQuery.error, dict.zones_load_error_title)}
        retryLabel={dict.zones_retry}
        onRetry={() => void sportsQuery.refetch()}
      />
    );
  }

  if (sports.length === 0) {
    return <PanelNotice>{dict.zones_no_sports}</PanelNotice>;
  }

  return (
    <div className="flex flex-col gap-4" data-component-id="CMP-R016-IntensityZonesPanel">
      {sports.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
            {dict.zones_sport_profile_label}
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {sports.map((sport) => {
              const isActive = sport.sportProfileId === sportProfileId;
              return (
                <li key={sport.sportProfileId}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setPickedProfileId(sport.sportProfileId);
                      setDrafts({});
                      setRowErrors({});
                      setSavedZoneId(null);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      isActive
                        ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                  >
                    {sportProfileLabel(sport)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {zonesQuery.isError ? (
        <LoadFailure
          title={dict.zones_load_error_title}
          message={errorMessage(zonesQuery.error, dict.zones_load_error_title)}
          retryLabel={dict.zones_retry}
          onRetry={() => void zonesQuery.refetch()}
        />
      ) : zones.length === 0 ? (
        <PanelNotice>{dict.zones_empty}</PanelNotice>
      ) : (
        groupByMetric(zones).map(([metricCode, metricZones]) => (
          <section key={metricCode} className="flex flex-col gap-2">
            <h3 className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {metricLabel(metricCode)}
            </h3>
            <ul className="flex flex-col gap-1.5">
              {metricZones.map((zone) => {
                const draft = drafts[zone.zoneId];
                const value = draft ?? toDraft(zone);
                const dirty = Boolean(draft) && isDirty(zone, value);
                return (
                  <ZoneRow
                    key={zone.zoneId}
                    zone={zone}
                    value={value}
                    dirty={dirty}
                    saving={pendingZoneId === zone.zoneId}
                    justSaved={savedZoneId === zone.zoneId}
                    error={rowErrors[zone.zoneId]}
                    dict={dict}
                    onChange={(patch) => editDraft(zone, patch)}
                    onSave={() => saveZone(zone)}
                    onDiscard={() => discardDraft(zone.zoneId)}
                  />
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

// ─── Sub-componentes ─────────────────────────────────────────────────────────

function PanelNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-[color:var(--color-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
      {children}
    </p>
  );
}

function LoadFailure({
  title,
  message,
  retryLabel,
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <Alert tone="danger" title={title}>
      <span className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      </span>
    </Alert>
  );
}

type ZoneRowDict = (typeof PERFORMANCE_DICTIONARIES)['es'];

function ZoneRow({
  zone,
  value,
  dirty,
  saving,
  justSaved,
  error,
  dict,
  onChange,
  onSave,
  onDiscard,
}: {
  zone: UserIntensityZone;
  value: ZoneDraft;
  dirty: boolean;
  saving: boolean;
  justSaved: boolean;
  error?: string;
  dict: ZoneRowDict;
  onChange: (patch: Partial<ZoneDraft>) => void;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const rowId = `zone-${zone.zoneId}`;
  const inputClass =
    'h-8 w-full min-w-0 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-xs text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]';

  return (
    <li
      className={cn(
        'flex flex-col gap-2 rounded-md border bg-[color:var(--color-surface)] p-2',
        error ? 'border-[color:var(--color-danger)]' : 'border-[color:var(--color-border-soft)]',
      )}
    >
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[auto_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <span className="flex items-center gap-2">
          <input
            type="color"
            value={value.zoneColorHex}
            aria-label={`${dict.zones_color_label} · ${zone.zoneName}`}
            onChange={(event) => onChange({ zoneColorHex: event.target.value })}
            className="h-7 w-7 shrink-0 cursor-pointer rounded-sm border border-[color:var(--color-border)] bg-transparent p-0.5"
          />
          <span className="font-mono text-2xs font-bold tabular-nums text-[color:var(--color-text-muted)]">
            Z{zone.zoneNumber}
          </span>
        </span>

        <input
          id={`${rowId}-name`}
          type="text"
          value={value.zoneName}
          maxLength={80}
          aria-label={`${dict.zones_name_label} · Z${zone.zoneNumber}`}
          onChange={(event) => onChange({ zoneName: event.target.value })}
          className={inputClass}
        />

        <input
          id={`${rowId}-lower`}
          type="text"
          inputMode="decimal"
          value={value.lowerValue}
          placeholder="—"
          title={dict.zones_open_boundary_hint}
          aria-label={`${dict.zones_lower_label} · Z${zone.zoneNumber}`}
          onChange={(event) => onChange({ lowerValue: event.target.value })}
          className={cn(inputClass, 'text-center font-mono tabular-nums')}
        />

        <input
          id={`${rowId}-upper`}
          type="text"
          inputMode="decimal"
          value={value.upperValue}
          placeholder="—"
          title={dict.zones_open_boundary_hint}
          aria-label={`${dict.zones_upper_label} · Z${zone.zoneNumber}`}
          onChange={(event) => onChange({ upperValue: event.target.value })}
          className={cn(inputClass, 'text-center font-mono tabular-nums')}
        />

        <span className="flex items-center justify-end gap-1.5">
          {dirty && !saving && (
            <Button type="button" size="sm" variant="ghost" onClick={onDiscard}>
              {dict.zones_discard}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={!dirty || saving}
            onClick={onSave}
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? dict.zones_saving : dict.zones_save}
          </Button>
        </span>
      </div>

      <span
        aria-live="polite"
        className={cn(
          'flex items-center gap-1.5 text-2xs',
          error
            ? 'text-[color:var(--color-danger)]'
            : justSaved
              ? 'text-[color:var(--color-success)]'
              : 'text-[color:var(--color-text-faint)]',
        )}
      >
        {error ? (
          error
        ) : justSaved ? (
          <>
            <Check className="h-3 w-3" aria-hidden />
            {dict.zones_saved}
          </>
        ) : dirty ? (
          dict.zones_unsaved
        ) : zone.source === 'user' ? (
          dict.zones_source_user
        ) : (
          dict.zones_source_template
        )}
      </span>
    </li>
  );
}
