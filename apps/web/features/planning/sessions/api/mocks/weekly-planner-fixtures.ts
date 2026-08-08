// ⚠️ MAQUETA — NO es un mock de contrato, son datos escritos a mano.
//
// `LIBRARY_SPORTS` y `LIBRARY_ITEMS_BY_SPORT` alimentan HOY el panel "Biblioteca de
// Sesiones" del planificador: 4 deportes clavados y 12 sesiones inventadas, iguales para
// todos los atletas. No sale nada del backend y al arrastrar una a un día no se crea nada
// que sobreviva a un F5.
//
// Se queda así A PROPÓSITO hasta que exista el endpoint (decisión de Laurent, 2026-08-05).
// Qué tiene que ser, qué falta y las preguntas abiertas para backend (Carles):
// `docs/BACKEND_GAPS.md` § G10. Cuando llegue el dato, estas dos constantes SE BORRAN.

import type {
  WeeklyPlannerLibraryItemVM,
  WeeklyPlannerLibrarySportVM,
  WeeklyPlannerSessionItemVM,
} from '../../components/weekly-planner-view-props';
import sportsCatalog from '@/shared/sports-catalog/fixtures/sports.json';

export const DEFAULT_FIGMA_SESSIONS: WeeklyPlannerSessionItemVM[] = [
  {
    id: 'sess-lun-1',
    title: '5×400 · Z2',
    time: '07:00',
    detail: '45 min · 58 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 0,
    sportId: 'swimming',
    tss: 58,
  },
  {
    id: 'sess-mar-1',
    title: '6×800 · Z4',
    time: '08:00',
    detail: '50 min · 72 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 1,
    sportId: 'running',
    tss: 72,
  },
  {
    id: 'sess-mie-1',
    title: '5×20 · Z2',
    time: '18:00',
    detail: '40 min · 35 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 2,
    sportId: 'strength',
    tss: 35,
  },
  {
    id: 'sess-vie-1',
    title: '500 · Z2',
    time: '07:00',
    detail: '90 min · 120 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 4,
    sportId: 'cycling',
    tss: 120,
  },
  {
    id: 'sess-sab-1',
    title: '2×1000 · Z3',
    time: '09:00',
    detail: '40 min · 42 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 5,
    sportId: 'swimming',
    tss: 42,
  },
  {
    id: 'sess-sab-2',
    title: '4×12 · Z2',
    time: '11:00',
    detail: '30 min · 53 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 5,
    sportId: 'strength',
    tss: 53,
  },
  {
    id: 'sess-sab-3',
    title: '4×12 · Z2',
    time: '12:00',
    detail: '30 min · 53 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 5,
    sportId: 'strength',
    tss: 53,
  },
  {
    id: 'sess-dom-1',
    title: '12 km · Z2',
    time: '08:30',
    detail: '75 min · 78 TSS',
    statusLabel: 'Confirmada',
    dayIndex: 6,
    sportId: 'running',
    tss: 78,
  },
];

export const DEFAULT_DAY_TSS = [58, 72, 35, undefined, 120, 95, 78];

// SDD Constraint: La biblioteca de sesiones solo debe mostrar tipos de sesiones 'Deportivas'
// (excluyendo 'Fuerza', 'Descanso', etc. que son 'Generica').
// Al ser un mock (hasta que exista la API real), derivamos la lista directamente del catálogo
// de deportes filtrando dinámicamente por la propiedad `type`.
export const LIBRARY_SPORTS: WeeklyPlannerLibrarySportVM[] = sportsCatalog
  .filter((s: any) => !s.type || s.type === 'Deportiva')
  .map((s: any) => ({
    id: `lib-${s.code}`,
    label: s.name,
    sportId: s.code,
  }));

export const LIBRARY_ITEMS_BY_SPORT: Record<string, WeeklyPlannerLibraryItemVM[]> = {
  swimming: [
    {
      id: 'lib-s1',
      title: 'Umbral en natación',
      detail: '50 min · 2000m Z1-Z2',
      sportId: 'swimming',
    },
    {
      id: 'lib-s2',
      title: 'Técnica y drills',
      detail: '40 min · 400m Z2',
      sportId: 'swimming',
    },
    {
      id: 'lib-s3',
      title: 'Series 5×400',
      detail: '45 min · 200m Z2 - Z3',
      sportId: 'swimming',
    },
  ],
  running: [
    {
      id: 'lib-r1',
      title: 'Rodaje suave Z2',
      detail: '45 min · 8 km Z1-Z2',
      sportId: 'running',
    },
    {
      id: 'lib-r2',
      title: 'Técnica de carrera',
      detail: '40 min · 5 km Z2',
      sportId: 'running',
    },
    {
      id: 'lib-r3',
      title: 'Series 6×800m',
      detail: '50 min · 10 km Z4',
      sportId: 'running',
    },
  ],
  cycling: [
    {
      id: 'lib-c1',
      title: 'Rodaje de base',
      detail: '90 min · 50 km Z2',
      sportId: 'cycling',
    },
    {
      id: 'lib-c2',
      title: 'Fuerza en subida',
      detail: '60 min · 30 km Z3',
      sportId: 'cycling',
    },
    {
      id: 'lib-c3',
      title: 'Intervalos FTP',
      detail: '60 min · 4×8 min Z4',
      sportId: 'cycling',
    },
  ],
  strength: [
    {
      id: 'lib-f1',
      title: 'Fuerza máxima',
      detail: '45 min · Full body Z2',
      sportId: 'strength',
    },
    {
      id: 'lib-f2',
      title: 'Core y estabilidad',
      detail: '30 min · Abdomen Z1',
      sportId: 'strength',
    },
    {
      id: 'lib-f3',
      title: 'Potencia de piernas',
      detail: '40 min · Pliometría Z3',
      sportId: 'strength',
    },
  ],
};
