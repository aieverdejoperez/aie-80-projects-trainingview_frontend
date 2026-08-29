// El saludo y la subcabecera del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// TRES COSAS QUE NO ERAN LO QUE DECÍAN
//
//   · El saludo estaba clavado en «Hola», y el contrato lleva documentado desde siempre
//     «Buenos días» / «Buenas tardes». A las once de la noche saludaba igual que a las
//     ocho de la mañana.
//   · La subcabecera ponía el NOMBRE de la temporada bajo un comentario que decía «Semana
//     de la temporada, si aplica»: el comentario describía una cosa y el código hacía otra.
//     El nombre ya sale dos veces en la pantalla; en qué semana vas, en ninguna.
//   · La cuenta de la semana estaba escrita DOS veces —para la subcabecera y para la
//     tarjeta— y dos copias acaban discrepando: basta con que una redondee y la otra
//     trunque para que la cabecera diga «Semana 8» y la tarjeta «Semana 9 de 16» a la vez.
//
// Y un cuarto que salió al medir, no al escribir: el saludo se calculaba con
// `referenceDate`, que es una FECHA de calendario. `new Date('2026-08-29')` es medianoche,
// así que `getHours()` daba siempre 0 y el saludo era «Buenas noches» a cualquier hora.
// Lo cazó el caso de control de la sonda; el de las 23:00 pasaba por bueno él solo.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { conDatos } from '../mocks/dashboard.handlers';
import { mapHomeDashboard, saludoPorLaHora } from './dashboard.mapper';

type DtoDelHome = Parameters<typeof mapHomeDashboard>[0];
const mapea = (cuerpo: unknown) => mapHomeDashboard(cuerpo as DtoDelHome);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('el saludo', () => {
  it('cambia con la hora del día', () => {
    const aLas = (h: number) => saludoPorLaHora(new Date(2026, 7, 29, h, 0, 0));
    expect(aLas(3)).toBe('Buenas noches');
    expect(aLas(9)).toBe('Buenos días');
    expect(aLas(17)).toBe('Buenas tardes');
    expect(aLas(23)).toBe('Buenas noches');
  });

  it('CONTROL · sale del RELOJ, no de `referenceDate`', () => {
    // Ésta es la que importa. `referenceDate` es «2026-08-29», o sea medianoche: con ella
    // el saludo era «Buenas noches» a las nueve de la mañana y nadie lo veía, porque a las
    // once de la noche acertaba por casualidad.
    vi.setSystemTime(new Date(2026, 7, 29, 9, 0, 0));
    expect(mapea(conDatos()).greeting.title).toContain('Buenos días');

    vi.setSystemTime(new Date(2026, 7, 29, 23, 0, 0));
    expect(mapea(conDatos()).greeting.title).toContain('Buenas noches');
  });
});

describe('la subcabecera', () => {
  it('dice en qué SEMANA de la temporada vas, no cómo se llama', () => {
    vi.setSystemTime(new Date(2026, 7, 29, 12, 0, 0));
    const etiqueta = mapea(conDatos()).greeting.dateLabel;

    expect(etiqueta).toMatch(/· Semana \d+ de la temporada$/);
    expect(etiqueta).not.toContain('Travesia de Menorca');
  });

  it('la semana de la subcabecera y la de la tarjeta son la MISMA', () => {
    // El fallo que esto impide no es que una esté mal: es que estén escritas dos veces.
    vi.setSystemTime(new Date(2026, 7, 29, 12, 0, 0));
    const d = mapea(conDatos());
    const enCabecera = d.greeting.dateLabel.match(/Semana (\d+)/)?.[1];
    const enTarjeta = d.season?.weekLabel.match(/Semana (\d+)/)?.[1];

    expect(enCabecera).toBeDefined();
    expect(enTarjeta).toBe(enCabecera);
  });

  it('CONTROL · sin temporada NO se inventa una semana', () => {
    // Sin esto, un mapper que escribiera «Semana 1» siempre pasaría las dos de arriba.
    vi.setSystemTime(new Date(2026, 7, 29, 12, 0, 0));
    const etiqueta = mapea({ ...conDatos(), activeSeason: null }).greeting.dateLabel;

    expect(etiqueta).not.toContain('Semana');
    // Y la fecha sigue: es lo que hay.
    expect(etiqueta).toContain('agosto');
  });

  it('una temporada sin fechas tampoco produce semana', () => {
    vi.setSystemTime(new Date(2026, 7, 29, 12, 0, 0));
    const cuerpo = conDatos();
    const sinFechas = {
      ...cuerpo.activeSeason,
      startDate: null,
      endDateExclusive: null,
    };
    expect(mapea({ ...cuerpo, activeSeason: sinFechas }).greeting.dateLabel).not.toContain(
      'Semana',
    );
  });
});
