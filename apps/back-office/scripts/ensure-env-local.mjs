#!/usr/bin/env node
// ensure-env-local.mjs — postinstall/setup del back-office.
//
// Si no existe `.env.local`, lo crea copiando `.env.example` para que `npm run dev`
// arranque con la config por defecto (mock). Nunca pisa un `.env.local` existente.
// En CI o entornos de produccion sale siempre 0.

import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { env } from 'node:process';
import { fileURLToPath } from 'node:url';

const isCiOrProd =
  env.NODE_ENV === 'production' ||
  env.CI === 'true' ||
  env.RAILWAY_ENVIRONMENT !== undefined ||
  env.RAILWAY_PROJECT_ID !== undefined ||
  env.VERCEL === '1';

if (isCiOrProd) {
  process.exit(0);
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envLocal = path.join(root, '.env.local');
const envExample = path.join(root, '.env.example');

try {
  if (!existsSync(envExample)) {
    console.warn('[ensure-env-local] .env.example no encontrado, saltando.');
    process.exit(0);
  }

  if (!existsSync(envLocal)) {
    copyFileSync(envExample, envLocal);
    console.log(
      '[ensure-env-local] .env.local creado desde .env.example (MSW + mock auth activos).',
    );
  }
} catch (err) {
  // Best-effort: avisar sin romper el install.
  console.warn('[ensure-env-local] aviso:', err?.message ?? err);
}

process.exit(0);
