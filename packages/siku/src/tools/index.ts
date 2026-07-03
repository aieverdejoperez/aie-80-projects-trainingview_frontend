export * from './session-validator';
export * from './session';
// OJO: './platform-info' NO se re-exporta aquí a propósito — importa kb-loader
// (node:fs) y este barrel lo consumen componentes CLIENT de apps/web
// (siku-chat-panel → '@tv/siku/tools'); meterlo rompería el bundle del navegador.
// Server-side se importa por el subpath '@tv/siku/tools/platform-info'.
export * from './notation-renderer';
export * from './diff';
export * from './registry';
