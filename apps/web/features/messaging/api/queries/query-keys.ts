// Claves de caché de MESSAGING, en un solo sitio.
//
// El canal en vivo y las mutaciones ESCRIBEN en la caché (no solo invalidan), así
// que una clave escrita a mano en otro archivo no falla: simplemente deja de
// coincidir y el mensaje nuevo no aparece, que es mucho peor de diagnosticar.
// Todo lo que toque la caché de mensajería sale de aquí.

export const messagingKeys = {
  all: ['messaging'] as const,
  /** Lista de hilos de la bandeja. */
  threads: () => [...messagingKeys.all, 'threads'] as const,
  /** Histórico paginado de un hilo (infinite query). */
  messages: (threadId: string) => [...messagingKeys.all, 'messages', threadId] as const,
} as const;
