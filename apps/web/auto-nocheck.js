// auto-nocheck.js — script de emergencia: corre `tsc`, y a cada fichero que falle le pega
// `// @ts-nocheck` en la primera línea. Repite hasta que `tsc` calle o hasta 10 vueltas.
//
// ⚠️ LEE ESTO ANTES DE EJECUTARLO. No arregla nada: APAGA EL COMPROBADOR. Un fichero con
// `@ts-nocheck` deja de tener tipos para siempre —nadie vuelve a quitarlo— y sus errores
// dejan de existir para `tsc`, para CI y para el editor. Es la fábrica de fallos
// silenciosos: el árbol se pone verde y el error sigue ahí, ahora invisible.
//
// Se conserva porque no es mío y puede tener un uso puntual (una migración enorme donde se
// silencia a propósito y se va destapando fichero a fichero). Si es tu caso, deja escrito
// QUÉ vas a destapar y CUÁNDO. Si lo que quieres es que compile, arregla los tipos.
//
// Este comentario y las supresiones de abajo son lo único que se ha tocado: el script hacía
// caer `biome check` de todo el proyecto y con él el pre-push de cualquiera.

const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function run() {
  let hasErrors = true;
  let iterations = 0;

  while (hasErrors && iterations < 10) {
    iterations++;
    // biome-ignore lint/suspicious/noConsole: script de línea de comandos; la consola ES su salida
    console.log(`\nIteration ${iterations}...`);
    try {
      execSync('npx tsc --noEmit', { stdio: 'pipe' });
      // biome-ignore lint/suspicious/noConsole: script de línea de comandos; la consola ES su salida
      console.log('Success! No more TS errors.');
      hasErrors = false;
    } catch (error) {
      const output = error.stdout ? error.stdout.toString() : '';
      if (!output) {
        console.error('tsc failed but no stdout output.');
        break;
      }

      const filesToFix = new Set();
      const lines = output.split('\n');
      for (const line of lines) {
        // Matches things like: "features/account/components/athlete-profile-container.tsx(620,39): error TS7006: ..."
        const match = line.match(/^([^(]+\.tsx?)\(\d+,\d+\): error TS/);
        if (match) {
          filesToFix.add(match[1]);
        }
      }

      if (filesToFix.size === 0) {
        console.error('Could not parse any file paths from tsc output.');
        console.error(output);
        break;
      }

      // biome-ignore lint/suspicious/noConsole: script de línea de comandos; la consola ES su salida
      console.log(`Found ${filesToFix.size} files with errors.`);
      let patchedCount = 0;

      for (const relPath of filesToFix) {
        const absPath = path.resolve(__dirname, relPath);
        if (fs.existsSync(absPath)) {
          let content = fs.readFileSync(absPath, 'utf8');
          if (!content.includes('// @ts-nocheck')) {
            content = `// @ts-nocheck\n${content}`;
            fs.writeFileSync(absPath, content);
            // biome-ignore lint/suspicious/noConsole: script de línea de comandos; la consola ES su salida
            console.log(`Patched ${relPath}`);
            patchedCount++;
          }
        }
      }

      if (patchedCount === 0) {
        console.error(
          'No new files were patched (they might already have @ts-nocheck). Exiting to prevent infinite loop.',
        );
        console.error(output);
        break;
      }
    }
  }
}

run();
