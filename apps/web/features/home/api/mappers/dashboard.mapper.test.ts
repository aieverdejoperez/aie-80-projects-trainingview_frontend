// La banda de indicadores del inicio: los datos, no la pintura.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA BANDA ESTABA CONSTRUIDA ENTERA Y NO SE VEÍA NUNCA
//
// `HomeDashboardDto` declara `period` y `streak`, el contrato los tiene, este mapper los
// mapea y `KpiStrip` los pinta. Lo único que faltaba en toda la cadena era que el mock los
// mandara: sin `period` no se empuja `sessions_period`, y la vista sólo pinta la banda si
// esa clave existe. Cuatro piezas hechas y cero líneas en pantalla — el mismo modo de
// fallo que tuvieron los cinco ficheros de handlers de social sin registrar.
//
// Y con los datos delante aparecieron dos mentiras más:
//
//   · `delta: null` FIJO en los tres indicadores, teniendo `previousActivities`,
//     `previousCompletedActivities`, `previousDurationMinutes` y `previousDistanceMeters`
//     al lado. La flecha del Figma no se ha visto nunca.
//   · `progressPct: 0` en «Tiempo entrenado» y en «Racha actual». Un filete vacío no dice
//     «no hay objetivo», dice «vas por cero» — y en la racha decía eso encima de un «23
//     días» camino del récord.

import { describe, expect, it } from 'vitest';

import { conDatos, primerDia } from '../mocks/dashboard.handlers';
import { mapHomeDashboard } from './dashboard.mapper';

type DtoDelHome = Parameters<typeof mapHomeDashboard>[0];
const mapea = (cuerpo: unknown) => mapHomeDashboard(cuerpo as DtoDelHome);
const indicador = (cuerpo: unknown, clave: string) =>
  mapea(cuerpo).stats.find((s) => s.key === clave);

describe('la banda de indicadores', () => {
  it('el mock SÍ manda periodo y racha: sin eso la banda no se pinta', () => {
    // Es la prueba de que el dato llega, que es lo que faltaba. La vista exige
    // `sessions_period` para pintar la banda entera.
    const claves = mapea(conDatos()).stats.map((s) => s.key);
    expect(claves).toContain('sessions_period');
    expect(claves).toContain('duration_period');
    expect(claves).toContain('streak');
  });

  it('CONTROL · sin `period` no hay indicadores de sesiones ni de tiempo', () => {
    // Sin este caso, un mapper que empujara las tres claves pase lo que pase pasaría la
    // prueba anterior. Y es el estado en el que estaba el mock: éste es el fallo.
    const { period, ...sinPeriodo } = conDatos();
    const claves = mapea(sinPeriodo).stats.map((s) => s.key);

    expect(claves).not.toContain('sessions_period');
    expect(claves).not.toContain('duration_period');
    // La racha no depende del periodo y sigue.
    expect(claves).toContain('streak');
  });

  describe('la variación se calcula contra el periodo anterior', () => {
    it('en sesiones va en unidades: 14 completadas frente a 11', () => {
      const s = indicador(conDatos(), 'sessions_period');
      expect(s?.delta).toBe('+3');
      expect(s?.deltaTone).toBe('up');
    });

    it('en tiempo va en porcentaje: 763 minutos frente a 690', () => {
      const s = indicador(conDatos(), 'duration_period');
      expect(s?.delta).toBe('+11 %');
      expect(s?.deltaTone).toBe('up');
    });

    it('CONTROL · bajar sale con signo menos y tono `down`', () => {
      // Sin esto, un cálculo que devolviera siempre «+algo» pasaría las dos de arriba.
      const cuerpo = conDatos();
      const s = indicador(
        {
          ...cuerpo,
          period: { ...cuerpo.period, previousCompletedActivities: 20 },
        },
        'sessions_period',
      );
      expect(s?.delta).toBe('−6');
      expect(s?.deltaTone).toBe('down');
    });

    it('sin periodo anterior NO se inventa una variación', () => {
      // `undefined` no es cero: la primera semana de alguien no es «has bajado un 100 %».
      const cuerpo = conDatos();
      const { previousCompletedActivities, ...periodoSinAnterior } = cuerpo.period;
      const s = indicador({ ...cuerpo, period: periodoSinAnterior }, 'sessions_period');
      expect(s?.delta).toBeNull();
    });

    it('con anterior CERO no se pinta un porcentaje: sería dividir entre cero', () => {
      const cuerpo = conDatos();
      const s = indicador(
        { ...cuerpo, period: { ...cuerpo.period, previousDurationMinutes: 0 } },
        'duration_period',
      );
      expect(s?.delta).toBeNull();
    });

    it('sin cambio se DICE que no hay cambio, no se calla', () => {
      const cuerpo = conDatos();
      const s = indicador(
        {
          ...cuerpo,
          period: { ...cuerpo.period, previousCompletedActivities: 14 },
        },
        'sessions_period',
      );
      expect(s?.delta).toBe('=');
      expect(s?.deltaTone).toBe('neutral');
    });
  });

  describe('las barras miden contra algo, o no se pintan', () => {
    it('la racha mide contra el récord: 23 de 34 es 68 %', () => {
      const s = indicador(conDatos(), 'streak');
      expect(s?.progressPct).toBe(68);
      expect(s?.caption).toBe('Récord 34 días · 68%');
    });

    it('CONTROL · sin récord NO hay barra, y no una barra a cero', () => {
      // Ésta es la que importa: `progressPct: 0` pinta un filete vacío que acusa de no
      // llevar racha a quien lleva veintitrés días.
      const cuerpo = conDatos();
      const s = indicador({ ...cuerpo, streak: { currentDays: 23, bestDays: 0 } }, 'streak');
      expect(s?.progressPct).toBeUndefined();
      expect(s?.caption).toBe('Sigue así');
    });

    it('«Tiempo entrenado» no lleva barra: el DTO no manda ningún objetivo de tiempo', () => {
      expect(indicador(conDatos(), 'duration_period')?.progressPct).toBeUndefined();
    });
  });

  it('el usuario del PRIMER DÍA no ve una banda de ceros', () => {
    // Su periodo existe pero está vacío, así que `0/0` — y la vista lo esconde por esa
    // misma razón. Aquí se comprueba que el mapper no se cae con todo a cero.
    const s = indicador(primerDia(), 'sessions_period');
    expect(s?.value).toBe('0/0');
    expect(s?.delta).toBe('=');
  });
});
