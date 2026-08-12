// GUARD: en `apps/web` no puede volver a existir una LISTA DE DEPORTES escrita a mano.
//
// Hermano de `sport-palette-tokens.test.ts`. Aquel impide que vuelva la paleta de colores
// de deporte en CSS; éste impide que vuelva la otra mitad del mismo defecto: la lista de
// deportes. Hasta 2026-07 el onboarding —la PRIMERA pantalla en la que un atleta toca el
// producto— ofrecía ocho deportes escritos a mano en `lib/onboarding/sports-catalog.ts`
// que no eran el catálogo: incluía `hiking` (inexistente), trataba `ciclismo-indoor` como
// modalidad de ciclismo cuando el catálogo lo sirve como deporte, y sus códigos estaban en
// inglés, de modo que contra beta solo `running` casaba. El usuario elegía deportes que
// después no iba a encontrar y no veía los que sí existen.
//
// El detector NO se reimplementa aquí: es `scripts/audit-catalog-literals.mjs`, el gate
// que `verify:all` y el pre-push ya ejecutan sobre TODA la app (`--scope=all`). Este test
// lo engancha a la suite acotado a `features/` + `shared/` —donde vive el onboarding— y
// añade lo que un script de auditoría no puede comprobar por sí mismo:
//
//   · que los archivos del onboarding NO están en `EXCEPCIONES_HEREDADAS` — reintroducir
//     la lista y silenciar el guard con una línea de excepción rompe este test;
//   · que el archivo cableado sigue borrado;
//   · que el detector caza de verdad una lista reintroducida (sonda en `features/`).
//
// POR QUÉ `--scope=new` Y NO `--scope=all`: el scope completo ya es un gate de CI y del
// pre-push, así que repetirlo aquí no protege nada nuevo; lo único que añadiría es que
// esta suite se pusiera roja por una lista escrita a mano en `components/` o `lib/`, que
// son otras pantallas y otro dueño. La regla del onboarding se vigila donde vive el
// onboarding; la de la app entera, en su gate.
//
// Decisión: `handbook/decisions/2026-07-006-dato-real-en-cuanto-el-endpoint-existe.md`.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

/** Raíz de la app: este archivo vive en `apps/web/shared/sports-catalog/`. */
const APP_ROOT = join(__dirname, '..', '..');
const AUDIT_SCRIPT = join(APP_ROOT, 'scripts', 'audit-catalog-literals.mjs');

/** Carpeta de la sonda: se crea y se borra dentro del propio test. */
const PROBE_DIR = join(APP_ROOT, 'features', '__catalog-guard-probe__');
const PROBE_FILE = join(PROBE_DIR, 'probe.ts');

/**
 * Margen amplio a propósito: estas dos pruebas lanzan un PROCESO node aparte que recorre
 * ~800 archivos, y corren en paralelo con el resto de la suite. Con el default de 5 s
 * fallaban por reloj, no por incumplimiento — un guard que falla en falso se acaba
 * desactivando, que es peor que no tenerlo.
 */
const AUDIT_TIMEOUT_MS = 120_000;

function runAudit(scope: 'new' | 'all') {
  return spawnSync(process.execPath, [AUDIT_SCRIPT, `--scope=${scope}`], {
    cwd: APP_ROOT,
    encoding: 'utf8',
  });
}

afterEach(() => {
  rmSync(PROBE_DIR, { recursive: true, force: true });
});

describe('apps/web no tiene una lista de deportes escrita a mano', () => {
  it(
    'el guard pasa sobre features/ y shared/, donde vive el onboarding',
    () => {
      const result = runAudit('new');
      expect(`${result.stdout}${result.stderr}`).toContain(
        'Sin listas de catálogo escritas a mano',
      );
      expect(result.status).toBe(0);
    },
    AUDIT_TIMEOUT_MS,
  );

  it('el onboarding no puede volver a la lista cableada, ni por la puerta de atrás', () => {
    const audit = readFileSync(AUDIT_SCRIPT, 'utf8');
    // La lista de excepciones heredadas SOLO puede encoger (lo dice su propia cabecera).
    // Que ninguna ruta del onboarding aparezca ahí es lo que impide reintroducir la lista
    // acompañada de la línea que la perdona.
    const excepciones = audit.slice(
      audit.indexOf('const EXCEPCIONES_HEREDADAS = ['),
      audit.indexOf('// ─────────────── VOCABULARIO DEL CATÁLOGO'),
    );
    for (const ruta of [
      'features/onboarding/',
      'lib/onboarding/',
      'lib/i18n/dictionaries/onboarding.ts',
    ]) {
      expect(excepciones).not.toContain(`'${ruta}`);
    }
  });

  it('el catálogo cableado del onboarding sigue borrado', () => {
    expect(existsSync(join(APP_ROOT, 'lib', 'onboarding', 'sports-catalog.ts'))).toBe(false);
    // El registry de ilustraciones sí sobrevive, pero fuera de `lib/onboarding/` y con un
    // nombre que dice lo que es: assets de icono, no deportes.
    expect(existsSync(join(APP_ROOT, 'lib', 'sport-icons', 'custom-icon-assets.ts'))).toBe(true);
  });

  it(
    'el guard sí caza una lista de deportes reintroducida en una feature',
    () => {
      mkdirSync(PROBE_DIR, { recursive: true });
      writeFileSync(
        PROBE_FILE,
        "export const SPORTS = ['swimming', 'cycling', 'running', 'trail'] as const;\n",
        'utf8',
      );

      const result = runAudit('new');
      expect(result.status).toBe(1);
      expect(`${result.stdout}${result.stderr}`).toContain('__catalog-guard-probe__/probe.ts');
    },
    AUDIT_TIMEOUT_MS,
  );
});
