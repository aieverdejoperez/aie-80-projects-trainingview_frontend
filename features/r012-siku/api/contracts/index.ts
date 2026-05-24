// Barrel de contracts del feature R012 SIKU.
//
// Importadores externos consumen desde aquí (o desde el barrel del feature,
// `@/features/r012-siku`). Cada endpoint vive en su propio archivo por la
// regla de vertical slicing (TV-526 / TV-527).

export * from './_shared';
export * from './siku-generate.contract';
export * from './siku-refine.contract';
export * from './save-session.contract';
