// Barrel de contracts del feature feed (R009 — stream social).
//
// Importadores externos consumen desde aquí (o desde `@/features/feed`).
// Cada endpoint vive en su propio archivo por la regla de vertical slicing.

export * from "./feed.contract";
export * from "./feed-interactions.contract";
export * from "./crear-publicacion.contract";
