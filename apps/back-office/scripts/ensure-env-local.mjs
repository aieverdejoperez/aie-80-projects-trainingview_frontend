// ensure-env-local.mjs — postinstall/setup del back-office.
//
// Si no existe `.env.local`, lo crea copiando `.env.example` para que `npm run dev`
// arranque con la config por defecto (mock). Nunca pisa un `.env.local` existente
// y SIEMPRE sale 0: un postinstall que falla rompe `npm install` en todo el
// monorepo (pasó — el script se perdió y todo install fallaba con MODULE_NOT_FOUND).

import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envLocal = path.join(root, '.env.local');
const envExample = path.join(root, '.env.example');

try {
  if (!existsSync(envLocal) && existsSync(envExample)) {
    copyFileSync(envExample, envLocal);
    console.log('[ensure-env-local] .env.local creado desde .env.example');
  }
} catch (err) {
  // Best-effort: avisar sin romper el install.
  console.warn('[ensure-env-local] aviso:', err?.message ?? err);
}
process.exit(0);
