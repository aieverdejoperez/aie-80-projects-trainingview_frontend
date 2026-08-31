#!/usr/bin/env node
// dev-demo.mjs — levanta la app 100% autocontenida para NAVEGARLA sin backend.
//
// Por qué existe: `npm run dev` arranca con el .env.local que fabrica
// ensure-env-local.mjs, y ese trae `NEXT_PUBLIC_REAL_APP_MODULES=auth,
// user-relations`. Es decir: el login sale al backend REAL (localhost:5174).
// En un clon nuevo ese backend no está levantado, así que el visitante se
// queda en la landing y no puede entrar → la app parece rota cuando solo
// falta el backend. Ver CLAUDE.md §3 "Mock vs real es selectivo por módulo".
//
// Este script fuerza el preset "todo mock": ningún módulo sale a la red y la
// sesión arranca simulada, así que se entra directo a Home y se navega todo.
//
// NO sustituye a `npm run dev` (ese es el modo de desarrollo real, con los
// módulos ya implementados pegando al backend). Esto es solo para mirar.
//
// Las env vars se pasan por process.env, que en Next tiene precedencia sobre
// .env.local: no toca ningún archivo del working tree (que es compartido).

import { spawn } from 'node:child_process';

// MOCK_AUTH_DEFAULT=true solo vale fuera de producción: lib/env.ts lo rechaza
// en boot si NODE_ENV=production. Aquí siempre es dev, así que es seguro.
const demoEnv = {
  ...process.env,
  NEXT_PUBLIC_MOCK_API: 'true',
  // Vacío = ningún módulo sale al backend real. Es la clave del modo demo.
  NEXT_PUBLIC_REAL_APP_MODULES: '',
  NEXT_PUBLIC_MOCK_AUTH_DEFAULT: 'true',
  NEXT_PUBLIC_APP_ENV: 'development',
};

const port = process.env.PORT ?? '3100';

// Script de CLI: el banner con la URL es su salida útil y va a stdout a propósito.
// biome-ignore lint/suspicious/noConsole: banner de CLI, no es depuración.
console.log(
  `[dev:demo] TrainingView en modo demo (todo mock, sin backend) → http://localhost:${port}/es`,
);

const child = spawn('npx', ['next', 'dev', '--turbopack', '-p', port], {
  env: demoEnv,
  shell: true,
  stdio: 'inherit',
});

const stop = (signal) => () => {
  if (!child.killed) child.kill(signal);
};
process.on('SIGINT', stop('SIGINT'));
process.on('SIGTERM', stop('SIGTERM'));

child.on('exit', (code) => process.exit(code ?? 0));
