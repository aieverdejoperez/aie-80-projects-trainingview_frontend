// Barrel de contracts del feature R013 (Periodización).
//
// Importadores externos consumen desde aquí (o desde el barrel del feature,
// `@/features/r013`). Cada endpoint vive en su propio archivo por la regla
// de vertical slicing (TV-526 / TV-527).

export * from './_shared';
export * from './planning-list.contract';
export * from './planning-create.contract';
export * from './calendar-view.contract';
