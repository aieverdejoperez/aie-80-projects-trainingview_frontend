// Saneado de texto libre antes de mandarlo a un log o a un adapter de analítica.
//
// Doctrina RGPD (`handbook/specs/03-constraints/rgpd-compliance.md` §2.1, §7.2):
// un mensaje o un stack de error es texto NO controlado — puede arrastrar el email
// del usuario, un access token, el query string de un magic-link o el payload del
// backend. Nada de eso puede acabar en los logs del servidor ni en un evento.
// Aquí se recorta a un mínimo depurable: tipo de error, mensaje y frames.
//
// Lo que se elimina siempre:
//   - emails
//   - JWT (`eyJ...`) y cabeceras `Bearer <token>`
//   - blobs opacos de >=32 chars (tokens, hashes, claves de API)
//   - query strings completos (un `?token=` en una URL del stack es un secreto)
//   - runs de >=9 dígitos (teléfonos, documentos)
//
// Lo que SÍ sobrevive: nombre de error, texto del mensaje, rutas de fichero y
// números de línea del stack, y los UUID (opacos y pseudonimizados por diseño).

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const JWT_RE = /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g;
const BEARER_RE = /(bearer\s+)[\w.\-+/=]+/gi;
const QUERY_RE = /\?[^\s)'"]+/g;
const OPAQUE_RE = /\b[A-Za-z0-9_-]{32,}\b/g;
const DIGITS_RE = /\b\d{9,}\b/g;

/** Longitud máxima de un mensaje de error saneado. */
export const MAX_MESSAGE_LEN = 300;
/** Longitud máxima del stack saneado. */
export const MAX_STACK_LEN = 2000;
/** Número máximo de frames que se conservan del stack. */
export const MAX_STACK_FRAMES = 20;

/** Elimina del texto todo lo que pueda ser un dato personal o un secreto. */
export function redact(text: string): string {
  return text
    .replace(EMAIL_RE, '[email]')
    .replace(JWT_RE, '[jwt]')
    .replace(BEARER_RE, '$1[token]')
    .replace(QUERY_RE, '?[query]')
    .replace(OPAQUE_RE, '[opaque]')
    .replace(DIGITS_RE, '[num]');
}

/** Trunca añadiendo un sufijo explícito para que se note que hay recorte. */
export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}…[+${text.length - max}]`;
}

/** Mensaje de error listo para log/transporte. */
export function sanitizeMessage(message: unknown): string {
  if (typeof message !== 'string' || message.length === 0) return 'error sin mensaje';
  return truncate(redact(message), MAX_MESSAGE_LEN);
}

/** Stack recortado a los primeros frames y saneado. */
export function sanitizeStack(stack: unknown): string | undefined {
  if (typeof stack !== 'string' || stack.length === 0) return undefined;
  const frames = stack.split('\n').slice(0, MAX_STACK_FRAMES).join('\n');
  return truncate(redact(frames), MAX_STACK_LEN);
}

/**
 * Ruta sin query string ni hash. El pathname basta para localizar la pantalla y
 * el query puede llevar tokens de magic-link o de reset de contraseña.
 */
export function sanitizeRoute(route: unknown): string {
  if (typeof route !== 'string' || route.length === 0) return '';
  const path = route.split(/[?#]/)[0] ?? '';
  return truncate(redact(path), 200);
}

/** El `digest` de Next es un hash corto; se acota por si llega manipulado. */
export function sanitizeDigest(digest: unknown): string | undefined {
  if (typeof digest !== 'string' || digest.length === 0) return undefined;
  return digest.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || undefined;
}
