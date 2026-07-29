'use client';

import { Button, SportGlyph, type SportGlyphName, getZoneColorInfo } from '@/shared/ui';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Layers,
  Mic,
  Minus,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  type SaveLibrarySessionDto,
  SaveLibrarySessionSchema,
  SikuIntervalBlockSchema,
  useSaveLibrarySession,
  useUpdateSessionBlocks,
} from '../session-detail-ui-mock';
import type { SikuIntervalBlockDto } from '../session-detail-ui-types';

export interface MultiZoneItem {
  zone: string;
  zoneColor: string;
  label: string;
  reps: string;
  dist: string;
  time: string;
  pace: string;
  hr: string;
  rest: string;
  rpe: string;
  pct: string;
}

export interface IntervalBlock {
  id: string;
  badgeText?: string;
  badgeColor?: string;
  zonesList?: Array<{ code: string; color: string }>;
  title: string;
  subtitle: string;
  distance: string;
  duration: string;
  pace: string;
  details: string;
  isMultiZone?: boolean;
  expanded?: boolean;
  multiZones?: MultiZoneItem[];
  // Manual block 5-level nested form values
  tipo?: string;
  zonaObjetivo?: string;
  recuperacion?: string;
  numSeries?: string;
  repsPorSerie?: string;
  trabajoDist?: string;
  trabajoDesc?: string;
  estilo?: string;
  material?: string;
  nota?: string;
}

interface SessionDetailSikuTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
  onSaveToLibrary?: (block: SikuIntervalBlockDto) => void;
}

export function SessionDetailSikuTab({
  // Sin default: `= 'cycling'` hacía que una sesión sin deporte resuelto se etiquetase
  // como ciclismo, y ese valor se escribe en el `sport` de la sesión que se guarda en la
  // biblioteca. Un deporte disfrazado de otro se persiste y ya no hay forma de detectarlo.
  sportName,
  sportColor,
  onSaveToLibrary,
}: SessionDetailSikuTabProps) {
  const saveLibrarySessionMutation = useSaveLibrarySession();
  const updateBlocksMutation = useUpdateSessionBlocks();
  const [sikuInput, setSikuInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  // selectedBlockId can be null to select FULL SESSION
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const [blocks, setBlocks] = useState<IntervalBlock[]>([
    {
      id: 'block-1',
      badgeText: 'Z3',
      badgeColor: `${getZoneColorInfo('Z3').bgClass} ${getZoneColorInfo('Z3').textClass}`,
      zonesList: [
        {
          code: 'Z3',
          color: `${getZoneColorInfo('Z3').bgClass} ${getZoneColorInfo('Z3').textClass}`,
        },
      ],
      title: '',
      subtitle: 'Trabajo aeróbico medio',
      distance: '2000 m',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400m · desc 30 s · RPE 6',
      expanded: false,
      tipo: 'Principal',
      zonaObjetivo: 'Z3',
      recuperacion: '30 s',
      numSeries: '5',
      trabajoDist: '400 m',
      trabajoDesc: '30 s',
      estilo: 'Crol',
      material: 'Pull / Tabla',
    },
    {
      id: 'block-2',
      zonesList: [
        {
          code: 'Z2',
          color: `${getZoneColorInfo('Z2').bgClass} ${getZoneColorInfo('Z2').textClass}`,
        },
        {
          code: 'Z3',
          color: `${getZoneColorInfo('Z3').bgClass} ${getZoneColorInfo('Z3').textClass}`,
        },
        {
          code: 'Z4',
          color: `${getZoneColorInfo('Z4').bgClass} ${getZoneColorInfo('Z4').textClass}`,
        },
      ],
      title: '',
      subtitle: 'Z2 → Z3 → Z4 progresivo',
      distance: '1200 m',
      duration: '19:00',
      pace: '1:35/100m',
      details: '12×100m · FC 140-176 · desc 30-40 s · RPE 5-8',
      isMultiZone: true,
      expanded: false,
      tipo: 'Principal',
      zonaObjetivo: 'Z2→Z4',
      recuperacion: '35 s',
      numSeries: '3',
      trabajoDist: '100 m',
      trabajoDesc: '35 s',
      estilo: 'Crol',
      material: 'Palas',
      multiZones: [
        {
          zone: 'Z2',
          zoneColor: getZoneColorInfo('Z2').bgClass,
          label: 'Aeróbico',
          reps: '4×100m',
          dist: '400 m',
          time: '6:40',
          pace: "1'40/100m",
          hr: 'FC 140-150',
          rest: 'desc 30 s',
          rpe: 'RPE 5',
          pct: '30%',
        },
        {
          zone: 'Z3',
          zoneColor: getZoneColorInfo('Z3').bgClass,
          label: 'Umbral',
          reps: '4×100m',
          dist: '400 m',
          time: '6:20',
          pace: "1'35/100m",
          hr: 'FC 155-165',
          rest: 'desc 35 s',
          rpe: 'RPE 7',
          pct: '45%',
        },
        {
          zone: 'Z4',
          zoneColor: getZoneColorInfo('Z4').bgClass,
          label: 'VO2max',
          reps: '4×100m',
          dist: '400 m',
          time: '6:00',
          pace: "1'30/100m",
          hr: 'FC 168-176',
          rest: 'desc 40 s',
          rpe: 'RPE 8',
          pct: '25%',
        },
      ],
    },
    {
      id: 'block-3',
      badgeText: 'Z2',
      badgeColor: `${getZoneColorInfo('Z2').bgClass} ${getZoneColorInfo('Z2').textClass}`,
      zonesList: [
        {
          code: 'Z2',
          color: `${getZoneColorInfo('Z2').bgClass} ${getZoneColorInfo('Z2').textClass}`,
        },
      ],
      title: '',
      subtitle: 'Recuperación activa',
      distance: '2000 m',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400m · desc 30 s · RPE 6',
      expanded: false,
      tipo: 'Enfriamiento',
      zonaObjetivo: 'Z2',
      recuperacion: '20 s',
      numSeries: '1',
      trabajoDist: '2000 m',
      trabajoDesc: '—',
      estilo: 'Crol',
      material: 'Ninguno',
    },
  ]);

  const [editForm, setEditForm] = useState<IntervalBlock | null>(null);
  const [selectedZoneIndex, setSelectedZoneIndex] = useState<number | null>(null);
  const [editingSubZoneIdx, setEditingSubZoneIdx] = useState<number>(0);
  const [expandedMultiZoneKey, setExpandedMultiZoneKey] = useState<string | null>(null);

  const toggleExpandMultiZone = (key: string) => {
    setExpandedMultiZoneKey((prev) => (prev === key ? null : key));
  };

  const getZoneMeta = (code: string) => {
    switch (code) {
      case 'Z1':
        return {
          name: 'Recuperación activa',
          pct: '12%',
          duration: '19m 14s',
          range: '< 135 W · FC < 125 ppm',
        };
      case 'Z2':
        return {
          name: 'Fondo aeróbico',
          pct: '35%',
          duration: '24m 10s',
          range: '165-190 W · FC 135-150 ppm',
        };
      case 'Z3':
        return {
          name: 'Tempo / Umbral',
          pct: '45%',
          duration: '31m 00s',
          range: '215-240 W · FC 150-165 ppm',
        };
      case 'Z4':
        return {
          name: 'VO2máx / Umbral alto',
          pct: '20%',
          duration: '13m 45s',
          range: '250-280 W · FC 165-178 ppm',
        };
      case 'Z5':
        return {
          name: 'Capacidad anaeróbica',
          pct: '8%',
          duration: '5m 30s',
          range: '> 300 W · FC > 178 ppm',
        };
      default:
        return {
          name: 'Zona aeróbica',
          pct: '30%',
          duration: '20m 00s',
          range: '180-220 W · FC 140-160 ppm',
        };
    }
  };

  const handleFullSessionView = () => {
    setSelectedBlockId(null);
    setEditingId(null);
    setEditForm(null);
    setBlocks((prev) => prev.map((b) => ({ ...b, expanded: false })));
  };

  const toggleExpandBlock = (id: string) => {
    setSelectedBlockId((prev) => {
      const isCurrentlySelected = prev === id;
      const nextId = isCurrentlySelected ? null : id;
      setBlocks((blocksPrev) =>
        blocksPrev.map((b) => ({
          ...b,
          expanded: b.id === id ? !isCurrentlySelected : false,
        })),
      );
      return nextId;
    });
  };

  const handleStartEdit = (e: React.MouseEvent, block: IntervalBlock) => {
    e.stopPropagation();
    setEditingId(block.id);
    setEditForm(JSON.parse(JSON.stringify(block)));
  };

  const updateZoneInEditForm = (targetZone: string) => {
    if (!editForm) return;

    let badgeColor = 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]';
    if (targetZone === 'Z1')
      badgeColor = 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]';
    else if (targetZone === 'Z2')
      badgeColor = 'bg-[color:var(--color-zone-2)] text-[color:var(--color-text-strong)]';
    else if (targetZone === 'Z3')
      badgeColor = 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]';
    else if (targetZone === 'Z4') badgeColor = 'bg-[color:var(--color-zone-4)] text-white';
    else if (targetZone === 'Z5') badgeColor = 'bg-[color:var(--color-zone-5)] text-white';

    setEditForm({
      ...editForm,
      zonaObjetivo: targetZone,
      badgeText: targetZone,
      badgeColor,
      zonesList: [{ code: targetZone, color: badgeColor }],
      title:
        editForm.title.startsWith('Nuevo Bloque') || editForm.title.startsWith('Bloque')
          ? `Bloque ${targetZone}`
          : editForm.title,
    });
  };

  const computeBlockDetails = (b: IntervalBlock): string => {
    if (b.isMultiZone && b.multiZones && b.multiZones.length > 0) {
      let totalReps = 0;
      let repDist = '';
      let hasValidReps = true;
      let totalMeters = 0;

      const hrNums: number[] = [];
      const restNums: number[] = [];
      const rpeNums: number[] = [];

      b.multiZones.forEach((mz) => {
        if (mz.reps) {
          const match = mz.reps.match(/(\d+)\s*[x×]\s*(\d+\s*m?|\d+)/i);
          if (match && match[1] && match[2]) {
            const count = Number.parseInt(match[1], 10);
            const dist = match[2].trim();
            totalReps += count;
            if (!repDist) repDist = dist;
            else if (repDist.replace(/m$/i, '') !== dist.replace(/m$/i, '')) {
              hasValidReps = false;
            }
          } else {
            hasValidReps = false;
          }
        } else {
          hasValidReps = false;
        }

        if (mz.dist) {
          const distMatch = mz.dist.match(/(\d+)\s*m/i);
          if (distMatch && distMatch[1]) {
            totalMeters += Number.parseInt(distMatch[1], 10);
          }
        }

        if (mz.hr) {
          const hrMatches = mz.hr.match(/\d+/g);
          if (hrMatches) {
            hrMatches.forEach((num) => hrNums.push(Number.parseInt(num, 10)));
          }
        }

        if (mz.rest) {
          const restMatches = mz.rest.match(/\d+/g);
          if (restMatches) {
            restMatches.forEach((num) => restNums.push(Number.parseInt(num, 10)));
          }
        }

        if (mz.rpe) {
          const rpeMatches = mz.rpe.match(/\d+/g);
          if (rpeMatches) {
            rpeMatches.forEach((num) => rpeNums.push(Number.parseInt(num, 10)));
          }
        }
      });

      const parts: string[] = [];

      if (hasValidReps && totalReps > 0 && repDist) {
        const formattedDist = repDist.endsWith('m') ? repDist : `${repDist}m`;
        parts.push(`${totalReps}×${formattedDist}`);
      } else if (totalMeters > 0) {
        parts.push(`${totalMeters} m total`);
      }

      if (hrNums.length > 0) {
        const minHr = Math.min(...hrNums);
        const maxHr = Math.max(...hrNums);
        parts.push(minHr === maxHr ? `FC ${minHr}` : `FC ${minHr}-${maxHr}`);
      }

      if (restNums.length > 0) {
        const minRest = Math.min(...restNums);
        const maxRest = Math.max(...restNums);
        parts.push(minRest === maxRest ? `desc ${minRest} s` : `desc ${minRest}-${maxRest} s`);
      }

      if (rpeNums.length > 0) {
        const minRpe = Math.min(...rpeNums);
        const maxRpe = Math.max(...rpeNums);
        parts.push(minRpe === maxRpe ? `RPE ${minRpe}` : `RPE ${minRpe}-${maxRpe}`);
      }

      if (parts.length > 0) {
        return parts.join(' · ');
      }
    }
    return b.details;
  };

  const persistBlocksToBackend = (updatedBlocks: IntervalBlock[]) => {
    updateBlocksMutation
      .mutateAsync({
        sessionId: 'session-active',
        blocks: updatedBlocks.map((b) => ({
          id: b.id,
          badgeText: b.badgeText,
          badgeColor: b.badgeColor,
          zonesList: b.zonesList,
          title: b.title,
          subtitle: b.subtitle,
          distance: b.distance,
          duration: b.duration,
          pace: b.pace,
          details: computeBlockDetails(b),
          isMultiZone: b.isMultiZone,
          expanded: b.expanded,
          multiZones: b.multiZones,
          tipo: b.tipo,
          zonaObjetivo: b.zonaObjetivo,
          recuperacion: b.recuperacion,
          numSeries: b.numSeries,
        })),
      })
      .catch((err) => console.warn('Persist blocks mutation note:', err));
  };

  const handleAddNewBlock = () => {
    const newId = `block-${Date.now()}`;
    const newBlock: IntervalBlock = {
      id: newId,
      badgeText: 'Z1',
      badgeColor: 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
      zonesList: [
        {
          code: 'Z1',
          color: 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
        },
      ],
      title: '',
      subtitle: 'Personalizado',
      distance: '1.0 km',
      duration: '15:00',
      pace: '1:30/100m',
      details: 'Nuevo bloque manual Z1',
      expanded: true,
      tipo: 'Principal',
      zonaObjetivo: 'Z1',
      recuperacion: '30 s',
      numSeries: '4',
      trabajoDist: '250 m',
      trabajoDesc: '30 s',
      estilo: 'Crol',
      material: 'Ninguno',
    };
    const nextBlocks = [...blocks, newBlock];
    setBlocks(nextBlocks);
    setEditingId(newId);
    setEditForm(newBlock);
    setSelectedBlockId(newId);
    persistBlocksToBackend(nextBlocks);
  };

  const handleSaveEdit = () => {
    if (!editForm) return;

    let badgeColor = editForm.badgeColor;
    if (editForm.zonaObjetivo === 'Z1')
      badgeColor = 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]';
    else if (editForm.zonaObjetivo === 'Z2')
      badgeColor = 'bg-[color:var(--color-zone-2)] text-[color:var(--color-text-strong)]';
    else if (editForm.zonaObjetivo === 'Z3')
      badgeColor = 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]';
    else if (editForm.zonaObjetivo === 'Z4')
      badgeColor = 'bg-[color:var(--color-zone-4)] text-white';
    else if (editForm.zonaObjetivo === 'Z5')
      badgeColor = 'bg-[color:var(--color-zone-5)] text-white';

    const savedForm: IntervalBlock = {
      ...editForm,
      badgeText: editForm.zonaObjetivo || editForm.badgeText || 'Z1',
      badgeColor:
        badgeColor || 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
      zonesList:
        editForm.isMultiZone && editForm.multiZones
          ? editForm.multiZones.map((z) => ({
              code: z.zone,
              color: z.zoneColor.includes('text-') ? z.zoneColor : `${z.zoneColor} text-white`,
            }))
          : [
              {
                code: editForm.zonaObjetivo || 'Z1',
                color:
                  badgeColor ||
                  'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
              },
            ],
    };

    const nextBlocks = blocks.map((b) => (b.id === editForm.id ? savedForm : b));
    setBlocks(nextBlocks);
    setEditingId(null);
    setEditForm(null);
    persistBlocksToBackend(nextBlocks);
  };

  const handleRemoveBlock = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const nextBlocks = blocks.filter((b) => b.id !== id);
    setBlocks(nextBlocks);
    if (editingId === id) {
      setEditingId(null);
      setEditForm(null);
    }
    persistBlocksToBackend(nextBlocks);
  };

  const updateMultiZoneRow = (idx: number, field: keyof MultiZoneItem, val: string) => {
    if (!editForm || !editForm.multiZones || !editForm.multiZones[idx]) return;
    const updated = [...editForm.multiZones];
    const item = updated[idx];
    if (item) {
      updated[idx] = { ...item, [field]: val };
      setEditForm({ ...editForm, multiZones: updated });
    }
  };

  const addMultiZoneRow = () => {
    if (!editForm) return;
    const newZone: MultiZoneItem = {
      zone: 'Z5',
      zoneColor: 'bg-red-500',
      label: 'Anaeróbico',
      reps: '4×100m',
      dist: '400 m',
      time: '5:30',
      pace: "1'25/100m",
      hr: 'FC 175-185',
      rest: 'desc 45 s',
      rpe: 'RPE 9',
      pct: '15%',
    };
    const updated = [...(editForm.multiZones || []), newZone];
    setEditForm({
      ...editForm,
      multiZones: updated,
      zonesList: updated.map((z) => ({ code: z.zone, color: `${z.zoneColor} text-white` })),
    });
  };

  const removeMultiZoneRow = (idx: number) => {
    if (!editForm || !editForm.multiZones) return;
    const updated = editForm.multiZones.filter((_, i) => i !== idx);
    setEditForm({
      ...editForm,
      multiZones: updated,
      zonesList: updated.map((z) => ({ code: z.zone, color: `${z.zoneColor} text-white` })),
    });
  };

  // Determine if single exercise block is selected OR full session is selected
  const activeBlock = selectedBlockId ? blocks.find((b) => b.id === selectedBlockId) : null;
  const isFullSession = activeBlock === null;

  // Save to Library with Zod validation ready for Backend API C# Endpoint
  const handleSaveToLibrary = () => {
    try {
      const isExerciseMode = Boolean(activeBlock);

      const payload: SaveLibrarySessionDto =
        isExerciseMode && activeBlock
          ? {
              id: activeBlock.id,
              title: activeBlock.title,
              sport: sportName,
              duration: activeBlock.duration,
              tss: activeBlock.details.includes('TSS') ? activeBlock.details : '25 TSS',
              distance: activeBlock.distance,
              type: 'exercise',
              isSiku: true,
              badgeText: activeBlock.badgeText || 'Z3',
              blocks: [SikuIntervalBlockSchema.parse(activeBlock)],
              createdAtUtc: new Date().toISOString(),
            }
          : {
              id: `session-siku-${Date.now()}`,
              title: 'Serie aeróbica 5×400m',
              sport: sportName,
              duration: '1h 09m',
              tss: '65 TSS',
              distance: '5.2 km',
              type: 'session',
              isSiku: true,
              badgeText: 'Z2→Z4',
              blocks: blocks.map((b) => SikuIntervalBlockSchema.parse(b)),
              createdAtUtc: new Date().toISOString(),
            };

      const validatedPayload = SaveLibrarySessionSchema.parse(payload);

      // Se avisa con el bloque LOCAL ya tipado, no con el que acaba de pasar por
      // `SikuIntervalBlockSchema` (que es `z.record(z.unknown())`: no valida nada y
      // devuelve el valor sin tipo). Es el mismo objeto por los dos caminos; la vuelta
      // por el payload solo le quitaba el tipo, y era lo que obligaba a un `any`.
      const savedBlock = activeBlock ?? blocks[0];
      if (onSaveToLibrary && savedBlock) {
        onSaveToLibrary(savedBlock);
      }

      saveLibrarySessionMutation
        .mutateAsync(validatedPayload)
        .catch((err) => console.warn('Save session mutation note:', err));

      setSaveSuccessMsg(
        isExerciseMode
          ? `¡Ejercicio "${activeBlock?.title}" guardado en la biblioteca de Ejercicios con éxito!`
          : '¡Sesión completa guardada en la biblioteca de Sesiones con éxito!',
      );
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Error al validar payload contra contrato Zod SaveLibrarySessionSchema:', err);
    }
  };

  // Calculate dynamic totals from blocks state
  const totalBlocksDistanceKm = useMemo(() => {
    let sum = 0;
    blocks.forEach((b) => {
      const match = b.distance?.match(/([\d.]+)/);
      if (match && match[1]) {
        sum += Number.parseFloat(match[1]);
      }
    });
    return Math.round(sum * 10) / 10;
  }, [blocks]);

  const totalBlocksDurationMin = useMemo(() => {
    let totalMinutes = 0;
    blocks.forEach((b) => {
      if (b.duration?.includes(':')) {
        const parts = b.duration.split(':').map(Number);
        const p0 = parts[0] ?? 0;
        const p1 = parts[1] ?? 0;
        totalMinutes += p0 + p1 / 60;
      } else {
        const match = b.duration?.match(/(\d+)/);
        if (match && match[1]) totalMinutes += Number.parseInt(match[1], 10);
      }
    });
    return Math.round(totalMinutes);
  }, [blocks]);

  const fullSessionDistStr = `${totalBlocksDistanceKm > 0 ? totalBlocksDistanceKm : '5.2'} km`;
  const fullSessionDurationStr = `${Math.floor(totalBlocksDurationMin / 60) > 0 ? `${Math.floor(totalBlocksDurationMin / 60)}h ` : ''}${totalBlocksDurationMin % 60 || 25}m`;

  // Derived dynamic metrics for bottom SIKU card (Full Session vs Single Exercise Block)
  const displayTitle =
    isFullSession || !activeBlock
      ? 'Serie aeróbica — Sesión completa generada por SIKU'
      : `${activeBlock.title} — ${activeBlock.subtitle} (Ejercicio individual)`;

  const displayDist = isFullSession || !activeBlock ? fullSessionDistStr : activeBlock.distance;
  const displayDuration =
    isFullSession || !activeBlock ? fullSessionDurationStr : activeBlock.duration;
  const potVal = activeBlock?.multiZones?.[0]?.pace
    ? `${activeBlock.multiZones[0].pace} / 235-250 W`
    : '235-250 W';
  const fcVal = activeBlock?.multiZones?.[0]?.hr
    ? activeBlock.multiZones[0].hr.replace('FC ', '')
    : '145-165';
  const tssVal =
    isFullSession || !activeBlock
      ? '65'
      : activeBlock.multiZones?.[0]?.pct
        ? activeBlock.multiZones[0].pct.replace('%', '')
        : '9';
  const seriesVal =
    isFullSession || !activeBlock
      ? `${blocks.length} bloques`
      : activeBlock.multiZones?.length
        ? `${activeBlock.multiZones.length} zonas`
        : '4×8 min';
  const descVal = activeBlock?.multiZones?.[0]?.rest
    ? activeBlock.multiZones[0].rest.replace('desc ', '')
    : '30 s';
  const rpeVal = activeBlock?.multiZones?.[0]?.rpe
    ? activeBlock.multiZones[0].rpe.replace('RPE ', '')
    : '7';
  const saveButtonLabel =
    isFullSession || !activeBlock
      ? 'Guardar sesión en biblioteca'
      : 'Guardar ejercicio en biblioteca';

  // Derived active zones list for multi-color bar & ALL capsule badges (preserves every item individually in sequence)
  const fullSessionZonesList = useMemo(() => {
    const list: Array<{
      zone: string;
      zoneColor: string;
      label: string;
      reps: string;
      dist: string;
      time: string;
      pace: string;
      hr: string;
      rest: string;
      rpe: string;
      pct: string;
    }> = [];

    const zoneColorMap: Record<string, string> = {
      Z1: 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
      Z2: 'bg-[color:var(--color-zone-2)] text-[color:var(--color-text-strong)]',
      Z3: 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]',
      Z4: 'bg-[color:var(--color-zone-4)] text-white',
      Z5: 'bg-[color:var(--color-zone-5)] text-white',
    };

    const zoneLabelMap: Record<string, string> = {
      Z1: 'Recuperación',
      Z2: 'Aeróbico',
      Z3: 'Umbral',
      Z4: 'VO2max',
      Z5: 'Anaeróbico',
    };

    blocks.forEach((b) => {
      if (b.zonesList && b.zonesList.length > 0) {
        b.zonesList.forEach((zl) => {
          const z = zl.code || 'Z1';
          list.push({
            zone: z,
            zoneColor: zl.color || zoneColorMap[z] || 'bg-[color:var(--color-zone-3)]',
            label: zoneLabelMap[z] || z,
            reps: b.numSeries || '',
            dist: b.distance || '',
            time: b.duration || '',
            pace: b.pace || '',
            hr: '',
            rest: b.recuperacion || '',
            rpe: '',
            pct: '',
          });
        });
      } else if (b.isMultiZone && b.multiZones && b.multiZones.length > 0) {
        b.multiZones.forEach((mz) => {
          const z = mz.zone || 'Z1';
          list.push({
            zone: z,
            zoneColor: mz.zoneColor || zoneColorMap[z] || 'bg-[color:var(--color-zone-3)]',
            label: mz.label || zoneLabelMap[z] || z,
            reps: mz.reps || '',
            dist: mz.dist || '',
            time: mz.time || '',
            pace: mz.pace || '',
            hr: mz.hr || '',
            rest: mz.rest || '',
            rpe: mz.rpe || '',
            pct: mz.pct || '',
          });
        });
      } else {
        const z = b.zonaObjetivo || b.badgeText || 'Z1';
        list.push({
          zone: z,
          zoneColor: b.badgeColor || zoneColorMap[z] || 'bg-[color:var(--color-zone-1)]',
          label: zoneLabelMap[z] || z,
          reps: b.numSeries || '',
          dist: b.distance || '',
          time: b.duration || '',
          pace: b.pace || '',
          hr: '',
          rest: b.recuperacion || '',
          rpe: '',
          pct: '',
        });
      }
    });

    const totalCount = list.length;
    if (totalCount === 0) return [];

    return list.map((item) => ({
      ...item,
      pct: item.pct && item.pct.includes('%') ? item.pct : `${Math.round(100 / totalCount)}%`,
    }));
  }, [blocks]);

  const activeZonesList =
    isFullSession || !activeBlock
      ? fullSessionZonesList
      : activeBlock.zonesList && activeBlock.zonesList.length > 0
        ? activeBlock.zonesList.map((zl) => {
            const z = zl.code || 'Z1';
            return {
              zone: z,
              zoneColor: zl.color || 'bg-[color:var(--color-zone-3)]',
              label: z,
              reps: activeBlock.numSeries || '',
              dist: activeBlock.distance || '',
              time: activeBlock.duration || '',
              pace: activeBlock.pace || '',
              hr: '',
              rest: activeBlock.recuperacion || '',
              rpe: '',
              pct: `${Math.round(100 / activeBlock.zonesList!.length)}%`,
            };
          })
        : activeBlock.isMultiZone && activeBlock.multiZones
          ? activeBlock.multiZones
          : [
              {
                zone: activeBlock.zonaObjetivo || activeBlock.badgeText || 'Z1',
                zoneColor: activeBlock.badgeColor || 'bg-[color:var(--color-zone-3)]',
                label: activeBlock.zonaObjetivo || activeBlock.badgeText || 'Z1',
                reps: activeBlock.numSeries || '',
                dist: activeBlock.distance || '',
                time: activeBlock.duration || '',
                pace: activeBlock.pace || '',
                hr: '',
                rest: activeBlock.recuperacion || '',
                rpe: '',
                pct: '100%',
              },
            ];

  const [sikuMessage, setSikuMessage] = useState(
    '"He optimizado el bloque principal: 5×400 m en Z3 con descansos cortos de 30 s para mejorar el consumo máximo de oxígeno."',
  );

  const handleSikuPrompt = (promptText?: string) => {
    const query = promptText || sikuInput;
    if (!query.trim()) return;

    if (query.includes('Más intensa') || query.includes('intensa')) {
      const newBlocks: IntervalBlock[] = [
        {
          id: `block-intense-1`,
          badgeText: 'Z4',
          badgeColor: 'bg-[color:var(--color-zone-4)] text-white',
          zonesList: [{ code: 'Z4', color: 'bg-[color:var(--color-zone-4)] text-white' }],
          title: '',
          subtitle: 'Z2 a Z3 progresivo',
          distance: '1.5 km',
          duration: '10 min',
          numSeries: '1',
          recuperacion: '1 min',
          trabajoDesc: 'Continuo',
          pace: '260-280 W',
          zonaObjetivo: 'Z3',
          details: 'Aumento progresivo de frecuencia cardíaca.',
          expanded: false,
          isMultiZone: false,
        },
        {
          id: `block-intense-2`,
          badgeText: 'Z5',
          badgeColor: 'bg-[color:var(--color-zone-5)] text-white',
          zonesList: [{ code: 'Z5', color: 'bg-[color:var(--color-zone-5)] text-white' }],
          title: '',
          subtitle: '6×2 min a máxima potencia',
          distance: '2.5 km',
          duration: '20 min',
          numSeries: '6',
          recuperacion: '45 s',
          trabajoDesc: '6×2 min Z5',
          pace: '310-340 W',
          zonaObjetivo: 'Z5',
          details: 'Trabajo anaeróbico puro con recuperación incompleta.',
          expanded: true,
          isMultiZone: true,
          multiZones: [
            {
              zone: 'Z5',
              zoneColor: 'bg-[color:var(--color-zone-5)]',
              label: 'VO2max',
              pct: '50%',
              time: '10m',
              hr: 'FC >180',
              pace: '320 W',
              rpe: 'RPE 9',
              rest: '45 s',
              reps: '6',
              dist: '1.5km',
            },
            {
              zone: 'Z4',
              zoneColor: 'bg-[color:var(--color-zone-4)]',
              label: 'Umbral High',
              pct: '30%',
              time: '6m',
              hr: 'FC 170-180',
              pace: '280 W',
              rpe: 'RPE 8',
              rest: '30 s',
              reps: '3',
              dist: '0.8km',
            },
            {
              zone: 'Z2',
              zoneColor: 'bg-[color:var(--color-zone-2)]',
              label: 'Recuperación',
              pct: '20%',
              time: '4m',
              hr: 'FC 135-145',
              pace: '160 W',
              rpe: 'RPE 4',
              rest: 'desc 1m',
              reps: '1',
              dist: '0.5km',
            },
          ],
        },
      ];
      setBlocks(newBlocks);
      setSikuMessage(
        '"¡Sesión ajustada a MÁXIMA INTENSIDAD! Se han incrementado las series a Z5 (VO2max) a 320W con descansos reducidos."',
      );
      persistBlocksToBackend(newBlocks);
    } else if (query.includes('Acortar') || query.includes('45 min')) {
      const newBlocks: IntervalBlock[] = [
        {
          id: `block-short-1`,
          badgeText: 'Z2',
          badgeColor: 'bg-[color:var(--color-zone-2)] text-[color:var(--color-text-strong)]',
          zonesList: [
            {
              code: 'Z2',
              color: 'bg-[color:var(--color-zone-2)] text-[color:var(--color-text-strong)]',
            },
          ],
          title: '',
          subtitle: 'Z1 a Z2',
          distance: '1.0 km',
          duration: '10 min',
          numSeries: '1',
          recuperacion: '30 s',
          trabajoDesc: 'Continuo',
          pace: '210 W',
          zonaObjetivo: 'Z2',
          details: 'Calentamiento fluido de 10 min.',
          expanded: false,
          isMultiZone: false,
        },
        {
          id: `block-short-2`,
          badgeText: 'Z3',
          badgeColor: 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]',
          zonesList: [
            {
              code: 'Z3',
              color: 'bg-[color:var(--color-zone-3)] text-[color:var(--color-text-strong)]',
            },
          ],
          title: '',
          subtitle: '3×8 min Umbral',
          distance: '3.0 km',
          duration: '25 min',
          numSeries: '3',
          recuperacion: '1 min',
          trabajoDesc: '3×8 min Z3',
          pace: '250 W',
          zonaObjetivo: 'Z3',
          details: 'Bloque concentrado de 25 min.',
          expanded: true,
          isMultiZone: true,
          multiZones: [
            {
              zone: 'Z3',
              zoneColor: 'bg-[color:var(--color-zone-3)]',
              label: 'Umbral',
              pct: '60%',
              time: '15m',
              hr: 'FC 155-165',
              pace: '250 W',
              rpe: 'RPE 7',
              rest: '1 min',
              reps: '3',
              dist: '2.0km',
            },
            {
              zone: 'Z2',
              zoneColor: 'bg-[color:var(--color-zone-2)]',
              label: 'Aeróbico',
              pct: '40%',
              time: '10m',
              hr: 'FC 140-150',
              pace: '210 W',
              rpe: 'RPE 5',
              rest: 'desc 30s',
              reps: '1',
              dist: '1.0km',
            },
          ],
        },
      ];
      setBlocks(newBlocks);
      setSikuMessage(
        '"¡Sesión comprimida a 45 MINUTOS en total! Se optimizaron los tiempos de calentamiento y series principales."',
      );
      persistBlocksToBackend(newBlocks);
    } else {
      setSikuMessage(
        `"SIKU procesó: '${query}'. Se ha recalculado la estructura de bloques y métricas globales."`,
      );
    }

    setSikuInput('');
  };

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSikuTab">
      {saveSuccessMsg && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs font-black text-emerald-600 flex items-center gap-2">
          <Check size={16} /> {saveSuccessMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-stretch">
        {/* Siku Assistant Left Panel */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs h-full min-h-[380px]">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs">
              <Sparkles size={22} />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-[color:var(--color-text-strong)]">
                  SIKU
                </span>
                <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
                  IA de Entrenamiento
                </span>
              </div>
              <span className="text-xs font-semibold text-[color:var(--color-text-faint)]">
                Asistente interactivo · Ajusta series, cargas y zonas
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[color:var(--color-surface-muted)]/60 p-4 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed border border-[color:var(--color-border-soft)]">
            {sikuMessage}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <span className="text-xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              AJUSTES RÁPIDOS SUGERIDOS
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_intense"
                variant="ghost"
                size="sm"
                onClick={() => handleSikuPrompt('Más intensa')}
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto cursor-pointer"
              >
                Más intensa
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_cadence"
                variant="ghost"
                size="sm"
                onClick={() => handleSikuPrompt('Más cadencia')}
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto cursor-pointer"
              >
                Más cadencia
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_shorten_45"
                variant="ghost"
                size="sm"
                onClick={() => handleSikuPrompt('Acortar a 45 min')}
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto cursor-pointer"
              >
                Acortar a 45 min
              </Button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSikuPrompt();
              }}
              className="mt-3 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4"
            >
              <input
                type="text"
                value={sikuInput}
                onChange={(e) => setSikuInput(e.target.value)}
                placeholder="Escribe a SIKU..."
                className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
              />
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  eventId="planning.calendar.session_detail.siku_voice_record"
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-0"
                >
                  <Mic size={15} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.siku_send_msg"
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition cursor-pointer"
                >
                  <Send size={13} className="ml-0.5" />
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Interactive Editable & Expandable Blocks List */}
        <div
          className="flex flex-col gap-4"
          onClick={(e) => e.target === e.currentTarget && handleFullSessionView()}
        >
          {blocks.map((block) => {
            const isEditing = editingId === block.id;

            if (isEditing && editForm) {
              return (
                <div
                  key={block.id}
                  className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/80 p-5 shadow-lg animate-in fade-in-0 duration-200"
                >
                  {/* LEVEL 1: Top Bar Parameters (Badge, Distancia, Duración, Ritmo, FC, %TSS, Series, Desc, RPE) */}
                  <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <GripVertical
                        size={16}
                        className="text-[color:var(--color-text-faint)] cursor-grab shrink-0"
                      />
                      <span
                        className={`rounded-xl ${
                          editForm.badgeColor ||
                          getZoneColorInfo(editForm.zonaObjetivo || 'Z2').bgClass
                        } px-3 py-1 text-xs font-black shadow-2xs`}
                      >
                        {editForm.zonaObjetivo || editForm.badgeText || 'Z2'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs flex-wrap">
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          DISTANCIA
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          {editForm.distance || '2.0 km'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          DURACIÓN
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          {editForm.duration || '25:00'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          RITMO
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          {editForm.pace || '1:38/100m'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          FC
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          150–160
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          %TSS
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">50</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          SERIES
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          5×400
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          DESC
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          {editForm.recuperacion || '30 s'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          RPE
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">6</span>
                      </div>

                      <div className="flex items-center gap-1.5 ml-2 border-l border-[color:var(--color-border-soft)] pl-3">
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black px-4 py-1.5 text-xs flex items-center gap-1 shadow-xs hover:opacity-90 transition cursor-pointer"
                          title="Guardar cambios"
                        >
                          <Check size={14} /> Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-full border border-[color:var(--color-border)] px-3 py-1.5 text-xs font-bold text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition cursor-pointer flex items-center gap-1"
                          title="Cancelar edición"
                        >
                          <X size={14} /> Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleRemoveBlock(e, block.id)}
                          className="text-red-500 hover:text-red-700 p-1.5 rounded-full hover:bg-red-50 transition cursor-pointer"
                          title="Eliminar bloque"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* LEVEL 1: Sub-Header Level Controls Grid (TIPO, ZONA OBJETIVO, RECUPERACIÓN, REPETICIONES) */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3 shadow-2xs">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                        TIPO
                      </span>
                      <select
                        value={editForm.tipo || 'Principal'}
                        onChange={(e) => setEditForm({ ...editForm, tipo: e.target.value })}
                        className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                      >
                        <option value="Calentamiento">Calentamiento</option>
                        <option value="Principal">Principal</option>
                        <option value="Enfriamiento">Enfriamiento</option>
                        <option value="Progresivo">Progresivo</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3 shadow-2xs">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                        ZONA OBJETIVO
                      </span>
                      <select
                        value={editForm.zonaObjetivo || 'Z3'}
                        onChange={(e) => updateZoneInEditForm(e.target.value)}
                        className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                      >
                        <option value="Z1">Z1</option>
                        <option value="Z2">Z2</option>
                        <option value="Z3">Z3</option>
                        <option value="Z4">Z4</option>
                        <option value="Z5">Z5</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3 shadow-2xs">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                        RECUPERACIÓN
                      </span>
                      <input
                        type="text"
                        value={editForm.recuperacion || ''}
                        onChange={(e) => setEditForm({ ...editForm, recuperacion: e.target.value })}
                        placeholder="30 s"
                        className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                      />
                    </div>

                    <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3 shadow-2xs sm:col-span-4">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                        NOTA / INDICACIÓN TÉCNICA DEL ENTRENADOR (OPCIONAL)
                      </span>
                      <input
                        type="text"
                        value={editForm.nota || ''}
                        onChange={(e) => setEditForm({ ...editForm, nota: e.target.value })}
                        placeholder="Ej: Se cronometran los cuatro 100 de cada serie y se suman. Ese total es el 400 troceado..."
                        className="bg-transparent text-xs font-semibold text-[color:var(--color-text-strong)] focus:outline-none w-full"
                      />
                    </div>
                  </div>

                  {/* MULTI-ZONE SUB-ZONE SELECTOR BAR IN EDIT MODE */}
                  {((editForm.isMultiZone &&
                    editForm.multiZones &&
                    editForm.multiZones.length > 0) ||
                    (editForm.zonesList && editForm.zonesList.length > 1)) && (
                    <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/70 p-3.5 shadow-2xs mt-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
                          TRAMOS / ZONAS INDIVIDUALES DEL BLOQUE (
                          {editForm.multiZones?.length || editForm.zonesList?.length || 1})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const newZoneItem: MultiZoneItem = {
                              zone: 'Z3',
                              zoneColor: getZoneColorInfo('Z3').bgClass,
                              label: 'Nuevo tramo Z3',
                              reps: '4×100m',
                              dist: '400 m',
                              time: '6:20',
                              pace: "1'35/100m",
                              hr: 'FC 150-165',
                              rest: 'desc 30 s',
                              rpe: 'RPE 6',
                              pct: '25%',
                            };
                            const currentMulti: MultiZoneItem[] =
                              editForm.multiZones && editForm.multiZones.length > 0
                                ? [...editForm.multiZones, newZoneItem]
                                : editForm
                                    .zonesList!.map((z) => ({
                                      zone: z.code,
                                      zoneColor: z.color,
                                      label: `Tramo ${z.code}`,
                                      reps: editForm.repsPorSerie || '4×100m',
                                      dist: editForm.distance || '400 m',
                                      time: editForm.duration || '6:20',
                                      pace: editForm.pace || "1'35/100m",
                                      hr: 'FC 140-175',
                                      rest: editForm.recuperacion || 'desc 30 s',
                                      rpe: 'RPE 6',
                                      pct: '25%',
                                    }))
                                    .concat(newZoneItem);

                            const newZonesList = Array.from(
                              new Set(currentMulti.map((m) => m.zone)),
                            ).map((zCode) => ({
                              code: zCode,
                              color: getZoneColorInfo(zCode).bgClass,
                            }));
                            setEditForm({
                              ...editForm,
                              isMultiZone: true,
                              multiZones: currentMulti,
                              zonesList: newZonesList,
                            });
                            setEditingSubZoneIdx(currentMulti.length - 1);
                          }}
                          className="flex items-center gap-1 text-xs font-black text-slate-800 hover:text-slate-900 hover:underline cursor-pointer"
                        >
                          + Añadir Tramo de Zona
                        </button>
                      </div>

                      {/* Sub-zone Tab Capsules */}
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        {(editForm.multiZones && editForm.multiZones.length > 0
                          ? editForm.multiZones
                          : editForm.zonesList!.map((z) => ({
                              zone: z.code,
                              zoneColor: z.color,
                              label: `Tramo ${z.code}`,
                              reps: editForm.repsPorSerie || '4×100m',
                              dist: editForm.distance || '400 m',
                              time: editForm.duration || '6:20',
                              pace: editForm.pace || "1'35/100m",
                              hr: 'FC 140-175',
                              rest: editForm.recuperacion || 'desc 30 s',
                              rpe: 'RPE 6',
                              pct: '25%',
                            }))
                        ).map((mz, idx) => {
                          const zInfo = getZoneColorInfo(mz.zone);
                          const isActive = editingSubZoneIdx === idx;
                          return (
                            <div
                              key={idx}
                              onClick={() => setEditingSubZoneIdx(idx)}
                              className={`flex items-center gap-2 rounded-xl px-3 py-1.5 border text-xs cursor-pointer transition ${
                                isActive
                                  ? 'border-slate-400 bg-[color:var(--color-surface)] shadow-xs font-bold ring-1 ring-slate-400'
                                  : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/60 text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)]'
                              }`}
                            >
                              <span
                                className={`rounded-md ${zInfo.bgClass} text-slate-900 px-2 py-0.5 text-2xs font-black uppercase`}
                              >
                                {mz.zone}
                              </span>
                              <span className="font-bold text-[color:var(--color-text-strong)]">
                                {mz.reps || `Tramo ${idx + 1}`}
                              </span>
                              {editForm.multiZones && editForm.multiZones.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const updatedMulti = editForm.multiZones!.filter(
                                      (_, i) => i !== idx,
                                    );
                                    const newZonesList = Array.from(
                                      new Set(updatedMulti.map((m) => m.zone)),
                                    ).map((zCode) => ({
                                      code: zCode,
                                      color: getZoneColorInfo(zCode).bgClass,
                                    }));
                                    setEditForm({
                                      ...editForm,
                                      multiZones: updatedMulti,
                                      zonesList: newZonesList,
                                    });
                                    setEditingSubZoneIdx(Math.max(0, idx - 1));
                                  }}
                                  className="text-slate-400 hover:text-red-500 ml-1 p-0.5"
                                  title="Eliminar tramo de zona"
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Active Sub-Zone Controls Grid */}
                      {(() => {
                        const activeMultiList: MultiZoneItem[] =
                          editForm.multiZones && editForm.multiZones.length > 0
                            ? editForm.multiZones
                            : editForm.zonesList!.map((z) => ({
                                zone: z.code,
                                zoneColor: z.color,
                                label: `Tramo ${z.code}`,
                                reps: editForm.repsPorSerie || '4×100m',
                                dist: editForm.distance || '400 m',
                                time: editForm.duration || '6:20',
                                pace: editForm.pace || "1'35/100m",
                                hr: 'FC 140-175',
                                rest: editForm.recuperacion || 'desc 30 s',
                                rpe: 'RPE 6',
                                pct: '25%',
                              }));

                        const activeSub = activeMultiList[editingSubZoneIdx] || activeMultiList[0];
                        if (!activeSub) return null;

                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[color:var(--color-border-soft)]/60 mt-1">
                            <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3">
                              <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                                CAMBIAR ZONA DE ESTE TRAMO
                              </span>
                              <select
                                value={activeSub.zone}
                                onChange={(e) => {
                                  const newZone = e.target.value;
                                  const zInfo = getZoneColorInfo(newZone);
                                  const updatedMulti = activeMultiList.map((item, i) => {
                                    if (i !== editingSubZoneIdx) return item;
                                    return {
                                      ...item,
                                      zone: newZone,
                                      zoneColor: zInfo.bgClass,
                                      label: item.label || `Tramo ${newZone}`,
                                    };
                                  });
                                  const newZonesList = Array.from(
                                    new Set(updatedMulti.map((m) => m.zone)),
                                  ).map((zCode) => ({
                                    code: zCode,
                                    color: getZoneColorInfo(zCode).bgClass,
                                  }));
                                  setEditForm({
                                    ...editForm,
                                    isMultiZone: true,
                                    multiZones: updatedMulti,
                                    zonesList: newZonesList,
                                  });
                                }}
                                className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                              >
                                <option value="Z1">Z1</option>
                                <option value="Z2">Z2</option>
                                <option value="Z3">Z3</option>
                                <option value="Z4">Z4</option>
                                <option value="Z5">Z5</option>
                              </select>
                            </div>

                            <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3">
                              <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                                REPETICIONES DE ESTE TRAMO
                              </span>
                              <input
                                type="text"
                                value={activeSub.reps || ''}
                                onChange={(e) => {
                                  const updatedMulti = activeMultiList.map((item, i) => {
                                    if (i !== editingSubZoneIdx) return item;
                                    return {
                                      ...item,
                                      reps: e.target.value,
                                    };
                                  });
                                  setEditForm({
                                    ...editForm,
                                    isMultiZone: true,
                                    multiZones: updatedMulti,
                                  });
                                }}
                                placeholder="4×100m"
                                className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                              />
                            </div>

                            <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3">
                              <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                                RITMO DE ESTE TRAMO
                              </span>
                              <input
                                type="text"
                                value={activeSub.pace || ''}
                                onChange={(e) => {
                                  const updatedMulti = activeMultiList.map((item, i) => {
                                    if (i !== editingSubZoneIdx) return item;
                                    return {
                                      ...item,
                                      pace: e.target.value,
                                    };
                                  });
                                  setEditForm({
                                    ...editForm,
                                    isMultiZone: true,
                                    multiZones: updatedMulti,
                                  });
                                }}
                                placeholder="1:35/100m"
                                className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                              />
                            </div>

                            <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2.5 px-3">
                              <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                                DESCANSO DE ESTE TRAMO
                              </span>
                              <input
                                type="text"
                                value={activeSub.rest || ''}
                                onChange={(e) => {
                                  const updatedMulti = activeMultiList.map((item, i) => {
                                    if (i !== editingSubZoneIdx) return item;
                                    return {
                                      ...item,
                                      rest: e.target.value,
                                    };
                                  });
                                  setEditForm({
                                    ...editForm,
                                    isMultiZone: true,
                                    multiZones: updatedMulti,
                                  });
                                }}
                                placeholder="desc 30 s"
                                className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                              />
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* 5-LEVEL TREE CONTAINER WITH L-SHAPED CONNECTORS (FIGMA 1:1) */}
                  <div className="flex flex-col gap-4 mt-1">
                    {/* LEVEL 2: Series */}
                    <div className="relative ml-5 sm:ml-6 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      {/* L-shaped branch connector */}
                      <div className="absolute -left-5 -top-5 w-5 h-9 border-l-2 border-b-2 border-slate-300 rounded-bl-xl pointer-events-none" />

                      <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)]/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-600 text-white text-xs font-black shadow-2xs">
                            2
                          </span>
                          <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] uppercase tracking-wide">
                            Series
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Minus
                            size={15}
                            className="text-[color:var(--color-text-faint)] cursor-pointer"
                          />
                          <ChevronUp
                            size={15}
                            className="text-[color:var(--color-text-faint)] cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2.5">
                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            Nº SERIES
                          </span>
                          <input
                            type="text"
                            value={editForm.numSeries || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, numSeries: e.target.value })
                            }
                            placeholder="5"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            DISTANCIA
                          </span>
                          <input
                            type="text"
                            value={editForm.distance || ''}
                            onChange={(e) => setEditForm({ ...editForm, distance: e.target.value })}
                            placeholder="400 m"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            RITMO OBJETIVO
                          </span>
                          <input
                            type="text"
                            value={editForm.pace || ''}
                            onChange={(e) => setEditForm({ ...editForm, pace: e.target.value })}
                            placeholder="1:38 /100m"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            RECUPERACIÓN
                          </span>
                          <input
                            type="text"
                            value={editForm.recuperacion || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, recuperacion: e.target.value })
                            }
                            placeholder="30 s"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>
                      </div>
                    </div>

                    {/* LEVEL 3: Intervalos */}
                    <div className="relative ml-10 sm:ml-12 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      {/* L-shaped branch connector */}
                      <div className="absolute -left-5 -top-5 w-5 h-9 border-l-2 border-b-2 border-slate-300 rounded-bl-xl pointer-events-none" />

                      <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)]/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-600 text-white text-xs font-black shadow-2xs">
                            3
                          </span>
                          <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] uppercase tracking-wide">
                            Intervalos
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Minus
                            size={15}
                            className="text-[color:var(--color-text-faint)] cursor-pointer"
                          />
                          <ChevronUp
                            size={15}
                            className="text-[color:var(--color-text-faint)] cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2.5">
                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            TRABAJO
                          </span>
                          <input
                            type="text"
                            value={editForm.trabajoDist || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, trabajoDist: e.target.value })
                            }
                            placeholder="400 m"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            DESCANSO
                          </span>
                          <input
                            type="text"
                            value={editForm.trabajoDesc || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, trabajoDesc: e.target.value })
                            }
                            placeholder="30 s"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            ZONA
                          </span>
                          <select
                            value={editForm.zonaObjetivo || 'Z3'}
                            onChange={(e) =>
                              setEditForm({ ...editForm, zonaObjetivo: e.target.value })
                            }
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                          >
                            <option value="Z1">Z1</option>
                            <option value="Z2">Z2</option>
                            <option value="Z3">Z3</option>
                            <option value="Z4">Z4</option>
                            <option value="Z5">Z5</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            Nº INTERVALOS
                          </span>
                          <input
                            type="text"
                            value={editForm.numSeries || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, numSeries: e.target.value })
                            }
                            placeholder="6"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>
                      </div>
                    </div>

                    {/* LEVEL 4: Repeticiones */}
                    <div className="relative ml-14 sm:ml-18 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      {/* L-shaped branch connector */}
                      <div className="absolute -left-5 -top-5 w-5 h-9 border-l-2 border-b-2 border-slate-300 rounded-bl-xl pointer-events-none" />

                      <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)]/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-600 text-white text-xs font-black shadow-2xs">
                            4
                          </span>
                          <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] uppercase tracking-wide">
                            Repeticiones
                          </span>
                        </div>
                        <ChevronDown
                          size={15}
                          className="text-[color:var(--color-text-faint)] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5">
                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            REPETICIONES
                          </span>
                          <input
                            type="text"
                            value={editForm.repsPorSerie || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, repsPorSerie: e.target.value })
                            }
                            placeholder="× 5"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            MATERIAL
                          </span>
                          <select
                            value={editForm.material || 'Pull / Tabla'}
                            onChange={(e) => setEditForm({ ...editForm, material: e.target.value })}
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                          >
                            <option value="Ninguno">Ninguno</option>
                            <option value="Pull / Tabla">Pull / Tabla</option>
                            <option value="Palas">Palas</option>
                            <option value="Aletas">Aletas</option>
                            <option value="Snorkel">Snorkel</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            DESCANSO
                          </span>
                          <input
                            type="text"
                            value={editForm.recuperacion || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, recuperacion: e.target.value })
                            }
                            placeholder="15 s"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>
                      </div>
                    </div>

                    {/* LEVEL 5: Ejercicio */}
                    <div className="relative ml-18 sm:ml-24 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      {/* L-shaped branch connector */}
                      <div className="absolute -left-5 -top-5 w-5 h-9 border-l-2 border-b-2 border-slate-300 rounded-bl-xl pointer-events-none" />

                      <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)]/60 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-600 text-white text-xs font-black shadow-2xs">
                            5
                          </span>
                          <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] uppercase tracking-wide">
                            Ejercicio
                          </span>
                        </div>
                        <ChevronDown
                          size={15}
                          className="text-[color:var(--color-text-faint)] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5">
                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            DISTANCIA
                          </span>
                          <input
                            type="text"
                            value={editForm.trabajoDist || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, trabajoDist: e.target.value })
                            }
                            placeholder="400 m"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            ESTILO
                          </span>
                          <select
                            value={editForm.estilo || 'Crol'}
                            onChange={(e) => setEditForm({ ...editForm, estilo: e.target.value })}
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                          >
                            <option value="Crol">Crol</option>
                            <option value="Espalda">Espalda</option>
                            <option value="Braza">Braza</option>
                            <option value="Mariposa">Mariposa</option>
                            <option value="Estilos">Estilos</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            MATERIAL
                          </span>
                          <select
                            value={editForm.material || '100 PB'}
                            onChange={(e) => setEditForm({ ...editForm, material: e.target.value })}
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                          >
                            <option value="Ninguno">Ninguno</option>
                            <option value="100 PB">100 PB</option>
                            <option value="Pull / Tabla">Pull / Tabla</option>
                            <option value="Palas">Palas</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5">
                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            RITMO
                          </span>
                          <input
                            type="text"
                            value={editForm.pace || ''}
                            onChange={(e) => setEditForm({ ...editForm, pace: e.target.value })}
                            placeholder="1:38 /100m"
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex flex-col gap-1 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5 px-3">
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                            ZONA
                          </span>
                          <select
                            value={editForm.zonaObjetivo || 'Z3'}
                            onChange={(e) => updateZoneInEditForm(e.target.value)}
                            className="bg-transparent text-xs font-black text-[color:var(--color-text-strong)] focus:outline-none cursor-pointer"
                          >
                            <option value="Z1">Z1</option>
                            <option value="Z2">Z2</option>
                            <option value="Z3">Z3</option>
                            <option value="Z4">Z4</option>
                            <option value="Z5">Z5</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            const isSelected = selectedBlockId === block.id;

            return (
              <div
                key={block.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBlockId((prev) => (prev === block.id ? null : block.id));
                }}
                className={`group relative flex flex-col rounded-2xl bg-[color:var(--color-surface)] shadow-xs transition cursor-pointer select-none ${
                  isSelected
                    ? 'border-2 border-slate-300 shadow-sm'
                    : 'border border-[color:var(--color-border-soft)] hover:border-[color:var(--color-border)]'
                }`}
              >
                <div className="flex items-center justify-between p-4 px-5 gap-3 flex-wrap sm:flex-nowrap">
                  <div className="flex items-center gap-3 flex-wrap">
                    <GripVertical
                      size={16}
                      className="text-[color:var(--color-text-faint)] cursor-grab shrink-0"
                    />

                    {/* Solid Zone Badges */}
                    {block.zonesList && block.zonesList.length > 0 ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {block.zonesList.map((z) => (
                          <span
                            key={z.code}
                            className={`rounded-md ${z.color} px-2.5 py-0.5 text-xs font-black shadow-2xs`}
                          >
                            {z.code}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span
                        className={`rounded-md ${block.badgeColor} px-3 py-0.5 text-xs font-black shadow-2xs shrink-0`}
                      >
                        {block.badgeText}
                      </span>
                    )}

                    {/* Column Separator 1 (Figma 1:1 Node 18879:30103) */}
                    <div className="hidden sm:block h-6 w-[1px] bg-[color:var(--color-border-soft)] shrink-0 mx-0.5" />

                    {(() => {
                      let mainRepsStr = block.details;
                      let targetDetailsStr = '';

                      if (block.isMultiZone && block.multiZones && block.multiZones.length > 0) {
                        let totalReps = 0;
                        let repDist = '';
                        let hasValidReps = true;
                        let totalMeters = 0;

                        const hrNums: number[] = [];
                        const restNums: number[] = [];
                        const rpeNums: number[] = [];

                        block.multiZones.forEach((mz) => {
                          if (mz.reps) {
                            const match = mz.reps.match(/(\d+)\s*[x×]\s*(\d+\s*m?|\d+)/i);
                            if (match && match[1] && match[2]) {
                              const count = Number.parseInt(match[1], 10);
                              const dist = match[2].trim();
                              totalReps += count;
                              if (!repDist) repDist = dist;
                              else if (repDist.replace(/m$/i, '') !== dist.replace(/m$/i, '')) {
                                hasValidReps = false;
                              }
                            } else {
                              hasValidReps = false;
                            }
                          } else {
                            hasValidReps = false;
                          }

                          if (mz.dist) {
                            const distMatch = mz.dist.match(/(\d+)\s*m/i);
                            if (distMatch && distMatch[1]) {
                              totalMeters += Number.parseInt(distMatch[1], 10);
                            }
                          }

                          if (mz.hr) {
                            const hrMatches = mz.hr.match(/\d+/g);
                            if (hrMatches) {
                              hrMatches.forEach((num) => hrNums.push(Number.parseInt(num, 10)));
                            }
                          }

                          if (mz.rest) {
                            const restMatches = mz.rest.match(/\d+/g);
                            if (restMatches) {
                              restMatches.forEach((num) => restNums.push(Number.parseInt(num, 10)));
                            }
                          }

                          if (mz.rpe) {
                            const rpeMatches = mz.rpe.match(/\d+/g);
                            if (rpeMatches) {
                              rpeMatches.forEach((num) => rpeNums.push(Number.parseInt(num, 10)));
                            }
                          }
                        });

                        if (hasValidReps && totalReps > 0 && repDist) {
                          const formattedDist = repDist.endsWith('m') ? repDist : `${repDist}m`;
                          mainRepsStr = `${totalReps}×${formattedDist}`;
                        } else if (totalMeters > 0) {
                          mainRepsStr = `${totalMeters} m total`;
                        }

                        const targetParts: string[] = [];
                        if (hrNums.length > 0) {
                          const minHr = Math.min(...hrNums);
                          const maxHr = Math.max(...hrNums);
                          targetParts.push(
                            minHr === maxHr ? `FC ${minHr}` : `FC ${minHr}-${maxHr}`,
                          );
                        }
                        if (restNums.length > 0) {
                          const minRest = Math.min(...restNums);
                          const maxRest = Math.max(...restNums);
                          targetParts.push(
                            minRest === maxRest
                              ? `desc ${minRest} s`
                              : `desc ${minRest}-${maxRest} s`,
                          );
                        }
                        if (rpeNums.length > 0) {
                          const minRpe = Math.min(...rpeNums);
                          const maxRpe = Math.max(...rpeNums);
                          targetParts.push(
                            minRpe === maxRpe ? `RPE ${minRpe}` : `RPE ${minRpe}-${maxRpe}`,
                          );
                        }
                        targetDetailsStr = targetParts.join(' · ');
                      }

                      return (
                        <div className="flex items-center gap-2.5 text-xs font-semibold text-[color:var(--color-text-strong)] flex-wrap">
                          {block.title ? (
                            <span className="font-extrabold">{block.title}</span>
                          ) : null}
                          <span className="font-black text-[color:var(--color-text-strong)]">
                            {mainRepsStr}
                          </span>
                          {targetDetailsStr && (
                            <>
                              <div className="hidden sm:block h-6 w-[1px] bg-[color:var(--color-border-soft)] shrink-0 mx-0.5" />
                              <span className="text-[color:var(--color-text-muted)] font-medium">
                                {targetDetailsStr}
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:block h-6 w-[1px] bg-[color:var(--color-border-soft)] shrink-0" />
                    <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                      {block.distance} · {block.duration}
                    </span>

                    {/* ALWAYS RENDER EDIT PENCIL & TRASH BUTTONS */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleStartEdit(e, block)}
                        title="Editar bloque interactivo"
                        className="p-1.5 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] transition rounded-full hover:bg-[color:var(--color-surface-muted)]"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleRemoveBlock(e, block.id)}
                        title="Eliminar bloque"
                        className="p-1.5 text-red-500 hover:text-red-700 transition rounded-full hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Coach Note Callout Badge (Coaching Notation SIKU 1:1) */}
                {block.nota && (
                  <div className="mx-4 mb-3.5 flex items-start gap-2 rounded-xl bg-slate-100/90 border border-slate-200 p-2.5 px-3 text-xs text-slate-700">
                    <span className="font-extrabold text-slate-900 shrink-0 uppercase tracking-wide text-3xs rounded-md bg-slate-200 px-1.5 py-0.5">
                      Nota
                    </span>
                    <span className="font-semibold text-slate-700 leading-snug">{block.nota}</span>
                  </div>
                )}

                {/* Expanded Detailed Breakdown Box (Figma 1:1 Node 18895-25882) */}
                <div className="mx-4 mb-3.5 flex flex-col gap-2 rounded-2xl bg-[color:var(--color-surface-muted)]/70 p-3.5 px-4 border border-[color:var(--color-border-soft)] text-xs font-medium text-[color:var(--color-text-strong)]">
                  {(block.isMultiZone && block.multiZones && block.multiZones.length > 0) ||
                  (block.zonesList && block.zonesList.length > 1) ? (
                    <div className="flex flex-col gap-2 divide-y divide-[color:var(--color-border-soft)]/60">
                      {(block.multiZones && block.multiZones.length > 0
                        ? block.multiZones
                        : block.zonesList!.map((z, i) => ({
                            zone: z.code,
                            zoneColor: z.color,
                            label: `Tramo ${z.code}`,
                            reps: block.repsPorSerie || `${block.numSeries || '1'}×`,
                            dist: block.distance,
                            time: block.duration,
                            pace: block.pace,
                            hr: 'FC 140-176',
                            rest: block.recuperacion || 'desc 30 s',
                            rpe: `RPE ${5 + i}`,
                            pct: `${Math.round(100 / block.zonesList!.length)}%`,
                          }))
                      ).map((mz, idx) => {
                        const zInfo = getZoneColorInfo(mz.zone);
                        const isOnyxText = mz.zone === 'Z1' || mz.zone === 'Z2' || mz.zone === 'Z3';

                        return (
                          <div
                            key={idx}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(block.id);
                              setEditForm(JSON.parse(JSON.stringify(block)));
                              setEditingSubZoneIdx(idx);
                            }}
                            title={`Hacer clic para editar el tramo ${mz.zone} (${mz.reps})`}
                            className={`group/row flex items-center justify-between gap-3 cursor-pointer hover:bg-[color:var(--color-surface)] p-1.5 rounded-xl transition ${
                              idx === 0 ? '' : 'pt-2'
                            }`}
                          >
                            <div className="flex items-center gap-2 flex-wrap text-xs">
                              <span
                                className={`rounded-md ${mz.zoneColor || zInfo.bgClass} ${
                                  isOnyxText
                                    ? 'text-[color:var(--color-text-strong)]'
                                    : 'text-white'
                                } px-2 py-0.5 text-xs font-black uppercase shadow-2xs shrink-0`}
                              >
                                {mz.zone}
                              </span>
                              <span className="font-black text-[color:var(--color-text-strong)]">
                                {mz.reps}
                              </span>
                              {mz.dist && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.dist}
                                  </span>
                                </>
                              )}
                              {mz.time && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.time}
                                  </span>
                                </>
                              )}
                              {mz.pace && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.pace}
                                  </span>
                                </>
                              )}
                              {mz.hr && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.hr}
                                  </span>
                                </>
                              )}
                              {mz.rest && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.rest}
                                  </span>
                                </>
                              )}
                              {mz.rpe && (
                                <>
                                  <span className="text-[color:var(--color-text-faint)]">·</span>
                                  <span className="text-[color:var(--color-text-muted)]">
                                    {mz.rpe}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <Pencil
                                size={12}
                                className="opacity-0 group-hover/row:opacity-100 text-slate-400 hover:text-slate-700 transition"
                              />
                              <span className="text-right text-xs font-black text-[color:var(--color-text-strong)] shrink-0">
                                {mz.pct}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Single Zone Horizontal Row (Figma 1:1 Node 18895-25882) */
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`rounded-md ${
                            block.badgeColor || getZoneColorInfo(block.badgeText || 'Z3').bgClass
                          } ${
                            block.badgeText === 'Z1' ||
                            block.badgeText === 'Z2' ||
                            block.badgeText === 'Z3'
                              ? 'text-[color:var(--color-text-strong)]'
                              : 'text-white'
                          } px-2 py-0.5 text-xs font-black uppercase shadow-2xs shrink-0`}
                        >
                          {block.badgeText || 'Z3'}
                        </span>
                        <span className="font-black text-[color:var(--color-text-strong)]">
                          {block.numSeries || '5'}×{block.trabajoDist || '400m'}
                        </span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">
                          {block.distance || '2000 m'}
                        </span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">
                          {block.duration}
                        </span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">
                          {block.pace || "1'38/100m"}
                        </span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">FC 150-160</span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">
                          desc {block.recuperacion || '30 s'}
                        </span>
                        <span className="text-[color:var(--color-text-faint)]">·</span>
                        <span className="text-[color:var(--color-text-muted)]">RPE 6</span>
                      </div>

                      <span className="text-right text-xs font-black text-[color:var(--color-text-strong)] shrink-0">
                        100%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Bottom Manual Add Block fallback button (Figma Node 18879:29971) */}
          <Button
            eventId="planning.calendar.session_detail.create_session"
            variant="ghost"
            size="sm"
            onClick={handleAddNewBlock}
            className="w-full rounded-2xl border-2 border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 hover:bg-[color:var(--color-surface-muted)] p-3 text-xs font-extrabold text-[color:var(--color-text-strong)] flex items-center justify-center gap-2 transition uppercase"
          >
            <Plus size={16} /> Añadir bloque manual
          </Button>
        </div>
      </div>

      {/* Siku Bottom Generated Active Exercise OR Full Session Card (Compact Sleek Layout) */}
      <div className="group relative flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs transition hover:border-[color:var(--color-border-strong)]">
        {/* Row 1: Header Mode Badge, Title & Main Action Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] pb-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            {isFullSession ? (
              <span className="rounded-full bg-[color:var(--color-accent)] px-3 py-0.5 text-xs font-black text-[color:var(--color-text-strong)] uppercase tracking-wider flex items-center gap-1.5 shadow-2xs">
                <Sparkles size={13} /> SESIÓN COMPLETA SIKU
              </span>
            ) : (
              <span className="rounded-full bg-sky-500 px-3 py-0.5 text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 shadow-2xs">
                <Layers size={13} /> EJERCICIO INDIVIDUAL
              </span>
            )}
            <span className="text-sm font-black text-[color:var(--color-text-strong)] tracking-tight">
              {displayTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!isFullSession && (
              <button
                type="button"
                onClick={handleFullSessionView}
                className="text-xs font-bold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] underline transition cursor-pointer mr-1"
              >
                Ver sesión completa
              </button>
            )}

            <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-0.5 text-xs font-extrabold text-[color:var(--color-text-muted)]">
              {tssVal} TSS
            </span>

            <Button
              eventId="planning.calendar.session_detail.save_library"
              variant="primary"
              size="sm"
              onClick={handleSaveToLibrary}
              className={`rounded-full font-black border-0 shadow-2xs hover:opacity-90 flex items-center gap-1.5 px-4 py-1.5 text-xs uppercase transition !h-7.5 ${
                isFullSession
                  ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]'
                  : 'bg-sky-500 text-white'
              }`}
            >
              <Bookmark
                size={14}
                className={isFullSession ? 'fill-[color:var(--color-text-strong)]' : 'fill-white'}
              />{' '}
              {saveButtonLabel}
            </Button>
          </div>
        </div>

        {/* Row 2: Metrics Strip (Compact Horizontal Metrics) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <GripVertical
              size={15}
              className="text-[color:var(--color-text-faint)] cursor-grab shrink-0"
            />
            <div
              className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
              style={{ backgroundColor: sportColor }}
            >
              <SportGlyph name={sportName} size={18} />
            </div>

            <div className="flex items-center gap-3 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  DIST:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {displayDist}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  DUR:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {displayDuration}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  POT:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {potVal}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  FC:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {fcVal}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  %TSS:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {tssVal}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  SERIES:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {seriesVal}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  DESC:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {descVal}
                </span>
              </div>
              <div className="flex items-center gap-1.5 pl-3">
                <span className="text-3xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                  RPE:
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  {rpeVal}
                </span>
              </div>
            </div>
          </div>

          <ChevronDown size={16} className="text-[color:var(--color-text-faint)] cursor-pointer" />
        </div>

        {/* Row 3: Multi-Zone Progress Bar & Clickable Interactive Zone Pills */}
        <div className="flex flex-col gap-2 pt-0.5">
          <div className="flex items-center gap-3">
            <div className="flex h-2.5 w-64 overflow-hidden rounded-full bg-slate-100 shrink-0">
              {activeZonesList.map(
                (z: import('../session-detail-ui-types').MultiZoneItemDto, i: number) => {
                  const isSelected = selectedZoneIndex === i;
                  return (
                    <div
                      key={`${z.zone}-${i}`}
                      className={`h-full ${z.zoneColor} cursor-pointer hover:opacity-80 transition ${
                        isSelected
                          ? 'ring-2 ring-offset-1 ring-[color:var(--color-text-strong)] z-10'
                          : ''
                      }`}
                      style={{
                        width:
                          z.pct && z.pct.includes('%') ? z.pct : `${100 / activeZonesList.length}%`,
                      }}
                      title={`${z.zone}: Clic para ver información detallada`}
                      onClick={() => setSelectedZoneIndex((prev) => (prev === i ? null : i))}
                    />
                  );
                },
              )}
            </div>

            {/* CLICKABLE INTERACTIVE ZONE BADGES */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {activeZonesList.map(
                (z: import('../session-detail-ui-types').MultiZoneItemDto, i: number) => {
                  const isSelected = selectedZoneIndex === i;
                  const textColorClass = z.zoneColor.includes('text-')
                    ? ''
                    : z.zone === 'Z1' || z.zone === 'Z2' || z.zone === 'Z3'
                      ? 'text-[color:var(--color-text-strong)]'
                      : 'text-white';

                  return (
                    <button
                      key={`${z.zone}-${i}`}
                      type="button"
                      onClick={() => setSelectedZoneIndex((prev) => (prev === i ? null : i))}
                      title={`Haz clic para inspeccionar detalles de la zona ${z.zone}`}
                      className={`rounded-md ${z.zoneColor} ${textColorClass} px-2.5 py-0.5 text-xs font-black uppercase shadow-2xs cursor-pointer transition hover:scale-105 ${
                        isSelected
                          ? 'ring-2 ring-offset-1 ring-[color:var(--color-text-strong)] scale-105 z-10'
                          : 'opacity-90 hover:opacity-100'
                      }`}
                    >
                      {z.zone}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* INTERACTIVE ZONE DETAILS POPOVER BANNER FOR INDIVIDUAL CLICKED ITEM */}
          {selectedZoneIndex !== null &&
            activeZonesList[selectedZoneIndex] &&
            (() => {
              const item = activeZonesList[selectedZoneIndex];
              const zCode = item.zone || 'Z1';
              const zInfo = getZoneColorInfo(zCode);
              const isOnyxText = zCode === 'Z1' || zCode === 'Z2' || zCode === 'Z3';
              const meta = getZoneMeta(zCode);

              const repsStr = item.reps || '4×100m';
              const distStr = item.dist || '400 m';
              const timeStr = item.time || meta.duration || '6:40';
              const paceStr = item.pace || "1'40/100m";
              const hrStr = item.hr || 'FC 140-150';
              const restStr = item.rest
                ? item.rest.includes('desc')
                  ? item.rest
                  : `desc ${item.rest}`
                : 'desc 30 s';
              const rpeStr = item.rpe
                ? item.rpe.includes('RPE')
                  ? item.rpe
                  : `RPE ${item.rpe}`
                : 'RPE 5';
              const pctStr = item.pct || meta.pct;

              return (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-2.5 px-3 text-xs font-semibold text-[color:var(--color-text-strong)] animate-in fade-in-0 duration-200">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`rounded-md ${item.zoneColor || zInfo.bgClass} ${
                        isOnyxText ? 'text-[color:var(--color-text-strong)]' : 'text-white'
                      } px-2 py-0.5 text-xs font-black uppercase shadow-2xs shrink-0`}
                    >
                      {zCode}
                    </span>
                    <span className="font-black text-[color:var(--color-text-strong)]">
                      {repsStr}
                    </span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{distStr}</span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{timeStr}</span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{paceStr}</span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{hrStr}</span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{restStr}</span>
                    <span className="text-[color:var(--color-text-faint)]">·</span>
                    <span className="text-[color:var(--color-text-muted)]">{rpeStr}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-black text-[color:var(--color-text-strong)]">
                      {pctStr}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedZoneIndex(null)}
                      className="text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-1 rounded-full hover:bg-slate-200 shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              );
            })()}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)] rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2">
          Programar · sáb 8:00 (salida grupal)
        </span>
        <Button
          eventId="planning.calendar.session_detail.continue"
          variant="primary"
          size="md"
          className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black px-6 py-2.5 border border-[color:var(--color-accent-strong)] shadow-2xs hover:opacity-90 transition text-xs"
        >
          Continuar
        </Button>
      </div>
    </div>
  );
}
