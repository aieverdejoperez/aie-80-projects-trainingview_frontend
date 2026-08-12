// Partes del system prompt separadas para el prompt caching de Anthropic.
//
// Vive aparte de builder.ts A PROPÓSITO: builder importa kb-loader (node:fs), así que
// este módulo —sin fs— puede importarse desde los adapters de proveedor sin arrastrar
// `node:fs` a un bundle que no lo tenga. El texto total (staticPrefix + separador +
// volatile) es BYTE-IDÉNTICO al del buildSystemPrompt de siempre — el troceado es solo
// para marcar el prefijo cacheable; el modelo ve exactamente el mismo prompt.

/** Separador de secciones del system prompt (idéntico al de buildSystemPrompt). */
export const SYSTEM_SECTION_SEP = "\n\n---\n\n";

/**
 * Prefijo ESTÁTICO (identity + notation + KB de deporte/superficie) — estable entre
 * usuarios y turnos mientras no cambie el KB → cacheable con cache_control. `volatile`
 * = contexto del atleta (+ memoria F4) — cambia por request → nunca se cachea.
 */
export interface SystemPromptParts {
	staticPrefix: string;
	volatile: string;
}

/** Reconstruye el string completo del system (byte-idéntico a buildSystemPrompt). */
export function joinSystemParts(parts: SystemPromptParts): string {
	return [parts.staticPrefix, parts.volatile]
		.filter(Boolean)
		.join(SYSTEM_SECTION_SEP);
}
