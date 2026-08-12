'use client';

// intensity-zones-panel.tsx — «Configuración de zonas de intensidad» (Figma 19742:38).
//
// Vive en `components/` (capa de composición) y no dentro de `features/performance`
// porque cablea OTRA feature: los datos son de `features/user-profile`
// (GET/PUT/POST/DELETE /users/me/sports/{sportProfileId}/zones…) y la regla B1
// prohíbe el import cruzado entre features. Mismo patrón que
// components/monitoring/siku-monitoring-chat.
//
// ── QUÉ ES ────────────────────────────────────────────────────────────────────
// Un MODAL a pantalla completa, no una tarjeta incrustada: el diseño lo dibuja como
// overlay de 1120 px con su propia cabecera, su regla, su tabla, su pie y su ✕. Su
// disparador vive en la pestaña «Zonas y perfil» de performance-view.
//
// La tabla está PIVOTADA: una fila por SUBZONA y una columna por MÉTRICA (factor de
// carga, pulso, potencia, velocidad). Un entrenador compara Z3 en pulso y en potencia
// de un vistazo, que es como se leen las zonas en la vida real. Las filas se agrupan
// bajo una BANDA por zona con su pastilla de color y su recuento de subzonas.
//
// ── LAS LETRAS SE PONEN SOLAS ─────────────────────────────────────────────────
// A/B/C no son un dato: son una función de la posición (`subzoneLabel` en el
// contrato). Una zona con una sola subzona se muestra «Z1»; al añadir la segunda,
// las dos pasan a «Z1A» y «Z1B» sin que nadie renombre nada, y al borrar una vuelven
// a ser «Z1». El backend guarda `subzoneIndex`, jamás la letra (Z6 del contrato).
//
// ── FRONTEND-FIRST ────────────────────────────────────────────────────────────
// Alta/baja de zona, subzonas, la métrica «factor de carga» y el guardado en lote
// NO existen todavía en el backend. Aquí NO se recortan: se construyen contra el
// contrato declarado en `zones.contract.ts` y servido por los handlers MSW, que son
// su especificación ejecutable. El encargo para backend está en
// `apps/web/docs/specs/ZONES_BACKEND_ALIGNMENT.md`.
//
// Decisiones que conviene no deshacer sin leer antes:
//  · TODOS los verbos devuelven el SET COMPLETO ya persistido (Z1 del contrato). Las
//    mutaciones siembran la caché con esa respuesta: lo que ves tras guardar —o tras
//    añadir o borrar— viene de la base de datos, no de un optimismo local.
//  · EDITAR es diferido (borrador local + «Guardar zonas» en lote); la ESTRUCTURA
//    —añadir zona, añadir subzona, borrar fila— viaja al instante. Diferir la
//    estructura obligaría a inventar ids de filas que aún no existen y a resolver
//    conflictos contra la renumeración del servidor: mucho riesgo para cero ganancia.
//  · Los borradores sobreviven a un cambio de estructura porque van indexados por
//    `zoneId`, que es estable; solo se podan los de las filas que dejan de existir.
//  · Solapes y rangos invertidos son AVISO, no bloqueo — lo dice el pie del diseño.
//    El backend tampoco impone la invariante (Z3 del contrato) y bloquear aquí lo
//    que allí se acepta deja al entrenador sin poder guardar un estado legítimo.
//  · Los errores son ESTADO, nunca excepciones que tumben la pantalla — CLAUDE.md §3.

// BOTÓN Y AVISO DEL SISTEMA, NO LOS LEGACY.
//
// Este panel es lo que se ve al entrar en Rendimiento → «Zonas y perfil», y montaba el
// `Button` de `components/ui/button`, que NO declara `eventId`. Sus dos acciones caras
// —guardar todas las zonas y descartar los cambios— llevaban un `data-event-id` escrito a
// mano, que es un atributo HTML y no dispara nada: se creía medido lo que no se medía.
// El `Button` de `@/shared/ui` exige el id y emite el evento al pulsar.
// Y de paso el legacy tenía radio `rounded-lg` frente a la cápsula del sistema y una
// variante `outline` que en el resto de la app no existe: dos botones distintos en la
// misma pantalla.
import { Icon } from '@/components/ui/icon';
import {
  type SaveZonesBatchRequest,
  type UserIntensityZone,
  type UserSportProfile,
  pickDefaultSportProfile,
  subzoneLabel,
  useCreateSubzoneMutation,
  useCreateZoneGroupMutation,
  useDeleteSubzoneMutation,
  useDeleteZoneGroupMutation,
  useSaveZonesBatchMutation,
  useSportProfilesQuery,
  useSportZonesQuery,
} from '@/features/user-profile';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Alert, Button } from '@/shared/ui';
import { useMemo, useState } from 'react';

type ZonesDict = (typeof PERFORMANCE_DICTIONARIES)['es'];

// ─── Métricas ────────────────────────────────────────────────────────────────

/**
 * Orden de columnas del diseño: factor de carga → pulso → potencia → velocidad. El
 * backend ordena por `metricCode` ALFABÉTICAMENTE, que deja 'hr' detrás de 'cadence'
 * y delante de 'pace': legible para una máquina, absurdo para un entrenador.
 */
const METRIC_ORDER = [
  'load_factor',
  'hr',
  'heart_rate',
  'power',
  'speed',
  'pace',
  'pace_100m',
  'cadence',
  'rpe',
];

/** Claves de diccionario por métrica. Sin entrada = se muestra el código crudo. */
const METRIC_DICT_KEYS: Record<string, keyof ZonesDict> = {
  load_factor: 'zones_metric_load_factor',
  hr: 'zones_metric_hr',
  heart_rate: 'zones_metric_hr',
  power: 'zones_metric_power',
  speed: 'zones_metric_speed',
  pace: 'zones_metric_pace',
  pace_100m: 'zones_metric_pace_100m',
  cadence: 'zones_metric_cadence',
  rpe: 'zones_metric_rpe',
};

/**
 * Unidad de cada métrica, tal y como la pinta la cabecera de columna del diseño
 * (uds, ppm, W, km/h). Sin entrada = sin unidad: preferimos una columna sin sufijo a
 * una unidad inventada que el entrenador lea como verdad. No van por i18n: 'ppm' y
 * 'W' son símbolos, no copy.
 */
const METRIC_UNITS: Record<string, string> = {
  load_factor: 'uds',
  hr: 'ppm',
  heart_rate: 'ppm',
  power: 'W',
  speed: 'km/h',
  pace: 'min/km',
  pace_100m: 'min/100 m',
  cadence: 'rpm',
};

function metricLabel(metricCode: string, dict: ZonesDict): string {
  const key = METRIC_DICT_KEYS[metricCode];
  return key ? dict[key] : metricCode;
}

function metricUnit(metricCode: string): string | null {
  return METRIC_UNITS[metricCode] ?? null;
}

function sportProfileLabel(sport: UserSportProfile): string {
  return sport.sportCode.charAt(0).toUpperCase() + sport.sportCode.slice(1);
}

/**
 * Paleta de zona del producto (tokens `--color-zone-1..5`, ya alineados con el Figma:
 * Z1 verde, Z2 ámbar, Z3 naranja, Z4 rojo, Z5 morado). Fuera de ese rango — Z0 y
 * cualquier zona que el backend numere por encima de 5 — pastilla neutra: es mejor un
 * gris honesto que reciclar un color que en el resto del producto significa otra
 * intensidad.
 */
function zonePillStyle(zoneNumber: number): React.CSSProperties {
  const hasToken = zoneNumber >= 1 && zoneNumber <= 5;
  return {
    backgroundColor: hasToken ? `var(--color-zone-${zoneNumber})` : 'var(--color-border)',
    // LAS CINCO ZONAS LLEVAN LA MISMA TINTA: `--color-on-zone`, el negro invariante.
    //
    // Había una excepción para Z4/Z5 —«son fondos oscuros, ahí va la tinta clara»— y era
    // mala por dos motivos independientes:
    //
    //  1. Usaba `--color-surface`, que NO es «claro»: es la superficie del TEMA, y en los
    //     cuatro temas oscuros se vuelve oscura. La excepción se comía a sí misma.
    //  2. Ni siquiera hacía falta. Z4 es oklch(64%) y Z5 oklch(54%): sobre Z4 el negro da
    //     ~7,6:1 y el blanco ~2,8:1; sobre Z5, ~5,4:1 contra ~3,9:1. El negro gana en las
    //     dos, así que la excepción se leía PEOR que la regla.
    //
    // El guard `scripts/audit-ink-on-color.mjs` no llega hasta aquí porque el fondo se
    // aplica por `style` inline y una expresión regular no puede seguirlo. Por eso la
    // regla vive escrita en este comentario.
    color: 'var(--color-on-zone)',
  };
}

// ─── Pivote: grupos de zona → filas de subzona → celdas por métrica ──────────

/** Una fila de la tabla: la subzona `subzoneIndex` de la zona `zoneNumber`. */
export interface SubzoneRowModel {
  zoneNumber: number;
  subzoneIndex: number;
  /** «Z1», «Z1A»… — derivado, nunca persistido (Z6 del contrato). */
  label: string;
  cells: Record<string, UserIntensityZone | undefined>;
}

/** Un grupo: la banda de la zona + sus filas hijas. */
export interface ZoneGroupModel {
  zoneNumber: number;
  rows: SubzoneRowModel[];
}

export interface PivotedZones {
  metrics: string[];
  groups: ZoneGroupModel[];
  subzoneCount: number;
}

/**
 * Pivota la lista plana del backend a la estructura del diseño. Es exportada porque
 * es la única lógica de esta pantalla que merece test unitario propio: si alguien
 * vuelve a agrupar por métrica, el pivote es lo que se rompe.
 */
export function pivotZones(zones: readonly UserIntensityZone[]): PivotedZones {
  const metrics = [...new Set(zones.map((zone) => zone.metricCode))].sort((a, b) => {
    const ia = METRIC_ORDER.indexOf(a);
    const ib = METRIC_ORDER.indexOf(b);
    // Códigos desconocidos van al final, alfabéticos entre ellos.
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const byZone = new Map<number, Map<number, SubzoneRowModel>>();
  for (const zone of zones) {
    let subzones = byZone.get(zone.zoneNumber);
    if (!subzones) {
      subzones = new Map();
      byZone.set(zone.zoneNumber, subzones);
    }
    let row = subzones.get(zone.subzoneIndex);
    if (!row) {
      row = {
        zoneNumber: zone.zoneNumber,
        subzoneIndex: zone.subzoneIndex,
        label: '',
        cells: {},
      };
      subzones.set(zone.subzoneIndex, row);
    }
    row.cells[zone.metricCode] = zone;
  }

  const groups: ZoneGroupModel[] = [...byZone.entries()]
    .sort(([a], [b]) => a - b)
    .map(([zoneNumber, subzones]) => {
      const rows = [...subzones.values()].sort((a, b) => a.subzoneIndex - b.subzoneIndex);
      // La letra depende del TOTAL de hermanas, así que solo se puede resolver aquí.
      for (const row of rows) row.label = subzoneLabel(zoneNumber, row.subzoneIndex, rows.length);
      return { zoneNumber, rows };
    });

  return {
    metrics,
    groups,
    subzoneCount: groups.reduce((total, group) => total + group.rows.length, 0),
  };
}

// ─── Borrador de rango ───────────────────────────────────────────────────────

interface RangeDraft {
  lowerValue: string;
  upperValue: string;
}

function toDraft(zone: UserIntensityZone): RangeDraft {
  return {
    lowerValue: zone.lowerValue === null ? '' : String(zone.lowerValue),
    upperValue: zone.upperValue === null ? '' : String(zone.upperValue),
  };
}

function sameRange(zone: UserIntensityZone, draft: RangeDraft): boolean {
  const pristine = toDraft(zone);
  return pristine.lowerValue === draft.lowerValue && pristine.upperValue === draft.upperValue;
}

/** '' → null (límite abierto). Coma decimal admitida. `undefined` = no es un número. */
function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : fallback;
}

/** Rango legible para la celda en reposo: «120 – 145», «≥ 169», «< 113», «—». */
export function formatRange(zone: UserIntensityZone | undefined, draft?: RangeDraft): string {
  if (!zone) return '';
  const lower = draft ? draft.lowerValue.trim() : (zone.lowerValue?.toString() ?? '');
  const upper = draft ? draft.upperValue.trim() : (zone.upperValue?.toString() ?? '');
  if (lower === '' && upper === '') return '—';
  if (lower === '') return `< ${upper}`;
  if (upper === '') return `≥ ${lower}`;
  return `${lower} – ${upper}`;
}

/**
 * ¿Hay rangos invertidos o solapes dentro de una misma métrica? Es un AVISO, no un
 * bloqueo (ver cabecera): se calcula sobre lo que el usuario está a punto de guardar
 * —lo persistido más sus borradores—, no sobre lo que hay en la base de datos.
 */
export function hasRangeWarnings(
  zones: readonly UserIntensityZone[],
  drafts: Record<string, RangeDraft>,
): boolean {
  const effective = zones.map((zone) => {
    const draft = drafts[zone.zoneId];
    return {
      metricCode: zone.metricCode,
      zoneNumber: zone.zoneNumber,
      subzoneIndex: zone.subzoneIndex,
      lower: draft ? parseBoundary(draft.lowerValue) : zone.lowerValue,
      upper: draft ? parseBoundary(draft.upperValue) : zone.upperValue,
    };
  });

  for (const row of effective) {
    if (typeof row.lower === 'number' && typeof row.upper === 'number' && row.lower > row.upper) {
      return true;
    }
  }

  const byMetric = new Map<string, typeof effective>();
  for (const row of effective) {
    const bucket = byMetric.get(row.metricCode) ?? [];
    bucket.push(row);
    byMetric.set(row.metricCode, bucket);
  }
  for (const bucket of byMetric.values()) {
    const ordered = [...bucket].sort(
      (a, b) => a.zoneNumber - b.zoneNumber || a.subzoneIndex - b.subzoneIndex,
    );
    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1]!;
      const current = ordered[index]!;
      // Se compara el techo de la anterior con el suelo de la siguiente. Tocarse
      // (145 → 145) es lo normal en zonas; PISARSE (150 → 145) es lo que se avisa.
      if (
        typeof previous.upper === 'number' &&
        typeof current.lower === 'number' &&
        current.lower < previous.upper
      ) {
        return true;
      }
    }
  }
  return false;
}

// ─── Panel ───────────────────────────────────────────────────────────────────

/**
 * Las zonas de intensidad, DESPLEGADAS en la pestaña. No es un modal y no hay botón que
 * lo abra.
 *
 * Antes había un botón —"Configurar zonas · Zonas, subzonas y valores de cada métrica"—
 * que abría un overlay de 1120 px. Estaba mal por tres motivos:
 *
 *  · Escondía detrás de un clic el contenido PRINCIPAL de la pestaña. La pestaña se llama
 *    "Zonas y perfil": si entras ahí es porque vienes a ver las zonas, y lo que te
 *    encontrabas era un enlace a las zonas.
 *  · Un modal es para lo que interrumpe —confirmar, decidir, no volver—. Esto es una
 *    tabla que se consulta y se ajusta a ratos, y encima tapaba el resto del perfil, que
 *    es justo lo que hay que mirar para decidir un umbral.
 *  · Duplicaba cabecera, pie y aspa de cierre para no decir nada nuevo: el título ya lo
 *    pone la pestaña.
 *
 * Sin `open`, sin `onOpenChange` y sin `Dialog`: se monta y está.
 */
export function IntensityZonesPanel() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);

  return (
    <section
      data-component-id="CMP-R016-IntensityZonesPanel"
      className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]"
    >
      <PanelBody dict={dict} />
    </section>
  );
}

function PanelBody({ dict }: { dict: ZonesDict }) {
  const sportsQuery = useSportProfilesQuery();
  const sports = useMemo(() => sportsQuery.data ?? [], [sportsQuery.data]);

  const [pickedProfileId, setPickedProfileId] = useState<string | null>(null);
  const activeProfile =
    sports.find((sport) => sport.sportProfileId === pickedProfileId) ??
    pickDefaultSportProfile(sports);
  const sportProfileId = activeProfile?.sportProfileId ?? null;

  const zonesQuery = useSportZonesQuery(sportProfileId);
  const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);
  const { metrics, groups, subzoneCount } = useMemo(() => pivotZones(zones), [zones]);

  // Borradores por zoneId: SOLO existen mientras el rango difiere de lo persistido.
  // Al guardar se eliminan y la celda vuelve a leer del servidor — sin copias
  // divergentes que hagan creer al usuario que guardó algo que no guardó.
  const [drafts, setDrafts] = useState<Record<string, RangeDraft>>({});
  // Celda con el editor inline abierto (zoneId) y su valor en curso. Se separa de
  // `drafts` para que ✕ cancele la edición SIN tirar un cambio ya aceptado con ✓.
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<RangeDraft>({ lowerValue: '', upperValue: '' });
  const [cellError, setCellError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const saveMutation = useSaveZonesBatchMutation();
  const addZoneMutation = useCreateZoneGroupMutation();
  const addSubzoneMutation = useCreateSubzoneMutation();
  const deleteZoneMutation = useDeleteZoneGroupMutation();
  const deleteSubzoneMutation = useDeleteSubzoneMutation();

  const structuralBusy =
    addZoneMutation.isPending ||
    addSubzoneMutation.isPending ||
    deleteZoneMutation.isPending ||
    deleteSubzoneMutation.isPending;
  const busy = structuralBusy || saveMutation.isPending;

  // Los borradores van por `zoneId`; tras una baja hay ids que ya no existen. Se
  // podan aquí en vez de vaciarlos todos: perder ediciones ajenas a la fila borrada
  // sería castigar al usuario por reorganizar la tabla.
  const liveDrafts = useMemo(() => {
    const alive: Record<string, RangeDraft> = {};
    for (const zone of zones) {
      const draft = drafts[zone.zoneId];
      if (draft && !sameRange(zone, draft)) alive[zone.zoneId] = draft;
    }
    return alive;
  }, [zones, drafts]);

  const dirtyCount = Object.keys(liveDrafts).length;
  const warn = useMemo(() => hasRangeWarnings(zones, liveDrafts), [zones, liveDrafts]);

  const resetEditingState = () => {
    setDrafts({});
    setEditingZoneId(null);
    setCellError(null);
    setSaved(false);
    setActionError(null);
  };

  const openCell = (zone: UserIntensityZone) => {
    setSaved(false);
    setCellError(null);
    setEditingZoneId(zone.zoneId);
    setEditValue(liveDrafts[zone.zoneId] ?? toDraft(zone));
  };

  /** ✓ — acepta el rango en el borrador local. Todavía NO viaja al backend. */
  const commitCell = (zone: UserIntensityZone) => {
    if (
      parseBoundary(editValue.lowerValue) === undefined ||
      parseBoundary(editValue.upperValue) === undefined
    ) {
      setCellError(dict.zones_number_invalid);
      return;
    }
    setCellError(null);
    setDrafts((prev) => {
      const next = { ...prev };
      // Volver al valor original NO deja un borrador colgando: si no cambia nada,
      // no hay nada que guardar y la barra de acciones no debe encenderse.
      if (sameRange(zone, editValue)) delete next[zone.zoneId];
      else next[zone.zoneId] = { ...editValue };
      return next;
    });
    setEditingZoneId(null);
  };

  /** Envuelve una mutación estructural para que su fallo sea ESTADO, no excepción. */
  const runStructural = async (action: () => Promise<unknown>) => {
    setActionError(null);
    setSaved(false);
    try {
      await action();
    } catch (error) {
      setActionError(errorMessage(error, dict.zones_structure_error));
    }
  };

  /** «Guardar zonas» — UN solo PUT en lote con las filas tocadas (ver contrato). */
  const saveAll = async () => {
    if (!sportProfileId || dirtyCount === 0 || busy) return;
    const rows: SaveZonesBatchRequest['rows'] = [];
    for (const zone of zones) {
      const draft = liveDrafts[zone.zoneId];
      if (!draft) continue;
      const lowerValue = parseBoundary(draft.lowerValue);
      const upperValue = parseBoundary(draft.upperValue);
      if (lowerValue === undefined || upperValue === undefined) {
        setActionError(dict.zones_number_invalid);
        return;
      }
      rows.push({
        zoneId: zone.zoneId,
        // Nombre y color viajan TAL CUAL vinieron del servidor: son obligatorios en
        // el request aunque el diseño ya no los edite (ver informe de capacidades).
        zoneName: zone.zoneName,
        zoneColorHex: zone.zoneColorHex.trim().toUpperCase(),
        lowerValue,
        upperValue,
      });
    }
    if (rows.length === 0) return;

    setActionError(null);
    try {
      await saveMutation.mutateAsync({ sportProfileId, body: { rows } });
      setDrafts({});
      setSaved(true);
    } catch (error) {
      setSaved(false);
      setActionError(errorMessage(error, dict.zones_save_error));
    }
  };

  // ── Estados de carga / vacío / error (estado, nunca excepción) ─────────────

  const loading = sportsQuery.isPending || (Boolean(sportProfileId) && zonesQuery.isPending);

  const summary = [
    `${groups.length} ${groups.length === 1 ? dict.zones_summary_zone : dict.zones_summary_zones}`,
    `${subzoneCount} ${subzoneCount === 1 ? dict.zones_summary_subzone : dict.zones_summary_subzones}`,
    `${metrics.length} ${metrics.length === 1 ? dict.zones_summary_metric : dict.zones_summary_metrics}`,
  ].join(' · ');

  // Rejilla del diseño: ZONA 150 px · una columna de 208 px por métrica · 52 px de
  // acciones. Anchos FIJOS a propósito (no `1fr`): con dos métricas, repartir el
  // ancho deja un «113 – 132» flotando en una caja de 400 px y la tabla deja de
  // leerse como tabla. El sobrante se absorbe con el ancho mínimo del contenedor.
  // La columna de la zona mide lo que mide "Z1A" y nada más. Con 150 px, la etiqueta se
  // quedaba pegada al borde izquierdo y a más de cien píxeles de la primera celda: había
  // que cruzar un vacío para saber a qué fila pertenecía el rango que estabas leyendo.
  // Estrecha y alineada a la derecha, la etiqueta toca su primera celda y la fila se lee
  // de una vez. Los 100 px que sobraban se los queda la tabla.
  //
  // CORRECCIÓN (11-08-2026): 48 px era demasiado poco para la CABECERA. La etiqueta de la
  // zona («Z1A») cabe de sobra, pero encima de esa columna va la palabra «ZONA» y justo
  // al lado el nombre de la primera métrica —«FACTOR DE CARGA»—, que es largo: con 48 px
  // las dos se tocaban y parecía que el título de la métrica estaba escrito sobre la
  // columna de la zona. Se ensancha a 76 px, que es lo que mide «ZONA» con su tracking
  // más el aire de separación, y la primera métrica arranca despegada.
  const gridTemplate = `76px repeat(${Math.max(metrics.length, 1)}, 208px) 44px`;

  return (
    <>
      {/* cabecera — título + deporte activo + ✕ (Figma 19742:39) */}
      <header className="flex flex-col gap-[3px] px-7 pb-3 pt-4">
        <h3 className="truncate text-[17px] font-black leading-[1.4] text-[color:var(--color-text-strong)]">
          {dict.zones_panel_title}
        </h3>
        <p className="truncate text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
          {activeProfile ? sportProfileLabel(activeProfile) : ''}
        </p>
      </header>

      {/* regla — la mecánica de las letras, tal cual la escribe el diseño */}
      <p className="bg-[color:var(--color-surface-muted)] px-7 py-2 text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
        {dict.zones_rule_hint}
      </p>

      {/* barra de herramientas — resumen + selector de deporte + «Añadir zona» */}
      <div className="flex flex-wrap items-center gap-3 px-7 pb-2.5 pt-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-bold leading-[1.4] text-[color:var(--color-text-strong)]">
            {dict.zones_table_title}
          </span>
          <span className="text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
            {summary}
            {dirtyCount > 0 ? ` · ${dirtyCount} ${dict.zones_summary_pending}` : ''}
          </span>
        </div>

        {sports.length > 1 && (
          <SportSwitch
            sports={sports}
            activeId={sportProfileId}
            dict={dict}
            onPick={(id) => {
              setPickedProfileId(id);
              resetEditingState();
            }}
          />
        )}

        <button
          type="button"
          data-event-id="performance.zones.zone.add"
          disabled={!sportProfileId || busy}
          onClick={() =>
            void runStructural(() =>
              addZoneMutation.mutateAsync({ sportProfileId: sportProfileId as string }),
            )
          }
          className="inline-flex shrink-0 items-center gap-[7px] rounded-full border border-[color:var(--color-text-strong)] py-2 pl-3.5 pr-4 text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-45"
        >
          <Icon name="plus" size={14} strokeWidth={2.6} />
          <span className="text-[12.5px] font-bold leading-[1.4]">{dict.zones_add_zone}</span>
        </button>
      </div>

      {/* tabla — scrollea DENTRO de su caja, en los dos ejes */}
      <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-1">
        {loading ? (
          <PanelNotice>{dict.zones_loading}</PanelNotice>
        ) : sportsQuery.isError ? (
          <LoadFailure
            title={dict.zones_load_error_title}
            message={errorMessage(sportsQuery.error, dict.zones_load_error_title)}
            retryLabel={dict.zones_retry}
            onRetry={() => void sportsQuery.refetch()}
          />
        ) : sports.length === 0 ? (
          <PanelNotice>{dict.zones_no_sports}</PanelNotice>
        ) : zonesQuery.isError ? (
          <LoadFailure
            title={dict.zones_load_error_title}
            message={errorMessage(zonesQuery.error, dict.zones_load_error_title)}
            retryLabel={dict.zones_retry}
            onRetry={() => void zonesQuery.refetch()}
          />
        ) : groups.length === 0 ? (
          <PanelNotice>{dict.zones_empty}</PanelNotice>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-max">
              <div
                className="grid items-center rounded-[10px] bg-[color:var(--color-surface-muted)] px-3 py-1.5"
                style={{ gridTemplateColumns: gridTemplate }}
              >
                <span className="justify-self-end pr-3.5 text-[10px] font-bold uppercase leading-[1.4] tracking-wide text-[color:var(--color-label)]">
                  {dict.zones_column_zone}
                </span>
                {metrics.map((metric) => {
                  const unit = metricUnit(metric);
                  return (
                    <span key={metric} className="flex items-center gap-1 pr-2.5">
                      <span className="truncate text-[10px] font-bold uppercase leading-[1.4] tracking-wide text-[color:var(--color-label)]">
                        {metricLabel(metric, dict)}
                      </span>
                      {unit && (
                        <span className="shrink-0 font-mono text-[10px] leading-[1.4] text-[color:var(--color-label)]">
                          {unit}
                        </span>
                      )}
                    </span>
                  );
                })}
                <span aria-hidden />
              </div>

              {groups.map((group) => (
                <ZoneGroup
                  key={group.zoneNumber}
                  group={group}
                  metrics={metrics}
                  gridTemplate={gridTemplate}
                  collapsed={collapsed.includes(group.zoneNumber)}
                  drafts={liveDrafts}
                  editingZoneId={editingZoneId}
                  editValue={editValue}
                  cellError={cellError}
                  busy={busy}
                  dict={dict}
                  onToggle={() =>
                    setCollapsed((prev) =>
                      prev.includes(group.zoneNumber)
                        ? prev.filter((zoneNumber) => zoneNumber !== group.zoneNumber)
                        : [...prev, group.zoneNumber],
                    )
                  }
                  onAddSubzone={() =>
                    void runStructural(() =>
                      addSubzoneMutation.mutateAsync({
                        sportProfileId: sportProfileId as string,
                        zoneNumber: group.zoneNumber,
                      }),
                    )
                  }
                  onDeleteRow={(row) =>
                    void runStructural(() =>
                      // Última subzona = la zona entera se va. Dejar una zona sin
                      // filas sería un estado que la tabla no sabe pintar.
                      group.rows.length === 1
                        ? deleteZoneMutation.mutateAsync({
                            sportProfileId: sportProfileId as string,
                            zoneNumber: group.zoneNumber,
                          })
                        : deleteSubzoneMutation.mutateAsync({
                            sportProfileId: sportProfileId as string,
                            zoneNumber: group.zoneNumber,
                            subzoneIndex: row.subzoneIndex,
                          }),
                    )
                  }
                  onOpenCell={openCell}
                  onEditValue={setEditValue}
                  onCommitCell={commitCell}
                  onCancelCell={() => {
                    setEditingZoneId(null);
                    setCellError(null);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* pie — el guardado es explícito, como dice el diseño */}
      <footer className="flex flex-wrap items-center gap-2.5 border-t border-[color:var(--color-border-soft)] px-7 pb-3 pt-3">
        <p
          aria-live="polite"
          className={cn(
            'min-w-0 flex-1 text-xs leading-[1.4]',
            actionError
              ? 'text-[color:var(--color-danger)]'
              : saved
                ? 'text-[color:var(--color-success)]'
                : warn
                  ? 'text-[color:var(--color-warn)]'
                  : 'text-[color:var(--color-label)]',
          )}
        >
          {actionError ??
            (saved
              ? dict.zones_saved
              : warn
                ? dict.zones_overlap_warning
                : dirtyCount > 0
                  ? dict.zones_unsaved
                  : dict.zones_footer_hint)}
        </p>
        {dirtyCount > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            eventId="performance.zones.discard"
            disabled={busy}
            onClick={resetEditingState}
          >
            {dict.zones_discard_all}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="primary"
          eventId="performance.zones.save"
          disabled={dirtyCount === 0 || busy}
          onClick={() => void saveAll()}
        >
          {saveMutation.isPending ? dict.zones_saving : dict.zones_save_all}
        </Button>
      </footer>
    </>
  );
}

// ─── Sub-componentes ─────────────────────────────────────────────────────────

/** Chapas de deporte. Solo aparece si el usuario tiene más de un perfil deportivo. */
function SportSwitch({
  sports,
  activeId,
  dict,
  onPick,
}: {
  sports: readonly UserSportProfile[];
  activeId: string | null;
  dict: ZonesDict;
  onPick: (sportProfileId: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--color-label)]">
        {dict.zones_sport_profile_label}
      </span>
      <ul className="flex flex-wrap gap-1.5">
        {sports.map((sport) => {
          const isActive = sport.sportProfileId === activeId;
          return (
            <li key={sport.sportProfileId}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onPick(sport.sportProfileId)}
                className={cn(
                  'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                  isActive
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                )}
              >
                {sportProfileLabel(sport)}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PanelNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[10px] border border-dashed border-[color:var(--color-card-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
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
        <Button
          type="button"
          size="sm"
          variant="secondary"
          eventId="performance.zones.retry"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      </span>
    </Alert>
  );
}

/** Banda de la zona + sus filas hijas, cerrada por una línea de 1 px. */
function ZoneGroup({
  group,
  metrics,
  gridTemplate,
  collapsed,
  drafts,
  editingZoneId,
  editValue,
  cellError,
  busy,
  dict,
  onToggle,
  onAddSubzone,
  onDeleteRow,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
}: {
  group: ZoneGroupModel;
  metrics: string[];
  gridTemplate: string;
  collapsed: boolean;
  drafts: Record<string, RangeDraft>;
  editingZoneId: string | null;
  editValue: RangeDraft;
  cellError: string | null;
  busy: boolean;
  dict: ZonesDict;
  onToggle: () => void;
  onAddSubzone: () => void;
  onDeleteRow: (row: SubzoneRowModel) => void;
  onOpenCell: (zone: UserIntensityZone) => void;
  onEditValue: (value: RangeDraft) => void;
  onCommitCell: (zone: UserIntensityZone) => void;
  onCancelCell: () => void;
}) {
  const count = group.rows.length;
  const countLabel = `${count} ${count === 1 ? dict.zones_summary_subzone : dict.zones_summary_subzones}`;

  return (
    <section data-zone-group={group.zoneNumber}>
      <div className="flex items-center gap-2.5 px-3 pb-1.5 pt-2">
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? dict.zones_expand_zone : dict.zones_collapse_zone}
          onClick={onToggle}
          className="inline-flex size-5 shrink-0 items-center justify-center text-[color:var(--color-label)] transition-colors hover:text-[color:var(--color-text-strong)]"
        >
          <Icon name={collapsed ? 'chevron-right' : 'chevron-down'} size={18} strokeWidth={2.2} />
        </button>
        <span
          style={zonePillStyle(group.zoneNumber)}
          className="inline-flex h-[26px] w-[34px] shrink-0 items-center justify-center rounded-lg text-[12.5px] font-black leading-[1.4]"
        >
          {`Z${group.zoneNumber}`}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
          {countLabel}
        </span>
        <button
          type="button"
          data-event-id="performance.zones.subzone.add"
          disabled={busy}
          onClick={onAddSubzone}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] py-1 pl-2.5 pr-3 text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-45"
        >
          <Icon name="plus" size={16} strokeWidth={2.2} />
          <span className="text-[11.5px] font-bold leading-[1.4]">{dict.zones_add_subzone}</span>
        </button>
      </div>

      {!collapsed &&
        group.rows.map((row) => (
          <SubzoneRow
            key={`${row.zoneNumber}-${row.subzoneIndex}`}
            row={row}
            metrics={metrics}
            gridTemplate={gridTemplate}
            lastOfZone={count === 1}
            drafts={drafts}
            editingZoneId={editingZoneId}
            editValue={editValue}
            cellError={cellError}
            busy={busy}
            dict={dict}
            onDelete={() => onDeleteRow(row)}
            onOpenCell={onOpenCell}
            onEditValue={onEditValue}
            onCommitCell={onCommitCell}
            onCancelCell={onCancelCell}
          />
        ))}

      <div className="h-px bg-[color:var(--color-border-soft)]" aria-hidden />
    </section>
  );
}

function SubzoneRow({
  row,
  metrics,
  gridTemplate,
  lastOfZone,
  drafts,
  editingZoneId,
  editValue,
  cellError,
  busy,
  dict,
  onDelete,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
}: {
  row: SubzoneRowModel;
  metrics: string[];
  gridTemplate: string;
  lastOfZone: boolean;
  drafts: Record<string, RangeDraft>;
  editingZoneId: string | null;
  editValue: RangeDraft;
  cellError: string | null;
  busy: boolean;
  dict: ZonesDict;
  onDelete: () => void;
  onOpenCell: (zone: UserIntensityZone) => void;
  onEditValue: (value: RangeDraft) => void;
  onCommitCell: (zone: UserIntensityZone) => void;
  onCancelCell: () => void;
}) {
  return (
    <div
      className="grid items-center px-3 py-[3px]"
      style={{ gridTemplateColumns: gridTemplate }}
      data-zone-number={row.zoneNumber}
      data-subzone-index={row.subzoneIndex}
      data-subzone-label={row.label}
    >
      <span className="justify-self-end truncate pr-3.5 text-[13px] font-bold leading-[1.4] text-[color:var(--color-text-strong)]">
        {row.label}
      </span>

      {metrics.map((metric) => {
        const zone = row.cells[metric];
        return (
          <div key={metric} className="self-start pr-2.5">
            {zone ? (
              <MetricCell
                zone={zone}
                unit={metricUnit(metric)}
                cellLabel={`${metricLabel(metric, dict)} · ${row.label}`}
                draft={drafts[zone.zoneId]}
                editing={editingZoneId === zone.zoneId}
                editValue={editValue}
                cellError={cellError}
                disabled={busy}
                dict={dict}
                onOpen={() => onOpenCell(zone)}
                onEditValue={onEditValue}
                onCommit={() => onCommitCell(zone)}
                onCancel={onCancelCell}
              />
            ) : (
              // El deporte no define esa zona para esa métrica: hueco explícito, no
              // una celda vacía que parezca un fallo de carga.
              <span className="flex h-[30px] items-center justify-center rounded-[9px] border border-dashed border-[color:var(--color-card-border)] font-mono text-[13px] text-[color:var(--color-label)]">
                —
              </span>
            )}
          </div>
        );
      })}

      <span className="flex h-7 items-center justify-end">
        <button
          type="button"
          data-event-id="performance.zones.row.delete"
          disabled={busy}
          onClick={onDelete}
          aria-label={`${dict.zones_delete_row} · ${row.label}`}
          title={lastOfZone ? dict.zones_delete_zone_confirm : undefined}
          className="inline-flex size-7 items-center justify-center rounded-lg border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)] disabled:opacity-45"
        >
          <Icon name="trash" size={16} strokeWidth={2} />
        </button>
      </span>
    </div>
  );
}

/**
 * Celda de métrica. Dos estados, tal cual el diseño:
 *  · reposo — pastilla gris con el rango en mono, clicable para editar;
 *  · edición — caja con borde fuerte, DESDE → HASTA, unidad abajo y ✓ / ✕.
 */
function MetricCell({
  zone,
  unit,
  cellLabel,
  draft,
  editing,
  editValue,
  cellError,
  disabled,
  dict,
  onOpen,
  onEditValue,
  onCommit,
  onCancel,
}: {
  zone: UserIntensityZone;
  unit: string | null;
  cellLabel: string;
  draft?: RangeDraft;
  editing: boolean;
  editValue: RangeDraft;
  cellError: string | null;
  disabled: boolean;
  dict: ZonesDict;
  onOpen: () => void;
  onEditValue: (value: RangeDraft) => void;
  onCommit: () => void;
  onCancel: () => void;
}) {
  const inputClass =
    'w-full min-w-0 rounded-[7px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] px-[9px] py-1 font-mono text-[13px] font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]';

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onOpen}
        aria-label={`${dict.zones_edit_cell} · ${cellLabel}`}
        title={dict.zones_open_boundary_hint}
        className={cn(
          'flex h-[30px] w-full items-center rounded-[9px] border pl-3 pr-2.5 text-left font-mono text-[13px] tabular-nums transition-colors',
          draft
            ? // Tocada pero sin guardar: el borde de marca lo dice sin gritar.
              'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
            : 'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-card-border)]',
        )}
      >
        {formatRange(zone, draft)}
      </button>
    );
  }

  return (
    // SIN MARCO. La celda en edición se envolvía en una caja de 1,5 px en onyx que no
    // pinta nadie más en el panel: dentro de una tabla de celdas iguales, ese borde grueso
    // leía como un estado de error y además metía 20 px de alto en una fila que ya estaba
    // alineada con sus hermanas, así que la fila entera daba un salto al abrirse. Lo que
    // dice "esto se está editando" son los propios campos, que ya tienen su borde.
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-1.5">
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
            {dict.zones_lower_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            autoFocus
            value={editValue.lowerValue}
            aria-label={`${dict.zones_lower_label} · ${cellLabel}`}
            onChange={(event) => onEditValue({ ...editValue, lowerValue: event.target.value })}
            className={inputClass}
          />
        </label>
        <span aria-hidden className="pb-1.5 text-xs text-[color:var(--color-label)]">
          →
        </span>
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
            {dict.zones_upper_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={editValue.upperValue}
            aria-label={`${dict.zones_upper_label} · ${cellLabel}`}
            onChange={(event) => onEditValue({ ...editValue, upperValue: event.target.value })}
            className={inputClass}
          />
        </label>

        {/* Confirmar y cancelar van EN LA MISMA LÍNEA que los campos. Debajo ocupaban una
            fila entera y sólo para eso: la celda en edición medía tres renglones donde sus
            hermanas miden uno, y la tabla daba un salto cada vez que abrías una. */}
        <span className="flex shrink-0 items-center gap-1 pb-[1px]">
          <button
            type="button"
            onClick={onCommit}
            aria-label={`${dict.zones_apply_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]"
          >
            <Icon name="check" size={15} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label={`${dict.zones_cancel_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)]"
          >
            <Icon name="x" size={15} strokeWidth={2.4} />
          </button>
        </span>
      </div>

      {/* La unidad NO se repite aquí: ya está en la cabecera de la columna ("FACTOR DE
          CARGA uds"), y reservarle un renglón fijo a un dato que ya se lee arriba es
          justo el hueco que sobraba. Este renglón sólo aparece cuando hay algo que
          decir, que es cuando el rango no cuadra. */}
      {cellError && (
        <span className="truncate font-mono text-[10.5px] leading-[1.4] text-[color:var(--color-danger)]">
          {cellError}
        </span>
      )}
    </div>
  );
}
