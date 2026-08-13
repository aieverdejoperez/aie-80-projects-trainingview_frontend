#!/usr/bin/env node
// snapshot-revert guard — detecta la forma exacta en que beta perdió trabajo el
// 2026-07-29: una rama resuelve conflictos RESTAURANDO una versión antigua del
// archivo entero en vez de integrar, y se lleva por delante commits ajenos que ya
// estaban en beta. Tres commits ("restore exact pristine workspace state") borraron
// así el botón de plantillas de planificación (PR #113) y el aviso de perfil
// incompleto (PR #116), entre otros. CI pasó en verde: nada de lo borrado tenía un
// test que lo cubriera desde donde se veía.
//
// Cómo lo detecta: si el archivo en la rama es BYTE A BYTE una versión ANTERIOR del
// mismo archivo en la base, no es un cambio — es una vuelta atrás. Comparar hashes
// de blob no tiene falsos positivos por refactor, formato ni mudanza de archivo.
//
// NO corre sobre las ramas de diseño ni bloquea a nadie al commitear: se ejecuta en
// el PR de integración, que es donde CLAUDE.md dice que la adaptación es nuestra.
//
// Uso:
//   SNAPSHOT_BASE=origin/beta node scripts/audit-snapshot-revert.mjs
//   SNAPSHOT_BASE=origin/beta SNAPSHOT_HEAD=origin/mi-rama node scripts/...
//
// Escape hatch: si la vuelta atrás es DELIBERADA, escribe `REVERT-OK` con el motivo,
// en el cuerpo del PR o en un mensaje de commit de la rama. El guard lo respeta.
//
// Exit 0 = limpio (o revert declarado) · 1 = revert silencioso · 2 = error de git.

import { execFileSync } from 'node:child_process';

const base = process.env.SNAPSHOT_BASE || 'origin/beta';
const head = process.env.SNAPSHOT_HEAD || 'HEAD';
// Cuántos commits de la base se miran hacia atrás por archivo. 400 cubre de sobra
// el ritmo del repo; más allá, una coincidencia ya no es una regresión reciente.
const DEPTH = Number(process.env.SNAPSHOT_DEPTH || 400);

const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).trim();

let mergeBase;
let changed;
try {
  mergeBase = git('merge-base', base, head);
  changed = git('diff', '--name-only', '--diff-filter=M', `${mergeBase}..${head}`)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
} catch (e) {
  console.error(`snapshot-revert: no se pudo calcular el diff ${base}...${head} — ${e.message}`);
  process.exit(2);
}

// ¿Se declara la vuelta atrás a propósito? Vale en un mensaje de commit de la rama o
// en el cuerpo del PR (CI lo pasa por SNAPSHOT_REVERT_DECLARATION). Aceptar el cuerpo
// del PR evita commits vacíos solo para poner el token, y deja el motivo donde lo lee
// quien revisa.
let declared = /REVERT-OK/.test(process.env.SNAPSHOT_REVERT_DECLARATION || '');
try {
  declared = declared || /REVERT-OK/.test(git('log', '--format=%B', `${mergeBase}..${head}`));
} catch {
  /* rama sin commits propios */
}

// `git rev-parse <rev>:<path>` escribe en stderr cuando el archivo no existía en ese
// punto de la historia. Es un caso normal aquí (archivos nuevos, mudanzas), no un
// error: se silencia para que el informe no salga ensuciado.
const blobAt = (rev, path) => {
  try {
    return execFileSync('git', ['rev-parse', `${rev}:${path}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
};

const findings = [];

for (const path of changed) {
  const headBlob = blobAt(head, path);
  const baseBlob = blobAt(base, path);
  if (!headBlob || !baseBlob || headBlob === baseBlob) continue;

  // Historia del archivo en la base, del más nuevo al más viejo, con el hash del blob
  // resultante de cada commit. `--raw --abbrev=40` lo da en UNA llamada por archivo:
  // pedir el blob commit a commit eran hasta DEPTH invocaciones de git por archivo, y
  // en un PR grande eso son decenas de miles.
  //
  //   <sha del commit>
  //   :100644 100644 <blob antes> <blob después> M\t<path>
  //
  // El primero de la lista es la versión vigente (ya descartada arriba): cualquier
  // coincidencia posterior es una versión que la base YA superó.
  const history = [];
  try {
    let commit = null;
    for (const line of git(
      'log',
      `-${DEPTH}`,
      '--format=%H',
      '--raw',
      '--abbrev=40',
      base,
      '--',
      path,
    ).split('\n')) {
      if (/^[0-9a-f]{40}$/.test(line.trim())) {
        commit = line.trim();
      } else if (line.startsWith(':') && commit) {
        const blob = line.split(/\s+/)[3];
        if (blob && !/^0+$/.test(blob)) history.push({ commit, blob });
      }
    }
  } catch {
    continue;
  }

  for (const { commit, blob } of history) {
    if (blob !== headBlob) continue;

    // Qué se ha hecho en la base sobre este archivo DESPUÉS de esa versión: eso es
    // exactamente lo que la rama se estaría llevando por delante.
    const overwritten = git('log', '--format=%h %an · %s', `${commit}..${base}`, '--', path)
      .split('\n')
      .filter(Boolean);

    findings.push({
      path,
      commit: git('log', '-1', '--format=%h %an %ad · %s', '--date=short', commit),
      overwritten,
    });
    break;
  }
}

if (findings.length === 0) {
  console.log(
    `✓ snapshot-revert: ningún archivo de ${head} es una copia de una versión superada de ${base}.`,
  );
  process.exit(0);
}

const verb = declared ? 'AVISO' : 'ERROR';
console.log(
  `\n${verb} snapshot-revert: ${findings.length} archivo(s) vuelven a un estado que ${base} ya superó.\n`,
);

for (const f of findings) {
  console.log(`  ${f.path}`);
  console.log(`    es idéntico a: ${f.commit}`);
  console.log(`    y se llevaría por delante ${f.overwritten.length} commit(s) de ${base}:`);
  for (const c of f.overwritten.slice(0, 8)) console.log(`      - ${c}`);
  if (f.overwritten.length > 8) console.log(`      … y ${f.overwritten.length - 8} más`);
  console.log('');
}

if (declared) {
  console.log('La rama declara REVERT-OK: se acepta como vuelta atrás deliberada.\n');
  process.exit(0);
}

console.log(
  [
    'Esto no es un cambio: es una restauración de un estado anterior del archivo.',
    'Así fue como beta perdió el botón de plantillas y el aviso de perfil incompleto',
    'el 2026-07-29, con CI en verde.',
    '',
    'Qué hacer:',
    '  1. Integra sobre la versión vigente en vez de sobrescribirla: parte del archivo',
    '     de la base y vuelve a aplicar encima solo tus cambios.',
    '  2. Si de verdad quieres revertir, dilo: `REVERT-OK` en el mensaje de un commit',
    '     de la rama, con el motivo. El guard lo respeta y deja pasar el PR.',
    '',
  ].join('\n'),
);

process.exit(1);
