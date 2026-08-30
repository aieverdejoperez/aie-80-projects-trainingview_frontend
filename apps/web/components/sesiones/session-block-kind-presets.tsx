// CMP-R012.C001-EDITOR-BlockKindPresets — catálogo de tipos de bloque.
//
// Vive en su propio fichero porque lo consumen DOS componentes que ya se importan entre
// sí (`session-structure-panel.tsx` → `session-block-card.tsx`, para pintar la lista de
// tarjetas): declararlo en cualquiera de los dos crearía un import circular.

import type { BlockKind } from '@/lib/data/session-editor-types';
import { CircleDashed, Coffee, Flame, ListChecks, Repeat2, StickyNote } from 'lucide-react';

/**
 * NINGUNO lleva color propio: la tarjeta se tiñe con el color del DEPORTE y distingue el
 * tipo por la opacidad del carril, así que un color aquí prometería algo que no se ve.
 * Lo que distingue un preset de otro es su icono y su nombre, en onyx y a 18 px.
 *
 * Van en dos grupos porque son dos cosas distintas: las tres FASES de una sesión, que es
 * lo que se usa el 90 % de las veces, y las tres piezas de ESTRUCTURA.
 */
export const KIND_PRESETS: ReadonlyArray<{
  id: BlockKind;
  label: string;
  hint: string;
  group: 'fase' | 'estructura';
  icon: React.ReactNode;
}> = [
  {
    id: 'warmup',
    label: 'Calentamiento',
    hint: 'Entrada en calor',
    group: 'fase',
    icon: <Flame className="h-[18px] w-[18px]" aria-hidden />,
  },
  {
    id: 'mainset',
    label: 'Bloque principal',
    hint: 'El trabajo del día',
    group: 'fase',
    icon: <ListChecks className="h-[18px] w-[18px]" aria-hidden />,
  },
  {
    id: 'cooldown',
    label: 'Vuelta a la calma',
    hint: 'Suave para cerrar',
    group: 'fase',
    icon: <CircleDashed className="h-[18px] w-[18px]" aria-hidden />,
  },
  {
    id: 'block',
    label: 'Serie repetida',
    hint: 'Un grupo que se repite N veces',
    group: 'estructura',
    icon: <Repeat2 className="h-[18px] w-[18px]" aria-hidden />,
  },
  {
    id: 'rest',
    label: 'Descanso',
    hint: 'Pausa entre bloques',
    group: 'estructura',
    icon: <Coffee className="h-[18px] w-[18px]" aria-hidden />,
  },
  {
    id: 'notes',
    label: 'Nota',
    hint: 'Indicación para el atleta',
    group: 'estructura',
    icon: <StickyNote className="h-[18px] w-[18px]" aria-hidden />,
  },
];

/**
 * Qué tipo nace por defecto al pulsar «Añadir bloque» sin elegir nada.
 *
 * Laurent, con el HTML delante: *«este bloque al apretar no debería salir las fases de
 * sesiones… debería salir directamente cómo hacer el bloque»*. Para que el clic vaya
 * DIRECTO a construir hace falta decidir el tipo por él, y la escalera obvia de una
 * sesión es la que ya nombran los tres presets de fase:
 *
 *   sin bloques → Calentamiento · sin principal → Bloque principal · sin calma → Vuelta a la calma
 *
 * A partir del cuarto vuelve a «Bloque principal», que es lo que se repite de verdad
 * (series, cambios de ritmo). Los seis tipos siguen estando: el desplegable del caret
 * los ofrece todos, y una vez creado el bloque su tipo se cambia desde su propio menú
 * («Cambiar tipo», en `session-block-card.tsx`) sin borrar nada.
 *
 * Es una escalera FIJA, no una heurística de uso: el rótulo del botón dice siempre qué
 * va a crear antes de pulsarlo, así que nunca sorprende.
 */
export function nextBlockKind(existingKinds: ReadonlyArray<BlockKind>): BlockKind {
  if (existingKinds.length === 0) return 'warmup';
  if (!existingKinds.includes('mainset')) return 'mainset';
  if (!existingKinds.includes('cooldown')) return 'cooldown';
  return 'mainset';
}

/** Rótulo corto de un tipo, para el propio botón de añadir. */
export function blockKindLabel(kind: BlockKind): string {
  return KIND_PRESETS.find((p) => p.id === kind)?.label ?? 'Bloque';
}
