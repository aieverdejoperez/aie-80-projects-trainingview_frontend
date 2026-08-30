// La barra de zonas de la tarjeta del día sale del DATO, no de tres anchos escritos a mano.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA HACE RUIDOSO
//
// La tarjeta pintaba esto, literal:
//     <span className="h-full w-1/3 bg-sky-500" />
//     <span className="h-full w-1/2 bg-emerald-400" />
//     <span className="h-full w-1/6 bg-amber-400" />
// Tres anchos fijos —que además suman 1,17, más que el total— y tres colores de Tailwind que
// ni siquiera son los tokens `--color-zone-N` del proyecto. **Idéntico para todas las
// sesiones**, tuvieran zonas o no.
//
// Laurent: «debería coger la info de esa actividad misma de donde esté programada de la base
// de datos; si no tiene zonas o tiempo no tiene que mostrar nada».
//
// Lo que se protege aquí es lo que hace inútil una barra falsa: que **dos sesiones distintas
// pinten barras distintas**. Una prueba que sólo comprobara «la barra existe» pasaría igual
// con los tres anchos inventados.

import { describe, expect, it } from 'vitest';

import type { ProgrammingEvent } from '@/features/planning/programming/api/contracts/programming-view.contract';
import {
  buildDayDetail,
  groupEventsByDay,
} from '@/features/planning/programming/lib/programming-derive';

const DIA = '2026-07-06';
const labels = { weekdayLabel: 'LUNES', longDateLabel: '6 de julio' };
const deporteGenerico = () => ({ sport: 'running', sportColor: '#2B9348' }) as never;

function evento(overrides: Partial<ProgrammingEvent> = {}): ProgrammingEvent {
  return {
    eventId: '8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b',
    userId: '11111111-1111-1111-1111-111111111111',
    seasonId: '2d580000-0000-4000-8000-000000000001',
    sportDisciplineId: 'd15c0000-0000-4000-8000-000000000001',
    sessionPlanId: null,
    sessionId: null,
    sessionResultId: null,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    scheduled: true,
    startAtUtc: '2026-07-06T07:00:00+00:00',
    endAtUtc: '2026-07-06T08:00:00+00:00',
    date: DIA,
    durationMin: 60,
    title: 'Rodaje suave Z2',
    status: 'planned',
    ...overrides,
  } as ProgrammingEvent;
}

function sesionesDe(...eventos: ProgrammingEvent[]) {
  return buildDayDetail(DIA, groupEventsByDay(eventos), labels, deporteGenerico).sessions;
}

describe('la barra de zonas sale de la sesión, no de tres anchos fijos', () => {
  it('una sesión CON zonas trae sus minutos y sus porcentajes reales', () => {
    const [sesion] = sesionesDe(
      evento({
        sessionPlan: {
          zones: [
            { zone: 'Z2', minutes: 30 },
            { zone: 'Z4', minutes: 10 },
          ],
        },
      } as Partial<ProgrammingEvent>),
    );

    expect(sesion?.zones).toHaveLength(2);
    expect(sesion?.zones?.map((z) => z.label)).toEqual(['Z2', 'Z4']);
    expect(sesion?.zones?.map((z) => z.minutes)).toEqual([30, 10]);
    // 30 de 40 y 10 de 40. Los anchos SUMAN 100, que es justo lo que no hacían los fijos.
    expect(sesion?.zones?.map((z) => Math.round(z.percent))).toEqual([75, 25]);
    expect(sesion?.zones?.reduce((a, z) => a + z.percent, 0)).toBeCloseTo(100, 5);
  });

  it('usa los tokens de zona del proyecto, no colores sueltos de Tailwind', () => {
    const [sesion] = sesionesDe(
      evento({
        sessionPlan: { zones: [{ zone: 'Z5', minutes: 5 }] },
      } as Partial<ProgrammingEvent>),
    );
    expect(sesion?.zones?.[0]?.colorVar).toBe('--color-zone-5');
  });

  // EL CONTROL QUE IMPORTA. Con los anchos fijos de antes, estas dos sesiones pintaban
  // EXACTAMENTE la misma barra. Si vuelven a salir iguales, el dato ha dejado de llegar.
  it('dos sesiones con repartos distintos pintan barras DISTINTAS', () => {
    const [suave] = sesionesDe(
      evento({
        eventId: 'a',
        sessionPlan: { zones: [{ zone: 'Z1', minutes: 60 }] },
      } as Partial<ProgrammingEvent>),
    );
    const [dura] = sesionesDe(
      evento({
        eventId: 'b',
        sessionPlan: {
          zones: [
            { zone: 'Z4', minutes: 20 },
            { zone: 'Z5', minutes: 40 },
          ],
        },
      } as Partial<ProgrammingEvent>),
    );

    expect(JSON.stringify(suave?.zones)).not.toBe(JSON.stringify(dura?.zones));
    expect(suave?.zones).toHaveLength(1);
    expect(dura?.zones).toHaveLength(2);
  });

  it('una sesión SIN zonas no trae barra que pintar', () => {
    const [sesion] = sesionesDe(evento());
    expect(sesion?.zones).toEqual([]);
  });

  it('zonas a cero minutos tampoco cuentan: nada de barra vacía de relleno', () => {
    const [sesion] = sesionesDe(
      evento({
        sessionPlan: { zones: [{ zone: 'Z2', minutes: 0 }] },
      } as Partial<ProgrammingEvent>),
    );
    expect(sesion?.zones).toEqual([]);
  });
});

describe('el rótulo de la sesión deja de enseñar el enum del backend', () => {
  it('dice el DEPORTE y la duración, no «ActivityScheduled»', () => {
    const [sesion] = sesionesDe(evento({ durationMin: 45 }));
    expect(sesion?.metaLabel).not.toContain('ActivityScheduled');
    expect(sesion?.metaLabel).toContain('45 min');
  });

  it('sin duración no escribe «0 min»', () => {
    const [sesion] = sesionesDe(evento({ durationMin: 0 }));
    expect(sesion?.metaLabel).not.toContain('0 min');
  });
});
