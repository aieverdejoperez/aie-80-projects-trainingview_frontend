// GUARD: en `apps/web` no puede existir una paleta de deportes en CSS.
//
// El color de un deporte es DATO DEL BACKEND: vive en `sports_catalog.sports.color_hex`,
// se edita desde el back-office y llega al frontend en `colorHex`. Es la fuente de
// verdad única (ADR `2026-07-006-dato-real-en-cuanto-el-endpoint-existe`,
// `handbook/specs/00-vision/catalogos-seed.md` §1).
//
// Hasta 2026-07 convivía con ella una SEGUNDA paleta: ocho tokens `--color-sport-*` en
// `app/theme.css` escritos a mano, que la contradecían deporte por deporte —running
// verde en los tokens y naranja en el catálogo, ciclismo naranja frente a morado,
// gimnasio marrón frente a rojo— y que además nombraban dos deportes inexistentes
// (yoga, escalada). Una pantalla pintaba una cosa y la de al lado otra, sobre el mismo
// dato. Los tokens se retiraron; este guard existe para que no vuelvan.
//
// Qué prohíbe, en CUALQUIER archivo de `apps/web`:
//
//   · DECLARAR el token   → `--color-sport-loquesea: <valor>`
//   · CONSUMIRLO          → `var(--color-sport-loquesea)`
//
// Nombrarlo en prosa (un comentario que cuenta esta historia, por ejemplo) sí se
// permite: lo que reintroduce la paleta es declararla o pintarla, no mencionarla.
//
// Cómo se tiñe un deporte hoy: `sportColor()` / `sportColorFromHex()` de
// `@/shared/sports-catalog`. Sin color en el catálogo, o entidad que no resuelve →
// `NEUTRAL_SPORT_COLOR`; NUNCA el color de otro deporte. Y mientras el catálogo está en
// vuelo no se pinta neutro para repintar después: se deja sin color (ver
// `features/planning/programming/lib/sport-presentation.ts`).

import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Raíz de la app: este archivo vive en `apps/web/shared/sports-catalog/`. */
const APP_ROOT = join(__dirname, '..', '..');

/** Directorios sin código de producto: dependencias y salidas de build. */
const SKIPPED_DIRS = new Set([
  'node_modules',
  '.next',
  '.turbo',
  '.vercel',
  'coverage',
  'dist',
  'out',
  'storybook-static',
]);

/** Todo lo que puede llevar CSS dentro: fuentes, hojas de estilo, codemods y docs. */
const SCANNED_EXTENSIONS = /\.(?:tsx?|jsx?|mjs|cjs|css|s[ac]ss|html|md)$/;

/**
 * Declaración (`--color-sport-x: …`) o consumo (`var(--color-sport-x)`). No matchea la
 * mención en prosa (`--color-sport-*`, "los tokens --color-sport-running"), que es
 * documentación y no reintroduce nada.
 */
const SPORT_PALETTE_TOKEN = /var\(\s*--color-sport-|--color-sport-[a-z0-9-]*\s*:/i;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : sourceFiles(full);
    return SCANNED_EXTENSIONS.test(entry.name) ? [full] : [];
  });
}

describe('apps/web no tiene una paleta de deportes en CSS', () => {
  it('ningún archivo declara ni consume un token --color-sport-*', () => {
    const offenders = sourceFiles(APP_ROOT)
      // Este propio archivo escribe los dos patrones para poder prohibirlos.
      .filter((file) => file !== __filename)
      .filter((file) => SPORT_PALETTE_TOKEN.test(readFileSync(file, 'utf8')))
      .map((file) => relative(APP_ROOT, file).split(sep).join('/'));

    expect(offenders).toEqual([]);
  });

  it('el guard sí detecta un token reintroducido (declaración y consumo)', () => {
    expect(SPORT_PALETTE_TOKEN.test('  --color-sport-running: oklch(52% 0.16 142);')).toBe(true);
    expect(SPORT_PALETTE_TOKEN.test("color: 'var(--color-sport-cycling)'")).toBe(true);
    expect(SPORT_PALETTE_TOKEN.test('className="text-[color:var(--color-sport-trail)]"')).toBe(
      true,
    );
    // Mencionarlo en prosa no es reintroducirlo.
    expect(SPORT_PALETTE_TOKEN.test('// los tokens --color-sport-* se retiraron')).toBe(false);
  });

  it('barre de verdad la app entera, no un rincón', () => {
    const files = sourceFiles(APP_ROOT);
    // Si alguien rompe el walker (una ruta mal montada, un skip de más), esto lo caza
    // antes de que el guard pase en verde por no estar mirando nada.
    expect(files.length).toBeGreaterThan(500);
    expect(files.some((f) => f.endsWith(join('app', 'theme.css')))).toBe(true);
    expect(files.some((f) => f.includes(join('features', 'planning', 'programming')))).toBe(true);
    expect(files.some((f) => f.includes(join('lib', 'nav')))).toBe(true);
  });
});
