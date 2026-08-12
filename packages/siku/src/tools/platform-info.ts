// Server-side handler del tool `platform.info` (petición Carles 2026-07-03: "poder
// dar info de la plataforma, todo por funciones independientes").
//
// Determinista y SIN LLM interno (mismo principio que session.validate): devuelve la
// sección del KB `prompt/kb/platform-guide.md` correspondiente al topic pedido, para
// que el modelo la use como fuente al responder. El KB deriva de los docs funcionales
// vivos (apps/web/docs/functional/*.md) — nada inventado.
//
// El KB NO forma parte del system prompt base: no toca kb_version (pattern cache F3)
// ni el presupuesto de tokens del prompt — entra bajo demanda como tool_result.

import { loadPlatformGuide } from '../prompt/kb-loader';
import type { PlatformTopic } from '../schemas/tool-input.schema';

export interface PlatformInfoInput {
  topic: PlatformTopic;
  question?: string;
}

export interface PlatformInfoOutput {
  topic: PlatformTopic;
  /** Título humano de la sección (lo que sigue al slug en el heading del KB). */
  title: string;
  /** Sección markdown completa del KB — la fuente que el modelo debe citar/parafrasear. */
  guide: string;
  /** Trazabilidad del origen del conocimiento (para el modelo y para debugging). */
  source: 'kb/platform-guide.md';
}

/** Heading contractual del KB: `## <slug> — <Título>`. */
const SECTION_HEADING_REGEX = /^## ([a-z-]+) — (.+)$/;

interface GuideSection {
  title: string;
  body: string;
}

let cachedSections: Map<string, GuideSection> | null = null;

/**
 * Parsea el KB en secciones indexadas por slug. Cacheado (el KB es estático en el
 * proceso, igual que loadKb). Exportado solo para los tests de integridad
 * (cada PlatformTopic debe tener sección y viceversa).
 */
export function parsePlatformGuideSections(markdown: string): Map<string, GuideSection> {
  const sections = new Map<string, GuideSection>();
  let current: { slug: string; title: string; lines: string[] } | null = null;
  for (const line of markdown.split('\n')) {
    const heading = line.match(SECTION_HEADING_REGEX);
    if (heading?.[1] && heading[2]) {
      if (current) {
        sections.set(current.slug, { title: current.title, body: current.lines.join('\n').trim() });
      }
      current = { slug: heading[1], title: heading[2].trim(), lines: [] };
      continue;
    }
    current?.lines.push(line);
  }
  if (current) {
    sections.set(current.slug, { title: current.title, body: current.lines.join('\n').trim() });
  }
  return sections;
}

function getSections(): Map<string, GuideSection> {
  if (!cachedSections) {
    cachedSections = parsePlatformGuideSections(loadPlatformGuide());
  }
  return cachedSections;
}

export function handlePlatformInfo(input: PlatformInfoInput): PlatformInfoOutput {
  const section = getSections().get(input.topic);
  if (!section) {
    // Solo alcanzable si el enum y el KB divergen (lo guarda el test de integridad):
    // fail-closed con error claro — el loop lo devuelve como tool_result is_error.
    throw new Error(
      `platform.info: el KB platform-guide.md no tiene sección para el topic "${input.topic}"`,
    );
  }
  return {
    topic: input.topic,
    title: section.title,
    guide: `## ${input.topic} — ${section.title}\n\n${section.body}`,
    source: 'kb/platform-guide.md',
  };
}
