#!/usr/bin/env node
/**
 * Descarga el OpenAPI que sirve Swashbuckle en los hosts .NET y lo deja en api-spec/.
 *
 * El spec se commitea: es el input determinista de `npm run api:gen`, de modo que
 * generar los contratos Zod no dependa de tener el backend levantado ni el SDK .NET.
 *
 * Refrescarlo (`npm run api:spec:pull`) es el gesto explícito de "adopto los cambios
 * de contrato del backend". Si el spec cambia, `api:gen:check` falla en CI hasta que
 * alguien regenera y revisa qué contrato escrito a mano quedó desalineado.
 *
 * Uso:
 *   node scripts/api-spec-pull.mjs                 # beta (por defecto)
 *   node scripts/api-spec-pull.mjs --env=local     # localhost
 *   node scripts/api-spec-pull.mjs --only=app-api
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(HERE, '..', 'api-spec');

const ORIGINS = {
  beta: {
    'app-api': 'https://beta-api.trainingview.es',
    'backoffice-api': 'https://beta-backoffice-api.trainingview.es',
  },
  local: {
    'app-api': 'http://localhost:5174',
    'backoffice-api': 'http://localhost:5175',
  },
};

const SWAGGER_PATH = '/swagger/v1/swagger.json';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const env = flag('env', 'beta');
const only = flag('only', null);

const origins = ORIGINS[env];
if (!origins) {
  console.error(`✗ env desconocido: "${env}". Usa: ${Object.keys(ORIGINS).join(' | ')}`);
  process.exit(1);
}

/**
 * Ordena las claves de los objetos de forma recursiva. Los arrays conservan su orden
 * (en OpenAPI el orden de `required`, `enum` y `parameters` es significativo o al menos
 * estable desde el generador). Sin esto, un reordenamiento arbitrario de Swashbuckle
 * produciría un diff enorme y sin significado.
 */
function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortKeysDeep(value[key])]),
  );
}

async function pull(name, origin) {
  const url = `${origin}${SWAGGER_PATH}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} → HTTP ${response.status}`);
  }

  const spec = await response.json();
  if (!spec.openapi || !spec.paths) {
    throw new Error(`${url} → no parece un documento OpenAPI`);
  }

  // La versión que Swashbuckle escribe en info.version cambia con cada build del backend
  // aunque el contrato sea idéntico. Fijarla evita diffs de ruido en cada pull.
  spec.info = { ...spec.info, version: 'pinned' };

  const target = resolve(OUT_DIR, `${name}.json`);
  await writeFile(target, `${JSON.stringify(sortKeysDeep(spec), null, 2)}\n`, 'utf8');

  const operations = Object.values(spec.paths).reduce(
    (total, path) => total + Object.keys(path).length,
    0,
  );
  console.log(`✓ ${name}: ${operations} operaciones ← ${origin}`);
}

const targets = Object.entries(origins).filter(([name]) => !only || name === only);
if (targets.length === 0) {
  console.error(`✗ --only="${only}" no coincide con: ${Object.keys(origins).join(' | ')}`);
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });

const results = await Promise.allSettled(targets.map(([name, origin]) => pull(name, origin)));
const failures = results.filter((r) => r.status === 'rejected');

for (const failure of failures) {
  console.error(`✗ ${failure.reason.message}`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length}/${targets.length} specs no se pudieron descargar.`);
  process.exit(1);
}
