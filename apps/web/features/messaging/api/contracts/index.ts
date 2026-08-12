// Barrel de contracts del feature messaging (mensajería coach ↔ atleta, R010).
//
// Importadores externos consumen desde aquí (o desde `@/features/messaging`).
// Cada recurso vive en su propio archivo por la regla de vertical slicing.

export * from './threads.contract';
export * from './messages.contract';
export * from './thread-settings.contract';
export * from './uploads.contract';
export * from './stream.contract';
