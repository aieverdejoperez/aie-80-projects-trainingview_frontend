// Re-export legacy de los contracts de R013 (Periodización).
//
// El contenido vive ahora en `features/r013/api/contracts/` (TV-527).
// Este archivo se mantiene como puente para no romper imports legacy:
// planning-store, season-roadmap, planning-schedule-page, planning-editor,
// micro-day-board. Se borra en TV-533 cuando todos los importadores
// apunten al nuevo path.

export * from '@/features/r013/api/contracts';
