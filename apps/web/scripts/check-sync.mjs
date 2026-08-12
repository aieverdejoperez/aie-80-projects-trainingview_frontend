#!/usr/bin/env node
// check-sync.mjs — ¿ESTÁ TODO SUBIDO?
//
// POR QUÉ EXISTE
//
// El vigilante de `laurent` corre en la nube y por tanto NO VE ESTA MÁQUINA: no puede
// saber si hay trabajo sin commitear o commits sin pushear. Ese hueco sólo se tapa aquí.
//
// Y se tapa con un guard, no con una costumbre: un fallo silencioso —el árbol se ve bien
// en local y en GitHub falta la mitad— no se arregla acordándose, se arregla haciendo
// ruido. Esto es lo que convierte «creo que lo subí» en un dato.
//
// USO
//   node scripts/check-sync.mjs           # sale 1 si queda algo por subir
//   node scripts/check-sync.mjs --quiet   # sólo el veredicto

import { execFileSync } from 'node:child_process';

/** git sin tubería: el código de salida se lee del propio comando, no del último tramo. */
function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

const rama = git('rev-parse', '--abbrev-ref', 'HEAD');
const problemas = [];

// 1 · Trabajo sin commitear.
//
// LOS FICHEROS NUEVOS CUENTAN, y esto casi se me escapa. La primera versión llevaba
// `--untracked-files=no` para no señalar lo de otros agentes en un árbol compartido —y al
// probarlo en rojo, no se puso rojo: el fichero de la prueba era NUEVO, y un fichero nuevo
// que uno olvide añadir es justo el que desaparece sin dejar rastro. Un componente entero
// puede existir en local, verse en el navegador, y no llegar nunca a GitHub.
//
// Así que entran, en su propio apartado: puede que alguno sea de otro, pero eso lo decide
// quien lo lee. Callarlos no.
const modificado = git('status', '--porcelain', '--untracked-files=no');
if (modificado) {
  problemas.push({
    que: 'Hay cambios SIN COMMITEAR',
    detalle: modificado.split('\n').slice(0, 15).join('\n'),
  });
}

const nuevos = git('status', '--porcelain', '--untracked-files=all')
  .split('\n')
  .filter((l) => l.startsWith('??'));
if (nuevos.length > 0) {
  problemas.push({
    que: `Hay ${nuevos.length} fichero(s) NUEVOS sin añadir (revisa cuáles son tuyos)`,
    detalle: nuevos.slice(0, 15).join('\n'),
  });
}

// 2 · Commits sin pushear. Se compara contra el remoto RECIÉN traído: comparar contra una
//     referencia vieja da un falso verde, que es justo el fallo que esto persigue.
try {
  git('fetch', '--quiet', 'origin', rama);
  const [detras, delante] = git('rev-list', '--left-right', '--count', `origin/${rama}...${rama}`)
    .split(/\s+/)
    .map(Number);
  if (delante > 0) {
    problemas.push({
      que: `Hay ${delante} commit(s) SIN PUSHEAR a origin/${rama}`,
      detalle: git('log', '--oneline', `origin/${rama}..${rama}`),
    });
  }
  if (detras > 0) {
    problemas.push({
      que: `origin/${rama} tiene ${detras} commit(s) que este árbol NO tiene`,
      detalle: 'Alguien más ha pusheado a la rama. Trae eso antes de seguir.',
    });
  }
} catch (error) {
  problemas.push({
    que: 'No se pudo comparar con el remoto',
    detalle: error instanceof Error ? error.message : String(error),
  });
}

// 3 · ¿QUÉ HA HECHO BETA? Se mira SIEMPRE, antes de trabajar.
//
// Esto no es un extra: es el fallo que más caro sale. Hoy afirmé que `beta` no compilaba
// —y era cierto por la mañana— sin volver a traerla antes de decirlo. Carles lo había
// arreglado horas antes. Un dato viejo dicho con seguridad hace más daño que no decir nada.
//
// No bloquea: informar es lo suyo. Pero sale por pantalla cada vez, con lo que hay que
// mirar antes de tocar nada.
const avisosBeta = [];
try {
  git('fetch', '--quiet', 'origin', 'beta');
  const [nuevosEnBeta] = git('rev-list', '--left-right', '--count', 'origin/beta...HEAD')
    .split(/\s+/)
    .map(Number);
  if (nuevosEnBeta > 0) {
    const log = git('log', '--format=%h %an %s', '--date=short', 'HEAD..origin/beta');
    avisosBeta.push(
      `beta tiene ${nuevosEnBeta} commit(s) que este árbol no tiene:`,
      ...log
        .split('\n')
        .slice(0, 8)
        .map((l) => `     ${l}`),
      '   Míralos ANTES de afirmar nada sobre beta, y trae lo que haga falta.',
    );
  }
} catch {
  avisosBeta.push('No se pudo traer origin/beta: no des por buena ninguna afirmación sobre ella.');
}

// 4 · RAMAS LOCALES PODRIDAS.
//
// Una rama local vieja no molesta… hasta el día que alguien la mira, la cree buena y trabaja
// encima. Medido el 12-08-2026 en este clon: `beta` local iba 701 commits por detrás y `main`
// tenía 2 commits que GitHub no tiene. Ninguna de las dos se usa, y por eso mismo nadie las
// mira: son exactamente las que engañan. No bloquea; señala.
for (const linea of git(
  'for-each-ref',
  '--format=%(refname:short)|%(upstream:short)|%(upstream:track)',
  'refs/heads',
).split('\n')) {
  const [local, arriba, track] = linea.split('|');
  if (!local || local === rama || !arriba) continue;
  const detras = /behind (\d+)/.exec(track || '');
  const delante = /ahead (\d+)/.exec(track || '');
  if (delante) {
    avisosBeta.push(
      `rama local '${local}' tiene ${delante[1]} commit(s) que ${arriba} no tiene.`,
      `   Si no los quieres, alinéala: git branch -f ${local} ${arriba} (no estando en ella).`,
    );
  } else if (detras && Number(detras[1]) > 200) {
    avisosBeta.push(
      `rama local '${local}' va ${detras[1]} commits por detrás de ${arriba}: está podrida.`,
      `   Bórrala y usa el remoto: git branch -d ${local}`,
    );
  }
}

// 5 · EL FORMATO QUE LLEGA DE FUERA.
//
// `apps/web` formatea con ESPACIOS (biome.json: indentStyle "space"). Si alguien ejecuta
// biome desde la RAÍZ del monorepo —donde no hay biome.json— se aplican los defaults, que
// son TABULADORES y comillas dobles, y reformatea media app. Pasó el 12-08-2026: llegaron
// 29 ficheros de `apps/web` tabulados en un solo commit de beta, con 12.127 inserciones que
// casi todas eran ruido. El diff se vuelve ilegible y esconde los cambios de verdad.
//
// Se detecta por la sangría, que es el rastro que deja: un `.tsx` de apps/web con líneas que
// empiezan por tabulador no ha pasado por el formateador de esta app.
//
// MIRA TODO `apps/web`, NO CUATRO CARPETAS ELEGIDAS A OJO. La primera versión listaba
// `features components shared app` y parecía correcta: daba los mismos ficheros que un
// barrido completo. Al medirlo salieron 2 más en `lib/api/generated/`, y acertar por
// casualidad no es acertar. Lo generado se excluye por lo que ES —código que escribe una
// herramienta y que nadie formatea a mano—, declarado aquí y no por omisión.
const ES_GENERADO = /(^|\/)generated\//;
const tabulados = [];
try {
  const listados = git('ls-files').split('\n');
  const { readFileSync } = await import('node:fs');
  for (const f of listados) {
    if (!/\.(ts|tsx)$/.test(f)) continue;
    if (ES_GENERADO.test(f)) continue;
    let texto;
    try {
      texto = readFileSync(f, 'utf8');
    } catch {
      continue; // borrado en este árbol; no es asunto de esta comprobación
    }
    if (/^\t/m.test(texto)) tabulados.push(f);
  }
} catch (error) {
  avisosBeta.push(
    `No se pudo revisar la sangría: ${error instanceof Error ? error.message : error}`,
  );
}
if (tabulados.length > 0) {
  problemas.push({
    que: `${tabulados.length} fichero(s) de apps/web con TABULADORES (apps/web formatea con espacios)`,
    detalle: [
      ...tabulados.slice(0, 10),
      tabulados.length > 10 ? `… y ${tabulados.length - 10} más` : '',
      'Alguien pasó biome desde la raíz del monorepo. Arréglalo DESDE apps/web:',
      `  npx biome format --write ${tabulados.slice(0, 3).join(' ')} …`,
    ]
      .filter(Boolean)
      .join('\n'),
  });
}

if (problemas.length === 0) {
  console.log(`✓ sincronía: ${rama} está commiteada y subida; nada pendiente.`);
  if (avisosBeta.length > 0) console.log(`\n⚠ ${avisosBeta.join('\n')}`);
  else console.log('✓ beta: sin novedades respecto a este árbol.');
  process.exit(0);
}

console.error(`\n❌ ${rama}: queda trabajo sin llegar a GitHub\n`);
if (!process.argv.includes('--quiet')) {
  for (const p of problemas) {
    console.error(`  ── ${p.que}`);
    for (const linea of p.detalle.split('\n')) console.error(`     ${linea}`);
    console.error('');
  }
}
console.error('Carles coge el diseño de `laurent`: lo que no esté ahí, para él no existe.\n');
process.exit(1);
