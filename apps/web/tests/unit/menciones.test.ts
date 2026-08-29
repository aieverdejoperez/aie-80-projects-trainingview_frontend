// Menciones en un comentario — Figma S12 (`19156:8134`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// Los cuatro fallos que tiene siempre un autocompletado de menciones, y que sólo se ven
// escribiendo despacio:
//
//   · La `@` de un correo abre el desplegable (`escribe a martin@ejemplo.com` → se abre).
//   · Una vez abierto, no se cierra nunca: se escribe la mención, se pone un espacio y
//     sigue ahí, porque nadie miró si había espacios después de la arroba.
//   · Escribir una SEGUNDA mención reabre la primera, porque se busca la arroba en todo el
//     texto en vez de sólo hasta el cursor.
//   · Al elegir a alguien, el cursor salta al final: mencionar en mitad de una frase te
//     expulsa de donde estabas.
//
// Los cuatro son silenciosos —compilan, no lanzan, y sólo se notan usándolo— así que van
// aquí uno a uno.

import { describe, expect, it } from 'vitest';

import {
  type Mencionable,
  consultaDeMencion,
  handleDesdeNombre,
  insertarMencion,
  sugerencias,
  trozosConMenciones,
} from '@/features/feed/components/menciones';

const GENTE: Mencionable[] = [
  { id: '1', nombre: 'Martí Verdejo', handle: 'martiverdejo' },
  { id: '2', nombre: 'Sergi Costa', handle: 'sergicosta' },
  { id: '3', nombre: 'Laura Pons', handle: 'laurapons' },
];

describe('handle a partir del nombre', () => {
  it('quita tildes, espacios y mayúsculas', () => {
    // «Martí Verdejo» → «@martiverdejo», que es exactamente lo que escribe el Figma.
    expect(handleDesdeNombre('Martí Verdejo')).toBe('martiverdejo');
    expect(handleDesdeNombre('Club Ciclista Palma')).toBe('clubciclistapalma');
  });
});

describe('cuándo se abre el desplegable', () => {
  it('con una arroba al principio de palabra', () => {
    expect(consultaDeMencion('@', 1)).toBe('');
    expect(consultaDeMencion('gracias @mar', 12)).toBe('mar');
  });

  it('NO con la arroba de un correo', () => {
    // `martin@ejemplo` no es una mención: la arroba tiene que abrir palabra.
    expect(consultaDeMencion('escribe a martin@ejemplo', 24)).toBeNull();
  });

  it('se CIERRA en cuanto hay un espacio después', () => {
    // Sin esto el desplegable se queda abierto para siempre tras la primera arroba.
    expect(consultaDeMencion('gracias @laurapons por tirar', 28)).toBeNull();
  });

  it('sólo mira HASTA el cursor: una segunda mención no reabre la primera', () => {
    const texto = 'gracias @laurapons y @ser por tirar';
    // El cursor tras «@ser» (posición 25). La consulta es «ser», no «laurapons…».
    expect(consultaDeMencion(texto, 25)).toBe('ser');
  });

  it('sin arroba, nada', () => {
    expect(consultaDeMencion('un comentario normal', 20)).toBeNull();
  });
});

describe('a quién se sugiere', () => {
  it('con la consulta vacía, todos', () => {
    expect(sugerencias(GENTE, '')).toHaveLength(3);
  });

  it('filtra por handle y por nombre, sin tildes', () => {
    expect(sugerencias(GENTE, 'mar').map((p) => p.handle)).toEqual(['martiverdejo']);
    // Por el nombre: «Marti» sin tilde tiene que encontrar a «Martí».
    expect(sugerencias(GENTE, 'verdejo').map((p) => p.handle)).toEqual(['martiverdejo']);
  });

  it('CONTROL · una consulta que no casa devuelve vacío', () => {
    // Sin esto, un filtro roto que devolviera siempre todo pasaría los dos casos de arriba.
    expect(sugerencias(GENTE, 'zzz')).toHaveLength(0);
  });
});

describe('insertar la mención', () => {
  it('sustituye lo tecleado y deja el cursor DETRÁS', () => {
    const r = insertarMencion('gracias @mar', 12, 'martiverdejo');
    expect(r.texto).toBe('gracias @martiverdejo ');
    expect(r.cursor).toBe(r.texto.length);
  });

  it('en mitad de una frase NO manda el cursor al final', () => {
    // El fallo que se nota de verdad: mencionar a alguien a media frase y perder el sitio.
    const texto = 'gracias @mar por tirar del grupo';
    const r = insertarMencion(texto, 12, 'martiverdejo');

    expect(r.texto).toBe('gracias @martiverdejo  por tirar del grupo');
    expect(r.cursor).toBeLessThan(r.texto.length);
    expect(r.texto.slice(0, r.cursor)).toBe('gracias @martiverdejo ');
  });
});

describe('pintar las menciones', () => {
  it('separa las menciones del resto del texto', () => {
    const trozos = trozosConMenciones('Gracias @laurapons y @sergicosta por tirar');
    const menciones = trozos.filter((t) => t.mencion).map((t) => t.texto);

    expect(menciones).toEqual(['@laurapons', '@sergicosta']);
    // Y el texto completo se conserva: no se pierde ni se duplica nada por el camino.
    expect(trozos.map((t) => t.texto).join('')).toBe('Gracias @laurapons y @sergicosta por tirar');
  });

  it('NO marca la arroba de un correo', () => {
    const trozos = trozosConMenciones('escríbeme a martin@ejemplo.com');
    expect(trozos.filter((t) => t.mencion)).toHaveLength(0);
  });

  it('CONTROL · un texto sin menciones sale entero y sin marcar', () => {
    const trozos = trozosConMenciones('un comentario normal');
    expect(trozos).toEqual([{ texto: 'un comentario normal', mencion: false }]);
  });
});
