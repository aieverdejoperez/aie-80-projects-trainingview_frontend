// El campo de tiempo AVISA en vez de tragarse lo que sea.
//
// Laurent, con el editor delante: «error al introducir en el tiempo letras, o si ponen solo
// números que avise que falta indicar tiempo con comillas».
//
// El fallo era mudo: el descanso era una caja de texto a pelo, sin validar. Escribías
// `treinta` y se
// guardaba «treinta»; escribías `30` y se guardaba «30» sin unidad, y el árbol pintaba `d./30`
// — que no dice si son 30 segundos o 30 minutos. Ninguna prueba, ningún tipo y ninguna pantalla
// se enteraban: el dato viajaba roto hasta el atleta.
//
// Lo que se protege aquí es la INTERPRETACIÓN, no la forma del mensaje: que `30` acabe siendo
// 30 segundos y que `treinta` no acabe siendo nada.

import { describe, expect, it } from 'vitest';

import {
  formatearSegundos,
  interpretarDuracion,
  necesitaNormalizar,
} from '@/shared/session-format/duracion';

describe('interpretarDuracion · lo que el entrenador teclea', () => {
  it('una cifra sola son SEGUNDOS, y se le pone la unidad', () => {
    // El caso exacto que pidió Laurent.
    const r = interpretarDuracion('30');
    expect(r).toEqual({ estado: 'ok', valor: "30''", segundos: 30 });
  });

  it('pasando del minuto, se normaliza a minutos y segundos', () => {
    expect(interpretarDuracion('90')).toEqual({
      estado: 'ok',
      valor: "1'30''",
      segundos: 90,
    });
    expect(interpretarDuracion('60')).toEqual({
      estado: 'ok',
      valor: "1'",
      segundos: 60,
    });
  });

  it('acepta las tres formas de escribir un minuto y medio', () => {
    for (const escrito of ["1'30''", "1'30", '1:30', '1.30']) {
      expect(interpretarDuracion(escrito), escrito).toEqual({
        estado: 'ok',
        valor: "1'30''",
        segundos: 90,
      });
    }
  });

  it('las comillas solas también valen', () => {
    expect(interpretarDuracion("45''")).toEqual({
      estado: 'ok',
      valor: "45''",
      segundos: 45,
    });
    expect(interpretarDuracion("1'")).toEqual({
      estado: 'ok',
      valor: "1'",
      segundos: 60,
    });
  });

  it('LETRAS: se rechaza y el motivo dice qué escribir', () => {
    const r = interpretarDuracion('treinta');
    expect(r.estado).toBe('error');
    if (r.estado === 'error') {
      // No se comprueba el texto literal —eso ataría la prueba a la redacción— sino que
      // el motivo ENSEÑA la forma correcta, que es para lo que sirve.
      expect(r.motivo).toMatch(/30''|1'/);
    }
  });

  it('una unidad pegada tampoco cuela (30s, 2min)', () => {
    expect(interpretarDuracion('30s').estado).toBe('error');
    expect(interpretarDuracion('2min').estado).toBe('error');
  });

  it('cero, negativo y disparates se rechazan', () => {
    expect(interpretarDuracion('0').estado).toBe('error');
    expect(interpretarDuracion('-5').estado).toBe('error');
    expect(interpretarDuracion("1'75''").estado).toBe('error'); // 75 segundos no existen
    expect(interpretarDuracion('999999').estado).toBe('error'); // pasa de un día
  });

  it('vacío NO es un error: significa «sin descanso»', () => {
    // Importa: si vacío diera error, el campo saldría en rojo nada más abrir el formulario,
    // y el descanso es opcional.
    expect(interpretarDuracion('').estado).toBe('vacio');
    expect(interpretarDuracion('   ').estado).toBe('vacio');
  });

  // CONTROL DEL INSTRUMENTO. Sin esto, un `interpretarDuracion` que devolviera siempre
  // `{estado:'ok'}` haría pasar la mitad de arriba, y uno que devolviera siempre `error`
  // haría pasar la otra mitad. Aquí se exige que DISTINGA.
  it('el intérprete distingue: lo válido pasa y lo inválido no (control)', () => {
    const validos = ['30', "1'", "1'30''", "45''", '2:05'];
    const invalidos = ['treinta', 'abc', '0', '', '30s'];
    expect(validos.every((v) => interpretarDuracion(v).estado === 'ok')).toBe(true);
    expect(invalidos.every((v) => interpretarDuracion(v).estado === 'ok')).toBe(false);
    // Y que no los mande todos al mismo saco:
    const estados = new Set([...validos, ...invalidos].map((v) => interpretarDuracion(v).estado));
    expect(estados.size).toBeGreaterThan(1);
  });
});

describe('formatearSegundos', () => {
  it('elige la forma corta que toca', () => {
    expect(formatearSegundos(45)).toBe("45''");
    expect(formatearSegundos(60)).toBe("1'");
    expect(formatearSegundos(95)).toBe("1'35''");
    expect(formatearSegundos(600)).toBe("10'");
  });

  it('ida y vuelta: lo que formateo lo vuelvo a leer igual', () => {
    for (const s of [1, 30, 59, 60, 61, 90, 599, 600, 3599]) {
      const texto = formatearSegundos(s);
      const vuelta = interpretarDuracion(texto);
      expect(vuelta, `${s} → ${texto}`).toEqual({
        estado: 'ok',
        valor: texto,
        segundos: s,
      });
    }
  });
});

describe('necesitaNormalizar · cuándo enseñar el aviso', () => {
  it('sólo cuando lo escrito NO es ya la forma final', () => {
    expect(necesitaNormalizar('30')).toBe(true); // se convierte en 30''
    expect(necesitaNormalizar('1:30')).toBe(true); // se convierte en 1'30''
    expect(necesitaNormalizar("30''")).toBe(false); // ya está bien: callarse
    expect(necesitaNormalizar("1'30''")).toBe(false);
  });

  it('con un error no pide normalizar nada', () => {
    expect(necesitaNormalizar('treinta')).toBe(false);
    expect(necesitaNormalizar('')).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Lo único de esta superficie que toca ENTRADA DE USUARIO son las tres expresiones
// regulares de `interpretarDuracion`. Una regex con retroceso catastrófico (ReDoS) sobre un
// campo de formulario cuelga la pestaña del entrenador con una cadena pegada, y es un fallo
// silencioso perfecto: pasa todas las pruebas normales y sólo aparece con una entrada rara.
//
// No se opina: se MIDE el peor caso. Y se mide con un control, porque un temporizador que
// devolviera siempre 0 haría pasar esto sin comprobar nada.
describe('el intérprete de tiempo aguanta entradas hostiles (ReDoS)', () => {
  const CASOS: ReadonlyArray<[string, string]> = [
    ['un millón de dígitos', '9'.repeat(1_000_000)],
    ['dígitos y comillas', `${'9'.repeat(200_000)}''`],
    ['alternancia de separadores', '1:'.repeat(100_000)],
    ['relleno de comillas', "'".repeat(500_000)],
    ['dígitos árabes', '٠١٢'.repeat(50_000)],
    ['nulos dentro', '30\u0000\u0000'],
  ];

  it('el medidor mide de verdad (control del instrumento)', () => {
    const t0 = performance.now();
    let x = 0;
    for (let i = 0; i < 3e7; i++) x += i;
    const ms = performance.now() - t0;
    expect(x).toBeGreaterThan(0);
    // Si esto diera ~0, el temporizador no estaría midiendo y los casos de abajo no
    // significarían nada.
    expect(ms).toBeGreaterThan(1);
  });

  it('un millón de espacios por delante NO es hostil: se recortan y queda «30»', () => {
    // Lo puse en la lista de hostiles y me lo cazó la propia prueba: `.trim()` lo deja en
    // «30», que es válido. La entrada es enorme, la respuesta correcta es aceptarla.
    const t0 = performance.now();
    const r = interpretarDuracion(`${' '.repeat(1_000_000)}30`);
    const ms = performance.now() - t0;
    expect(r).toEqual({ estado: 'ok', valor: "30''", segundos: 30 });
    expect(ms).toBeLessThan(250);
  });

  for (const [nombre, entrada] of CASOS) {
    it(`${nombre}: responde rápido y sin colgarse`, () => {
      const t0 = performance.now();
      const r = interpretarDuracion(entrada);
      const ms = performance.now() - t0;
      // Ninguna de estas entradas es una duración válida; lo que importa es que CONTESTE.
      expect(['error', 'vacio']).toContain(r.estado);
      expect(
        ms,
        `${nombre} tardó ${ms.toFixed(1)} ms — huele a retroceso catastrófico`,
      ).toBeLessThan(250);
    });
  }
});
