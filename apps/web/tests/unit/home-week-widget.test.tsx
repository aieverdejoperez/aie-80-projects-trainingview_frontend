// «Esta semana» — los tres fallos del widget del home, medidos donde se ven.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// Los tres eran fallos SILENCIOSOS: compilaban, pasaban el esquema (o lo tumbaban solo
// cuando llegaban datos de verdad) y nadie los veía saltar.
//
//   1. `dashboard.mapper.ts` escribía `sportIcon: 'session'` FIJO para los siete días, y
//      `icon.tsx` mapea `session → Dumbbell`: la misma mancuerna siete veces, también en
//      los días sin sesión. El deporte del día SÍ viajaba en el DTO
//      (`week.days[].sportDisciplineIds`), solo que el mapper no lo pasaba.
//   2. El mapper metía MINUTOS en un campo declarado como porcentaje 0–100
//      (`Math.min(100, durationMinutes)`), y la vista forzaba `Math.max(10, …)` sobre un
//      denominador con suelo `1`. Resultado: 90 y 100 minutos daban la misma barra, y una
//      semana entera a cero pintaba siete barras al 10 % de la nada.
//   3. `planPct: dto.week.adherencePct || 0` tenía DOS defectos de golpe: el backend manda
//      un decimal de 1 decimal (1 de 3 sesiones → `33.3`) contra un esquema `.int()`, así
//      que el `.parse()` LANZA y cae el home entero en cuanto hay datos; y el `|| 0`
//      convertía en «0 % de cumplimiento» el `null` que el backend manda A PROPÓSITO para
//      decir «no había nada planificado».
//
// Cada test pasa por `HomeDashboardResponseSchema.parse()` a propósito: ese parse es
// justo lo que se caía, así que la prueba lo ejercita en vez de esquivarlo.

import { describe, expect, it, vi } from 'vitest';

import { HomeDashboardResponseSchema } from '@/features/home/api/contracts';
import { mapHomeDashboard } from '@/features/home/api/mappers/dashboard.mapper';
import { HomeView } from '@/features/home/components/home-view';

import { renderWithProviders } from '../shared/render';

// ─── Catálogo de mentira, con GUID de mentira ────────────────────────────────
// GUID inventados a propósito: el FE NO puede mapear por GUID (el catálogo de beta se
// cargó por CSV y no son predecibles). El encadenado real es
// disciplina.sportId → deporte.code → pictograma.
const DISCIPLINA_NATACION = '11111111-1111-1111-1111-111111111111';
const DISCIPLINA_RUNNING = '22222222-2222-2222-2222-222222222222';
const DEPORTE_NATACION = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const DEPORTE_RUNNING = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const DISCIPLINAS = [
  {
    id: DISCIPLINA_NATACION,
    sportId: DEPORTE_NATACION,
    code: 'natacion',
    name: 'Natación',
    isActive: true,
  },
  {
    id: DISCIPLINA_RUNNING,
    sportId: DEPORTE_RUNNING,
    code: 'running',
    name: 'Running',
    isActive: true,
  },
];

const DEPORTES = [
  {
    id: DEPORTE_NATACION,
    code: 'natacion',
    name: 'Natación',
    isActive: true,
    colorHex: '#00AEEF',
    type: 'Deportiva' as const,
  },
  {
    id: DEPORTE_RUNNING,
    code: 'running',
    name: 'Running',
    isActive: true,
    colorHex: '#FF6B00',
    type: 'Deportiva' as const,
  },
];

vi.mock('@/shared/sports-catalog/use-sports-catalog', () => ({
  SPORTS_CATALOG_QUERY_KEY: ['sports-catalog'],
  useSportsQuery: () => ({ data: DEPORTES }),
  useSportDisciplinesQuery: () => ({ data: DISCIPLINAS }),
  useCatalogExercisesQuery: () => ({ data: [] }),
}));

// ─── Fabricación del DTO ─────────────────────────────────────────────────────

const FECHA_REFERENCIA = '2026-08-24'; // lunes

interface DiaDeSemana {
  minutos?: number;
  completadas?: number;
  disciplinas?: string[];
}

/** Los siete días de la semana del 24/08/2026, con lo que le pases en cada uno. */
function semanaDto(dias: DiaDeSemana[], adherencePct: number | null | undefined) {
  return {
    user: { firstName: 'Ana', lastName: 'Ruiz', initials: 'AR' },
    referenceDate: FECHA_REFERENCIA,
    week: {
      completedActivities: dias.filter((d) => (d.completadas ?? 0) > 0).length,
      plannedActivities: dias.length,
      durationMinutes: dias.reduce((acc, d) => acc + (d.minutos ?? 0), 0),
      adherencePct,
      days: dias.map((d, i) => ({
        date: `2026-08-${String(24 + i).padStart(2, '0')}`,
        activities: d.disciplinas?.length ?? 0,
        plannedActivities: d.disciplinas?.length ?? 0,
        completedActivities: d.completadas ?? 0,
        durationMinutes: d.minutos ?? 0,
        distanceMeters: 0,
        sportDisciplineIds: d.disciplinas ?? [],
      })),
    },
  } as unknown as Parameters<typeof mapHomeDashboard>[0];
}

const SIETE_DIAS_VACIOS: DiaDeSemana[] = Array.from({ length: 7 }, () => ({}));

/**
 * DTO → mapper → **`.parse()` del contrato** → DOM.
 *
 * El `.parse()` no es decoración: es exactamente el paso que lanzaba con `33.3` y que se
 * llevaba por delante el home entero. Si vuelve a romperse, revienta aquí.
 */
function pintarHome(dto: Parameters<typeof mapHomeDashboard>[0]) {
  const dashboard = HomeDashboardResponseSchema.parse(mapHomeDashboard(dto));
  return renderWithProviders(
    <HomeView
      dashboard={dashboard}
      loading={false}
      onNewSession={() => undefined}
      onStartSession={() => undefined}
      onAthleteAction={() => undefined}
      onSendMessage={() => undefined}
    />,
  );
}

/** La fila de barras de volumen: es el único bloque con altura fija de 58 px. */
function filaDeVolumen(container: HTMLElement) {
  const fila = container.querySelector('div[class*="h-[58px]"]');
  if (!fila) throw new Error('no se ha encontrado la fila de volumen del widget');
  return fila;
}

/** Las barras REALMENTE pintadas (las únicas con `height` inline). */
function alturasDeBarra(container: HTMLElement): string[] {
  return Array.from(filaDeVolumen(container).querySelectorAll('span[style]')).map(
    (b) => (b as HTMLElement).style.height,
  );
}

/**
 * La tira de los siete días.
 *
 * Se busca por `data-component-id`, NO por una clase de maquetación. Estaba anclada en
 * `max-w-[420px]`, y al ajustar la tira al Figma —que la quiere a ancho completo— esa
 * clase desaparecio y los cuatro casos que la usan se cayeron con «no se ha encontrado la
 * rejilla». Una prueba que se rompe al cambiar un `max-w` no estaba comprobando la tira:
 * estaba comprobando una decision de estilo.
 */
function celdasDeDia(container: HTMLElement) {
  const tira = container.querySelector('[data-component-id="CMP-HOME-TiraSemana"]');
  if (!tira) throw new Error('no se ha encontrado la tira de los siete días');
  return Array.from(tira.children) as HTMLElement[];
}

// ─── BUG 3 · adherencePct ────────────────────────────────────────────────────

describe('mapHomeDashboard · cumplimiento semanal (planPct)', () => {
  it('redondea el decimal del backend: 33.3 → 33', () => {
    // 1 de 3 sesiones. `GetTrainingOverview.cs:147-150` redondea a 1 decimal, y el
    // contrato exige entero: sin `Math.round` aquí el `.parse()` lanza.
    const semana = mapHomeDashboard(semanaDto(SIETE_DIAS_VACIOS, 33.3)).week;

    expect(semana?.planPct).toBe(33);
    // Y el contrato lo acepta: esto es lo que se caía con el home entero detrás.
    expect(() =>
      HomeDashboardResponseSchema.parse(mapHomeDashboard(semanaDto(SIETE_DIAS_VACIOS, 33.3))),
    ).not.toThrow();
  });

  it('propaga el null del backend: sin plan NO es 0 % de cumplimiento', () => {
    // ⚠️ CASO DE CONTROL. Antes del arreglo el `|| 0` devolvía 0 aquí, así que este test
    // es el que tiene que ponerse rojo si alguien vuelve a colapsar `null` en `0`.
    const semana = mapHomeDashboard(semanaDto(SIETE_DIAS_VACIOS, null)).week;

    expect(semana?.planPct).toBeNull();
    expect(semana?.planPct).not.toBe(0);
  });

  it('sin planPct no se pinta ni el anillo ni el porcentaje', () => {
    const { container } = pintarHome(semanaDto(SIETE_DIAS_VACIOS, null));

    expect(container.textContent).not.toMatch(/0%\s*del plan/);
    expect(container.textContent).not.toMatch(/%\s*del plan/);
  });

  it('con planPct sí se pinta, y con el entero redondeado', () => {
    const { container } = pintarHome(semanaDto(SIETE_DIAS_VACIOS, 33.3));

    expect(container.textContent).toMatch(/33%\s*del plan/);
  });
});

// ─── BUG 2 · barras de volumen ───────────────────────────────────────────────

describe('WeekCard · barras de volumen', () => {
  it('una semana entera a cero no pinta NINGUNA barra', () => {
    const { container } = pintarHome(semanaDto(SIETE_DIAS_VACIOS, null));

    // Las siete celdas siguen ahí (la rejilla no se descuadra), pero vacías.
    expect(filaDeVolumen(container).children).toHaveLength(7);
    expect(alturasDeBarra(container)).toEqual([]);
  });

  it('60 / 30 / 0 minutos → 100 %, 50 % y la línea base', () => {
    const dias: DiaDeSemana[] = [
      { minutos: 60, completadas: 1, disciplinas: [DISCIPLINA_NATACION] },
      { minutos: 30, completadas: 1, disciplinas: [DISCIPLINA_RUNNING] },
      {},
      {},
      {},
      {},
      {},
    ];
    const { container } = pintarHome(semanaDto(dias, null));

    // Normalizado contra el PICO de la semana, sin suelo de 10 %.
    //
    // Los días de CERO ya no desaparecen: llevan la línea base de 6 px que dibuja el
    // nodo 19681:28559. Antes no se pintaba nada y el gráfico perdía el eje — con
    // cuatro días vacíos quedaban cuatro huecos y las barras flotando sin referencia
    // de dónde empiezan. El mínimo va en PÍXELES y no en porcentaje: en porcentaje, un
    // día de un minuto en una semana de doscientos se pintaría igual que uno de cero.
    //
    // Este caso se puso en rojo con ese cambio (PR #382) y no se vio, porque esta suite
    // vive en `tests/unit/` y se corrió `features/home`. De ahí el criterio: correr los
    // tests que TOCAN lo cambiado, no los que están cerca en el árbol.
    expect(alturasDeBarra(container)).toEqual([
      'max(6px, 100%)',
      'max(6px, 50%)',
      '6px',
      '6px',
      '6px',
      '6px',
      '6px',
    ]);
  });

  it('los minutos llegan crudos al contrato: 90 y 100 no son la misma barra', () => {
    // El techo `.max(100)` del contrato viejo aplastaba cualquier día largo, y el
    // `Math.min(100, …)` del mapper hacía indistinguibles 100, 120 y 180 minutos.
    const dias: DiaDeSemana[] = [{ minutos: 90 }, { minutos: 180 }, {}, {}, {}, {}, {}];
    const semana = HomeDashboardResponseSchema.parse(mapHomeDashboard(semanaDto(dias, null))).week;

    expect(semana?.volumeMinutes.slice(0, 2)).toEqual([90, 180]);
  });
});

// ─── BUG 1 · el icono de cada día ────────────────────────────────────────────

describe('WeekCard · icono de deporte por día', () => {
  it('un día sin sesión no lleva icono, y uno con sesión sí', () => {
    const dias: DiaDeSemana[] = [
      { minutos: 60, completadas: 1, disciplinas: [DISCIPLINA_NATACION] },
      {},
      {},
      {},
      {},
      {},
      {},
    ];
    const { container } = pintarHome(semanaDto(dias, null));
    const celdas = celdasDeDia(container);

    expect(celdas).toHaveLength(7);
    expect(celdas[0]?.querySelector('svg')).not.toBeNull();
    // Los seis restantes, limpios. Antes los siete llevaban la misma mancuerna.
    for (const celda of celdas.slice(1)) {
      expect(celda.querySelector('svg')).toBeNull();
    }
  });

  it('dos deportes distintos pintan pictogramas distintos', () => {
    const dias: DiaDeSemana[] = [
      { minutos: 60, completadas: 1, disciplinas: [DISCIPLINA_NATACION] },
      { minutos: 30, completadas: 1, disciplinas: [DISCIPLINA_RUNNING] },
      {},
      {},
      {},
      {},
      {},
    ];
    const { container } = pintarHome(semanaDto(dias, null));
    const celdas = celdasDeDia(container);

    const trazos = (celda: HTMLElement | undefined) =>
      Array.from(celda?.querySelectorAll('path') ?? [])
        .map((p) => p.getAttribute('d'))
        .join('|');

    expect(trazos(celdas[0])).not.toBe('');
    expect(trazos(celdas[1])).not.toBe('');
    // Si volviera un icono fijo para todos, estos dos serían idénticos.
    expect(trazos(celdas[0])).not.toBe(trazos(celdas[1]));
  });

  it('una disciplina que no está en el catálogo no pinta un icono cualquiera', () => {
    const dias: DiaDeSemana[] = [
      {
        minutos: 45,
        completadas: 1,
        disciplinas: ['99999999-9999-9999-9999-999999999999'],
      },
      {},
      {},
      {},
      {},
      {},
      {},
    ];
    const { container } = pintarHome(semanaDto(dias, null));

    // Sin pictograma reconocido no se dibuja NADA: nunca el glifo de otro deporte.
    expect(celdasDeDia(container)[0]?.querySelector('svg')).toBeNull();
  });
});

describe('«Esta semana» · la tira contra el Figma 19681:28509', () => {
  it('el icono de un dia HECHO va oscuro y el de uno pendiente, apagado', () => {
    // En el Figma el sabado lleva el corredor en GRIS y el lunes la mancuerna en negro:
    // la sesion planificada y la ya hecha no se pintan igual. Con los dos al mismo tono,
    // la tira no distingue lo hecho de lo pendiente — que es para lo que se mira.
    //
    // Se mira DENTRO de las celdas del strip, no en todo el contenedor: en la pagina hay
    // otros iconos con `--color-label` y buscando por todo el DOM este test pasaba
    // tambien SIN el arreglo (comprobado). Un verde asi no prueba nada.
    const dias: DiaDeSemana[] = [
      { disciplinas: [DISCIPLINA_RUNNING], completadas: 1, minutos: 45 }, // hecho
      { disciplinas: [DISCIPLINA_NATACION], completadas: 0, minutos: 40 }, // pendiente
      {},
      {},
      {},
      {},
      {},
    ];
    const celdas = celdasDeDia(pintarHome(semanaDto(dias, 50)).container);

    const claseDelGlifo = (celda: HTMLElement) =>
      celda.querySelector('svg')?.getAttribute('class') ?? '';

    // CONTROL: las dos primeras celdas TIENEN que llevar glifo. Sin esto, dos celdas
    // vacias darian dos cadenas vacias y las comparaciones de abajo pasarian solas.
    expect(claseDelGlifo(celdas[0])).not.toBe('');
    expect(claseDelGlifo(celdas[1])).not.toBe('');

    expect(claseDelGlifo(celdas[0])).toContain('--color-text-strong)]');
    expect(claseDelGlifo(celdas[1])).toContain('--color-label)]');
  });
});
