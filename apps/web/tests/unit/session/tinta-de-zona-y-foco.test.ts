// Dos reglas que se rompieron solas y que ahora hacen ruido al romperse.
//
// ─────────────────────────────────────────────────────────────────────────────
// 1 · LA TINTA DE ZONA
//
// La pastilla de zona pinta tinta sobre el color SÓLIDO de la zona. Con onyx (#1a1c1d):
//   Z1 7,42 · Z2 8,01 · Z3 5,70 · Z4 4,54 · **Z5 2,89 — suspende AA**
// Z5 es morado; con blanco da 5,91.
//
// Lo peor no era el número: la respuesta correcta YA estaba escrita. `getZoneColorInfo()`
// devolvía `textClass: "text-white"` para Z5 desde siempre, y los tres sitios que dibujan la
// pastilla lo ignoraban porque pintan con `style={{ backgroundColor }}` y fijaban la tinta a
// mano en onyx. Dos fuentes de verdad para la misma decisión, y ganaba la equivocada.
//
// Se protege el CONTRASTE de la pareja, no el nombre del token: comprobar que «Z5 usa
// text-white» pasaría igual si alguien cambiara el morado por un amarillo.
//
// ─────────────────────────────────────────────────────────────────────────────
// 2 · EL FOCO NO ES UN RECUADRO DENTRO DE OTRO
//
// Norma de Laurent: el foco oscurece el borde del propio control, nunca dibuja un segundo
// rectángulo separado. `outline-offset` positivo y `ring-offset-*` son exactamente eso.
//
// Y había algo peor que la forma: el foco del árbol iba en `--color-primary` (1,18:1 sobre
// blanco) y el hover en `--color-primary-soft` (1,05:1). Invisibles. Incumplían 2.4.7 y
// 1.4.11 antes de que nadie tocara nada.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { getZoneColorInfo } from '@/shared/ui/primitives/zone-badge';

const RAIZ = process.cwd();
const THEME = readFileSync(join(RAIZ, 'app', 'theme.css'), 'utf8');

// ── medidor ──────────────────────────────────────────────────────────────────────────
function canal(v: number): number {
  const x = v / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}
function lum([r, g, b]: [number, number, number]): number {
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}
function contraste(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return ((hi as number) + 0.05) / ((lo as number) + 0.05);
}
function hexARgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const f =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  return [
    Number.parseInt(f.slice(0, 2), 16),
    Number.parseInt(f.slice(2, 4), 16),
    Number.parseInt(f.slice(4, 6), 16),
  ];
}

/** oklch(L C H) → sRGB. Los tokens de zona están en oklch en `theme.css`. */
function oklchARgb(L: number, C: number, Hdeg: number): [number, number, number] {
  const h = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const bb = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.291485548 * bb;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((v) => {
    const c = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(c * 255)));
  }) as [number, number, number];
}

/** Lee `--color-zone-N: oklch(72% 0.196 145);` del tema y lo pasa a sRGB. */
function colorDeZona(n: number): [number, number, number] {
  const m = THEME.match(
    new RegExp(`--color-zone-${n}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`),
  );
  if (!m) throw new Error(`--color-zone-${n} ya no está en theme.css como oklch`);
  return oklchARgb(Number(m[1]) / 100, Number(m[2]), Number(m[3]));
}

/**
 * `var(--color-on-zone-5)` → rgb, resolviendo el token contra `theme.css`.
 *
 * NO se copia el valor aquí: si alguien cambia el token, esta prueba tiene que enterarse.
 * Una cifra copiada a un segundo sitio miente en cuanto se mueve.
 */
function tintaARgb(ink: string): [number, number, number] {
  const nombre = ink.match(/var\(\s*(--[\w-]+)\s*\)/)?.[1];
  if (!nombre) throw new Error(`la tinta ya no es un token: ${ink}`);
  const linea = THEME.split(/\r?\n/).find((l) => l.trim().startsWith(`${nombre}:`));
  const valor = linea?.split(':')[1]?.trim().replace(';', '');
  if (!valor) {
    throw new Error(
      `${nombre} no está en theme.css como hex. Si se ha renombrado, actualiza esta prueba: no la borres.`,
    );
  }
  return hexARgb(valor);
}

const MINIMO = 4.5;

describe('el medidor (control del instrumento)', () => {
  it('distingue lo legible de lo ilegible', () => {
    expect(contraste(hexARgb('#ffffff'), hexARgb('#000000'))).toBeCloseTo(21, 0);
    // El caso real del fallo: onyx sobre el morado de Z5.
    expect(contraste(hexARgb('#1a1c1d'), hexARgb('#7f21fe'))).toBeLessThan(3);
  });

  it('el conversor de oklch da el morado que esperamos (control de la lectura)', () => {
    // Si el `match` fallara o el conversor devolviera cualquier cosa, todas las zonas
    // darían el mismo número y lo de abajo pasaría sin comprobar nada.
    const z5 = colorDeZona(5);
    const z1 = colorDeZona(1);
    expect(z5).not.toEqual(z1);
    // Morado: azul alto, verde bajo.
    expect(z5[2]).toBeGreaterThan(200);
    expect(z5[1]).toBeLessThan(100);
  });
});

describe('la tinta de cada zona SE LEE sobre su color', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    it(`Z${n}`, () => {
      const info = getZoneColorInfo(`Z${n}`);
      const razon = contraste(tintaARgb(info.ink), colorDeZona(n));
      expect(
        razon,
        `Z${n}: ${info.ink} sobre su color da ${razon.toFixed(2)}:1 y AA pide ${MINIMO}. No bajes el umbral: cambia la TINTA, nunca el relleno (regla del proyecto).`,
      ).toBeGreaterThanOrEqual(MINIMO);
    });
  }

  it('EL FALLO ERA REAL: con onyx en las cinco, Z5 suspendía', () => {
    // No prueba el arreglo — prueba que el fallo existía, con su cifra.
    const razon = contraste(hexARgb('#1a1c1d'), colorDeZona(5));
    expect(razon).toBeLessThan(MINIMO);
    expect(razon).toBeGreaterThan(2.5);
  });

  it('sólo Z5 cambia de tinta: las otras cuatro siguen en onyx', () => {
    // Si alguien «arreglara» esto poniendo blanco en las cinco, romperían Z1 (2,31) y
    // Z2 (2,14) sin enterarse. Este caso lo impide.
    for (const n of [1, 2, 3, 4]) {
      expect(getZoneColorInfo(`Z${n}`).ink, `Z${n}`).toBe(`var(--color-on-zone-${n})`);
      expect(tintaARgb(getZoneColorInfo(`Z${n}`).ink), `Z${n}`).toEqual(hexARgb('#1a1c1d'));
    }
    expect(tintaARgb(getZoneColorInfo('Z5').ink)).toEqual(hexARgb('#ffffff'));
  });
});

describe('el foco no dibuja un recuadro dentro de otro', () => {
  it('el `:focus-visible` global va pegado al control, sin separación', () => {
    const bloque = THEME.slice(THEME.indexOf(':focus-visible'));
    expect(bloque).toMatch(/outline-offset:\s*0/);
    expect(bloque).not.toMatch(/outline-offset:\s*[1-9]/);
  });

  it('el árbol de la sesión no usa lima como foco ni como pista de editable', () => {
    // `--color-primary-soft` da 1,05:1 sobre blanco y `--color-primary` 1,18:1: eran
    // invisibles, y además el lima está reservado a la acción principal de la pantalla.
    const arbol = readFileSync(
      join(RAIZ, 'components', 'sesiones', 'session-block-tree.tsx'),
      'utf8',
    );
    expect(arbol).not.toMatch(/hover:ring-\[color:var\(--color-primary-soft\)\]/);
    expect(arbol).not.toMatch(/focus-visible:ring-\[color:var\(--color-primary\)\]/);
  });

  it('y no queda ningún aro separado en la superficie del editor', () => {
    for (const f of [
      'session-block-tree.tsx',
      'session-block-card.tsx',
      'session-structure-panel.tsx',
      'session-node-create-form.tsx',
      'session-node-field-editors.tsx',
      'session-node-variant-editor.tsx',
    ]) {
      const src = readFileSync(join(RAIZ, 'components', 'sesiones', f), 'utf8');
      expect(src, f).not.toMatch(/ring-offset-[1-9]/);
      expect(src, f).not.toMatch(/outline-offset-[1-9]/);
    }
  });

  // CONTROL del patrón: tiene que casar con algo que SÍ está mal. Sin esto, una expresión
  // mal escrita no encontraría nada nunca y los tres casos de arriba pasarían mudos.
  it('el patrón detecta un aro separado cuando lo hay (control)', () => {
    const ejemplo = 'className="focus-visible:ring-2 ring-offset-2 outline-offset-4"';
    expect(ejemplo).toMatch(/ring-offset-[1-9]/);
    expect(ejemplo).toMatch(/outline-offset-[1-9]/);
  });
});
