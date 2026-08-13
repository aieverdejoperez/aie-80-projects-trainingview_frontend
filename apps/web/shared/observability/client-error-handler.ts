// Handler de `POST /api/client-error` — compartido por web y back-office.
//
// Recibe el reporte que manda `reportClientError()` desde el navegador y lo
// escribe en el log del servidor (stdout → Railway), que es el único rastro
// consultable a posteriori. Precedente y misma forma que `app/api/csp-report`.
//
// El endpoint es PÚBLICO (un error puede saltar antes de tener sesión), así que
// no se fía de nada de lo que llega:
//   - tope de tamaño de cuerpo (8 KB) antes de parsear;
//   - Zod estricto sobre la forma;
//   - re-saneado server-side de todos los campos de texto (el cliente pudo ser
//     manipulado: nunca se loguea texto crudo de un tercero);
//   - rate limit en memoria por IP (20/min) + tope global (300/min) para que no
//     sea un vector de inundación del log.
//
// Devuelve 204 siempre que la petición se acepte; 400 si el cuerpo no valida y
// 429 si se pasa de cuota. El cliente ignora la respuesta (sendBeacon).

import {
  type ClientErrorReport,
  clientErrorReportSchema,
  sanitizeClientErrorReport,
} from './client-error-payload';

/** Tamaño máximo del cuerpo aceptado, en bytes. */
export const MAX_BODY_BYTES = 8 * 1024;
/** Ventana del rate limit, en ms. */
export const RATE_WINDOW_MS = 60_000;
/** Reportes por IP y ventana. */
export const RATE_LIMIT_PER_IP = 20;
/** Reportes totales por ventana (protege el log si el rate por IP se elude). */
export const RATE_LIMIT_GLOBAL = 300;
/** Tope de IPs distintas en memoria; evita que el mapa crezca sin control. */
const MAX_TRACKED_IPS = 2000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
let globalBucket: Bucket = { count: 0, resetAt: 0 };

/** Solo para tests: vacía el estado del rate limiter. */
export function resetRateLimit(): void {
  buckets.clear();
  globalBucket = { count: 0, resetAt: 0 };
}

function hit(bucket: Bucket, now: number, limit: number): { allowed: boolean; bucket: Bucket } {
  if (now >= bucket.resetAt) {
    return {
      allowed: true,
      bucket: { count: 1, resetAt: now + RATE_WINDOW_MS },
    };
  }
  if (bucket.count >= limit) return { allowed: false, bucket };
  return {
    allowed: true,
    bucket: { count: bucket.count + 1, resetAt: bucket.resetAt },
  };
}

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) buckets.delete(key);
  }
}

/** Identidad para el rate limit. Cloudflare va delante: `cf-connecting-ip` manda. */
export function clientKey(request: Request): string {
  const headers = request.headers;
  const ip =
    headers.get('cf-connecting-ip') ??
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown';
  return ip.slice(0, 64);
}

function allow(key: string): boolean {
  const now = Date.now();
  prune(now);

  const global = hit(globalBucket, now, RATE_LIMIT_GLOBAL);
  if (!global.allowed) return false;

  const current = buckets.get(key) ?? { count: 0, resetAt: 0 };
  const perIp = hit(current, now, RATE_LIMIT_PER_IP);
  if (!perIp.allowed) return false;

  if (buckets.size >= MAX_TRACKED_IPS && !buckets.has(key)) return false;

  globalBucket = global.bucket;
  buckets.set(key, perIp.bucket);
  return true;
}

async function readBody(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return undefined;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Línea que acaba en stdout. Una sola línea → grep-able en Railway. */
export function formatLogLine(report: ClientErrorReport): string {
  const commit = process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? 'unknown';
  return `[client-error] ${JSON.stringify({ ...report, commit, at: new Date().toISOString() })}`;
}

export async function handleClientErrorReport(request: Request): Promise<Response> {
  if (!allow(clientKey(request))) {
    return new Response(null, {
      status: 429,
      headers: { 'retry-after': '60' },
    });
  }

  const body = await readBody(request);
  const parsed = clientErrorReportSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(null, { status: 400 });
  }

  const report = sanitizeClientErrorReport(parsed.data);
  console.error(formatLogLine(report));

  return new Response(null, { status: 204 });
}
