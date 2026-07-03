#!/usr/bin/env node
// Migrador SQL plano de siku-service (SIKU_LEARNING_SPEC.md §2.4 — F1).
// Node puro, sin ORM (5 tablas no lo justifican): aplica migrations/*.sql en orden
// lexicográfico, registrando cada una en schema_migrations dentro de la MISMA
// transacción que su DDL — una migración a medias nunca queda marcada como aplicada.
//
// Uso:  SIKU_DATABASE_URL=postgres://... npm run migrate:siku
// (En Railway corre en el arranque del contenedor — ver CMD del Dockerfile — con
// `--if-configured`: sin la env sale 0 y el servicio arranca en modo no-op.)

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');

const databaseUrl = process.env.SIKU_DATABASE_URL;
if (!databaseUrl) {
  // En el boot del contenedor la BD es opcional (degradación no-op de F1); en uso
  // manual sin env sigue siendo un error para no "migrar" contra la nada en silencio.
  if (process.argv.includes('--if-configured')) {
    console.log('[migrate:siku] SIKU_DATABASE_URL no definida — se omite la migración (no-op).');
    process.exit(0);
  }
  console.error(
    '[migrate:siku] SIKU_DATABASE_URL no está definida — nada que migrar. ' +
      'Exporta la connection string del Postgres de siku-service (Railway) y reintenta.',
  );
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });

async function main() {
  await client.connect();

  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const applied = new Set(
    (await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name),
  );

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  let appliedCount = 0;
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`[migrate:siku] ya aplicada: ${file}`);
      continue;
    }
    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    console.log(`[migrate:siku] aplicando ${file}…`);
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      appliedCount++;
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`[migrate:siku] FALLO en ${file} (rollback hecho):`, err.message);
      process.exitCode = 1;
      return;
    }
  }

  console.log(
    appliedCount === 0
      ? '[migrate:siku] esquema al día — nada que aplicar.'
      : `[migrate:siku] OK — ${appliedCount} migración(es) aplicada(s).`,
  );
}

main()
  .catch((err) => {
    console.error('[migrate:siku] error:', err.message);
    process.exitCode = 1;
  })
  .finally(() => client.end());
