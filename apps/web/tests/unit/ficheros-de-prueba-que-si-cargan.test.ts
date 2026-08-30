// Un fichero de prueba que no TRANSPILA no falla: desaparece.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTE GUARD HACE RUIDOSO
//
// Cuatro ficheros de prueba llevaban meses sin ejecutarse. La causa es una pareja de
// opciones de formato: `apps/web/biome.json` declara `trailingCommas: "all"` y
// `lineWidth: 100`, así que Biome parte
//     type X = typeof import("una/ruta/larga");
// en tres líneas y le añade una coma final:
//     type X = typeof import(
//       "una/ruta/larga",
//     );
// `tsc` lo acepta. **esbuild —el transformador de vitest— no**: «Expected "{" but found ")"».
// El fichero entero deja de coleccionarse.
//
// Y por eso nadie lo veía: en el recuento sale como «1 suite failed», no como pruebas rojas.
// Con la suite ya en rojo por otras cosas, una línea más de «failed» no llama la atención de
// nadie. Al arreglarlo aparecieron **73 pruebas** que nadie estaba ejecutando.
//
// Peor todavía: **es intermitente**. Con la caché de Vite caliente el fichero pasa; con la
// caché fría, falla. O sea, verde en local y rojo en CI.
//
// Un test unitario no puede protegerse a sí mismo de esto —si el fichero no transpila, su
// propio `describe` no corre—, así que el guard tiene que mirar el TEXTO de los demás.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = process.cwd();
const IGNORAR = new Set(['node_modules', '.next', 'dist', 'coverage', '.git']);

/**
 * Este mismo fichero se excluye del recorrido: su comentario de cabecera y la propia
 * expresión regular contienen el patrón que busca, así que se cazaría a sí mismo. Es la única
 * exclusión, y está aquí escrita: una lista de excepciones que crece en silencio deja de ser
 * un guard.
 */
const YO = 'ficheros-de-prueba-que-si-cargan.test.ts';

function ficherosTs(dir: string, acc: string[] = []): string[] {
  for (const nombre of readdirSync(dir)) {
    if (IGNORAR.has(nombre)) continue;
    const p = join(dir, nombre);
    if (statSync(p).isDirectory()) ficherosTs(p, acc);
    else if ((p.endsWith('.ts') || p.endsWith('.tsx')) && !p.endsWith(YO)) acc.push(p);
  }
  return acc;
}

/** `typeof import(` sin su cierre en la MISMA línea: la forma que esbuild rechaza. */
const PARTIDO = /typeof import\([^)]*$/;

describe('ningún fichero deja de transpilar por un `typeof import(` partido', () => {
  const todos = ficherosTs(RAIZ);

  it('hay ficheros que mirar (control del recorrido)', () => {
    // Sin esto, un `readdirSync` que fallara en silencio dejaría la lista vacía y el caso
    // de abajo pasaría sin haber mirado ni un fichero.
    expect(todos.length).toBeGreaterThan(500);
  });

  it('el patrón reconoce la forma rota (control del instrumento)', () => {
    expect('type X = typeof import(').toMatch(PARTIDO);
    expect('type X = typeof import("a/b");').not.toMatch(PARTIDO);
  });

  it('y no hay ninguno', () => {
    const rotos: string[] = [];
    for (const f of todos) {
      const lineas = readFileSync(f, 'utf8').split(/\r?\n/);
      lineas.forEach((l, i) => {
        if (PARTIDO.test(l)) rotos.push(`${f.slice(RAIZ.length + 1)}:${i + 1}`);
      });
    }
    expect(
      rotos,
      `Estos ficheros no transpilan con esbuild y sus pruebas NO se ejecutan. Junta el \`typeof import("…")\` en una línea, o usa \`import type * as X from "…"\`, que no depende del ancho de línea:\n${rotos.join('\n')}`,
    ).toEqual([]);
  });
});

describe('ninguna supresión de Biome cita una regla en el grupo equivocado', () => {
  // `biome-ignore lint/<grupo>/<regla>` con el grupo equivocado no es un aviso: es un error
  // de parse que tumba `biome check` sobre TODA la app. Y como el `pre-commit` lo corre sobre
  // todo el árbol y no sobre lo staged, **rechaza el commit de cualquiera**, aunque no haya
  // tocado ese fichero.
  //
  // OJO CON CÓMO SE COMPRUEBA, que la primera versión de esta prueba no servía: miraba que el
  // GRUPO existiera, y `performance` existe — lo que no existe es `noImgElement` DENTRO de
  // `performance`. El sabotaje pasó en verde y lo dijo. Hay que comprobar la PAREJA.
  //
  // La lista sólo cubre reglas MEDIDAS con `npx biome check` sobre una sonda por grupo. No
  // pretende ser el catálogo entero de Biome: cubre lo que ya nos ha mordido, y crece cuando
  // muerda otra cosa. Un guard que promete más de lo que mide es peor que no tenerlo.
  const GRUPO_MEDIDO: Record<string, string> = {
    // medido: `nursery` ACEPTA · performance/a11y/correctness/style/suspicious RECHAZAN
    noImgElement: 'nursery',
  };
  const SUPRESION = /biome-ignore\s+lint\/([a-z]+)\/(\w+)/g;

  it('el patrón encuentra una supresión cuando la hay (control)', () => {
    const m = [...'// biome-ignore lint/nursery/noImgElement: x'.matchAll(SUPRESION)];
    expect(m).toHaveLength(1);
    expect(m[0]?.[2]).toBe('noImgElement');
  });

  it('cada regla medida se cita en su grupo bueno', () => {
    const malas: string[] = [];
    for (const f of ficherosTs(RAIZ)) {
      const src = readFileSync(f, 'utf8');
      if (!src.includes('biome-ignore')) continue;
      for (const m of src.matchAll(SUPRESION)) {
        const grupo = m[1] ?? '';
        const regla = m[2] ?? '';
        const esperado = GRUPO_MEDIDO[regla];
        if (esperado && grupo !== esperado) {
          malas.push(
            `${f.slice(RAIZ.length + 1)} → lint/${grupo}/${regla} (va en lint/${esperado}/${regla})`,
          );
        }
      }
    }
    expect(
      malas,
      `Una regla en el grupo equivocado hace fallar biome check sobre toda la app, y con ella el pre-commit de TODO el mundo:\n${malas.join('\n')}`,
    ).toEqual([]);
  });
});
