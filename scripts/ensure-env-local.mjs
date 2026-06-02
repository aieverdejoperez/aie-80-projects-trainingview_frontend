#!/usr/bin/env node
// ensure-env-local.mjs — copia .env.example -> .env.local si no existe.
//
// Por qué: sin .env.local, Next.js no recibe NEXT_PUBLIC_MOCK_API, MSW no
// arranca, todas las queries van al backend real (que en dev no corre por
// defecto) y React Query reintenta 3× con backoff. Resultado: dev server
// se siente lento y la consola se llena de 404.
//
// Idempotente: si el archivo ya existe, no se toca. Solo lo crea en el
// primer install. Para resetear, borra .env.local manualmente y vuelve a
// ejecutar `npm install` (o `node scripts/ensure-env-local.mjs`).

import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd, env } from 'node:process';

// Skip en CI/prod/Railway: el .env.example trae defaults de dev (MOCK_API=true,
// MOCK_AUTH_DEFAULT=true, API_BASE_URL=localhost:5174) que en build prod
// contaminan el bundle y hacen que la app desplegada corra como dev.
// Detectores: NODE_ENV, CI, RAILWAY_*, VERCEL.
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
  // Comportamiento silencioso para no ensuciar el output de `npm install`.
  process.exit(0);
}

copyFileSync(example, target);
console.log('[ensure-env-local] .env.local creado desde .env.example (MSW + mock auth activos).');
