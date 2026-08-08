// @vitest-environment node
//
// Tool `platform.info` (petición Carles 2026-07-03 — info de plataforma por función
// independiente). Guardas: (1) integridad KB ↔ enum (cada PlatformTopic tiene sección
// en platform-guide.md y viceversa — el formato `## <slug> — <Título>` es contractual);
// (2) handler determinista con salida trazable; (3) input Zod estricto (patrón F1);
// (4) registro del tool en las 3 superficies como server tool.

import { loadPlatformGuide } from '@tv/siku/prompt';
import { PlatformInfoInputSchema, PlatformTopicSchema } from '@tv/siku/schemas';
import { getToolsForSurface } from '@tv/siku/tools';
// Subpath propio (server-only): platform-info importa kb-loader (node:fs) y NO vive
// en el barrel '@tv/siku/tools' que consumen componentes client — ver tools/index.ts.
import { handlePlatformInfo, parsePlatformGuideSections } from '@tv/siku/tools/platform-info';
import { describe, expect, it } from 'vitest';

const TOPICS = PlatformTopicSchema.options;

describe('platform-guide.md ↔ PlatformTopicSchema (integridad contractual)', () => {
  const sections = parsePlatformGuideSections(loadPlatformGuide());

  it('cada topic del enum tiene sección en el KB', () => {
    for (const topic of TOPICS) {
      expect(sections.has(topic), `falta la sección "## ${topic} — …" en platform-guide.md`).toBe(
        true,
      );
    }
  });

  it('el KB no tiene secciones huérfanas (slug sin topic en el enum)', () => {
    for (const slug of sections.keys()) {
      expect(TOPICS).toContain(slug);
    }
  });

  it('cada sección tiene título y cuerpo no vacío', () => {
    for (const [slug, section] of sections) {
      expect(section.title.length, `sección "${slug}" sin título`).toBeGreaterThan(0);
      expect(section.body.length, `sección "${slug}" sin contenido`).toBeGreaterThan(100);
    }
  });
});

describe('handlePlatformInfo (determinista, sin LLM interno)', () => {
  it('devuelve la sección del topic con título, guía y fuente', () => {
    const output = handlePlatformInfo({ topic: 'calendario' });
    expect(output.topic).toBe('calendario');
    expect(output.title.length).toBeGreaterThan(0);
    expect(output.guide).toContain('## calendario — ');
    expect(output.guide).toContain('/planning/calendar');
    expect(output.source).toBe('kb/platform-guide.md');
  });

  it('es determinista: dos llamadas iguales → misma salida', () => {
    expect(handlePlatformInfo({ topic: 'temporadas' })).toEqual(
      handlePlatformInfo({ topic: 'temporadas' }),
    );
  });

  it('la guía de sesiones documenta rutas de UI reales', () => {
    const output = handlePlatformInfo({ topic: 'sesiones' });
    expect(output.guide).toContain('/planning/sessions');
  });
});

describe('PlatformInfoInputSchema (validación estricta — patrón F1)', () => {
  it('acepta topic válido con question acotada', () => {
    expect(
      PlatformInfoInputSchema.safeParse({
        topic: 'zonas',
        question: '¿Qué es Z3?',
      }).success,
    ).toBe(true);
  });

  it('rechaza topic fuera del enum', () => {
    expect(PlatformInfoInputSchema.safeParse({ topic: 'facturacion' }).success).toBe(false);
  });

  it('rechaza question de más de 300 caracteres', () => {
    expect(
      PlatformInfoInputSchema.safeParse({
        topic: 'inicio',
        question: 'x'.repeat(301),
      }).success,
    ).toBe(false);
  });
});

describe('registro en el registry (defensa LLM06)', () => {
  it.each(['session_generator', 'plan_mutator', 'monitoring_reader'] as const)(
    'platform.info está registrado como server tool en %s',
    (surface) => {
      const tool = getToolsForSurface(surface).find((t) => t.name === 'platform.info');
      expect(tool).toBeDefined();
      expect(tool?.executesOn).toBe('server');
    },
  );

  it('el enum del JSON Schema del registry coincide con PlatformTopicSchema', () => {
    const tool = getToolsForSurface('session_generator').find((t) => t.name === 'platform.info');
    const properties = tool?.inputSchema.properties as { topic?: { enum?: string[] } } | undefined;
    expect(properties?.topic?.enum).toEqual([...TOPICS]);
  });
});
