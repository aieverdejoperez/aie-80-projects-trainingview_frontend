// safe-path — anti open-redirect. Devuelve `value` SOLO si es una ruta interna
// segura (relativa, mismo origen); en cualquier otro caso, `fallback`.
//
// Bloquea los vectores tipicos de open redirect cuando `value` viene de la URL
// (?next, ?continue, returnTo...) y se pasa a router.push / location.href:
//   - esquema absoluto:        https://evil.tld   (no empieza por '/')
//   - protocol-relative:       //evil.tld
//   - backslash trick:         /\evil.tld   (el navegador lo normaliza a //)
//   - caracteres de control (< 0x20: CR/LF/NUL...) que permiten inyectar host/headers.
//
// Uso:  router.push(safeInternalPath(params.get('next'), ROUTES.app.home()))

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) < 0x20) return true;
  }
  return false;
}

export function safeInternalPath(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  // Debe empezar por un UNICO '/' y no ser '//' ni '/\'.
  if (value[0] !== '/' || value[1] === '/' || value[1] === '\\') return fallback;
  if (hasControlChars(value)) return fallback;
  return value;
}
