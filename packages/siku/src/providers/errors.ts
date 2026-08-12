// Errores tipados de proveedor (SIKU_LEARNING_SPEC.md §6.3). El agentic loop solo
// necesita distinguir tres clases para decidir el SSE terminal (PROVIDER_RATE_LIMIT /
// PROVIDER_OVERLOADED / INTERNAL) — el detalle del SDK viaja en `cause` y se queda en
// los logs del servidor, nunca en el cliente.

export type ProviderErrorKind = 'rate_limit' | 'overloaded' | 'other';

export class ProviderRequestError extends Error {
  readonly kind: ProviderErrorKind;
  override readonly cause?: unknown;

  constructor(kind: ProviderErrorKind, message: string, cause?: unknown) {
    super(message);
    this.name = 'ProviderRequestError';
    this.kind = kind;
    this.cause = cause;
  }
}
