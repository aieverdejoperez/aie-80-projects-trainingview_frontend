// La sesión de hoy: el plan, la estructura y el deporte que NO se inventa.
//
// ─────────────────────────────────────────────────────────────────────────────
// TRES COSAS QUE SE LEÍAN COMO ÉXITO
//
//   · La caja «Estructura» salía VACÍA. `HomeActivityPlanDto` declara `description`,
//     `intensity`, `distanceKm` y `zones`; el contrato tiene `structure`,
//     `structureLabel` y `structureSublabel`; la vista los pinta. Lo único que faltaba era
//     que el mock mandara `plan`. Tercera pieza construida entera contra un dato ausente.
//   · `sport: act.sportDisciplineId || "swimming"`. Sin disciplina, la tarjeta enseñaba
//     «Natación en piscina» —chip, color y pictograma— a quien no había mandado ningún
//     deporte. Es lo primero que se lee de la sesión de hoy.
//   · `structure` metía los MINUTOS topados a 100 donde el contrato pide «alturas
//     relativas 0–100». Una zona de 120 min y una de 100 se pintaban iguales, y una sesión
//     entera por debajo de 100 minutos salía aplastada contra el suelo.
//
// Y el pie decía «Estructura de sesión» FIJO: el mismo rótulo para una pirámide de 8×200
// que para unas series de fuerza, teniendo `plan.description` en el DTO.

import { describe, expect, it } from 'vitest';

import { conDatos } from '../mocks/dashboard.handlers';
import { mapHomeDashboard } from './dashboard.mapper';

type DtoDelHome = Parameters<typeof mapHomeDashboard>[0];
const sesion = (cuerpo: unknown) => mapHomeDashboard(cuerpo as DtoDelHome).todaySession;

/** El mismo cuerpo, con la actividad de hoy retocada. */
function conActividad(cambios: Record<string, unknown>) {
  const cuerpo = conDatos();
  const [primera, ...resto] = cuerpo.todayActivities;
  return { ...cuerpo, todayActivities: [{ ...primera, ...cambios }, ...resto] };
}

describe('la sesión de hoy', () => {
  describe('el gráfico de estructura', () => {
    it('sale del reparto por zona del plan', () => {
      // 12, 18, 9, 4 y 2 minutos: la más larga es Z2, que va al 100 %.
      expect(sesion(conDatos())?.structure).toEqual([67, 100, 50, 22, 11]);
    });

    it('CONTROL · la altura es RELATIVA, no los minutos', () => {
      // Ésta es la que importa. Con `Math.min(100, z.minutes)` estos dos salían 100 y 100;
      // relativizando salen 100 y 50, que es lo que el gráfico tiene que enseñar.
      const s = sesion(
        conActividad({
          plan: {
            durationMinutes: 180,
            zones: [
              { zone: 'Z1', minutes: 120, distanceKm: 1 },
              { zone: 'Z2', minutes: 60, distanceKm: 1 },
            ],
          },
        }),
      );
      expect(s?.structure).toEqual([100, 50]);
    });

    it('sin plan no hay gráfico, y no un gráfico de ceros', () => {
      const { plan, ...sinPlan } = conDatos().todayActivities[0] as Record<string, unknown>;
      const s = sesion({ ...conDatos(), todayActivities: [sinPlan] });
      expect(s?.structure).toEqual([]);
      expect(s?.structureLabel).toBe('');
      expect(s?.structureSublabel).toBeUndefined();
    });

    it('el pie lo escribe el plan, no el mapper', () => {
      const s = sesion(conDatos());
      expect(s?.structureLabel).toBe('8 × 200 m · pirámide');
      expect(s?.structureSublabel).toBe('Intensidad progresiva y descenso');
    });
  });

  describe('el deporte no se inventa', () => {
    it('sin disciplina, `sport` es null', () => {
      expect(sesion(conActividad({ sportDisciplineId: null }))?.sport).toBeNull();
    });

    it('CONTROL · con disciplina se pasa tal cual', () => {
      // Sin esto, un mapper que devolviera siempre `null` pasaría la prueba anterior.
      expect(sesion(conDatos())?.sport).toBe('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01');
    });
  });

  describe('las cifras', () => {
    it('el rango de zonas sale del plan', () => {
      const zonas = sesion(conDatos())?.metrics.find((m) => m.label === 'Zonas');
      expect(zonas?.value).toBe('Z1–Z5');
    });

    it('una sola zona no es un rango', () => {
      const s = sesion(
        conActividad({
          plan: {
            durationMinutes: 30,
            zones: [{ zone: 'Z2', minutes: 30, distanceKm: 1 }],
          },
        }),
      );
      expect(s?.metrics.find((m) => m.label === 'Zonas')?.value).toBe('Z2');
    });

    it('CONTROL · las zonas se ordenan por NÚMERO, no alfabéticamente', () => {
      // Con orden alfabético «Z10» iría entre «Z1» y «Z2» y el rango saldría «Z1–Z9».
      const s = sesion(
        conActividad({
          plan: {
            durationMinutes: 30,
            zones: [
              { zone: 'Z9', minutes: 10, distanceKm: 1 },
              { zone: 'Z10', minutes: 10, distanceKm: 1 },
              { zone: 'Z1', minutes: 10, distanceKm: 1 },
            ],
          },
        }),
      );
      expect(s?.metrics.find((m) => m.label === 'Zonas')?.value).toBe('Z1–Z10');
    });

    it('sin zonas no se pinta la cifra de zonas', () => {
      const s = sesion(conActividad({ plan: { durationMinutes: 30, zones: [] } }));
      expect(s?.metrics.find((m) => m.label === 'Zonas')).toBeUndefined();
      // La duración sigue: ésa viene de la actividad, no del plan.
      expect(s?.metrics.find((m) => m.label === 'Duración')?.value).toBe('45 min');
    });
  });
});
