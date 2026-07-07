#!/usr/bin/env node
// ensure-env-local.mjs — copia .env.example -> .env.local si no existe.
//
// Misma utilidad que en apps/web: si falta .env.local, se crea desde
// .env.example para que Next tenga los defaults de desarrollo.

import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd, env } from 'node:process';

const isCiOrProd =
  env.NODE_ENV === 'production' ||
  env.CI === 'true' ||
  env.RAILWAY_ENVIRONMENT !== undefined ||
  env.RAILWAY_PROJECT_ID !== undefined ||
  env.VERCEL === '1';

if (isCiOrProd) {
  process.exit(0);
}

const root = cwd();
const example = resolve(root, '.env.example');
const target = resolve(root, '.env.local');

if (!existsSync(example)) {
  console.warn('[ensure-env-local] .env.example no encontrado, saltando.');
  process.exit(0);
}

if (existsSync(target)) {
  process.exit(0);
}

copyFileSync(example, target);
console.log('[ensure-env-local] .env.local creado desde .env.example (MSW + mock auth activos).');
