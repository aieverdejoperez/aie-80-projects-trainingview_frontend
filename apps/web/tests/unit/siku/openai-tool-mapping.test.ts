// @vitest-environment node
//
// Mapping de tools y mensajes al formato OpenAI (Nivel 1 — SIKU_LEARNING_SPEC.md §6.3):
// - Registry → function calling: mismo JSON Schema que guía a Anthropic, nombre
//   saneado `.` → `__` (OpenAI exige ^[a-zA-Z0-9_-]+$) y reversible sin pérdida para
//   TODOS los tools registrados de TODAS las superficies.
// - Conversación neutra → chat.completions: system primero, tool_use → tool_calls,
//   tool_result → mensajes role 'tool' pegados al assistant que los pidió.

import { toOpenAiMessages } from '@tv/siku/providers';
import {
  fromOpenAiFunctionName,
  getToolsForSurface,
  toOpenAiFunctionName,
  toOpenAiToolParam,
} from '@tv/siku/tools';
import type { SikuSurface } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const SURFACES: SikuSurface[] = ['session_generator', 'plan_mutator', 'monitoring_reader'];

describe('toOpenAiToolParam (registry → function calling)', () => {
  it('todos los tools de todas las superficies producen nombres OpenAI-válidos y reversibles', () => {
    for (const surface of SURFACES) {
      for (const tool of getToolsForSurface(surface)) {
        const param = toOpenAiToolParam(tool);
        expect(param.type).toBe('function');
        // Regla dura de la API OpenAI (y compatibles) para nombres de función.
        expect(param.function.name).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
        // Round-trip sin pérdida: lo que el modelo emite vuelve al nombre del registry.
        expect(fromOpenAiFunctionName(param.function.name)).toBe(tool.name);
        // El JSON Schema es EL MISMO objeto del registry (la validación estricta
        // sigue siendo Zod en el loop — el schema solo guía al modelo).
        expect(param.function.parameters).toBe(tool.inputSchema);
        expect(param.function.description).toBe(tool.description);
      }
    }
  });

  it('sanea el punto: session.generate ↔ session__generate (los _ simples no se tocan)', () => {
    expect(toOpenAiFunctionName('session.generate')).toBe('session__generate');
    expect(toOpenAiFunctionName('session.apply_blocks')).toBe('session__apply_blocks');
    expect(fromOpenAiFunctionName('session__apply_blocks')).toBe('session.apply_blocks');
  });
});

describe('toOpenAiMessages (conversación neutra → chat.completions)', () => {
  it('system primero y strings tal cual', () => {
    const out = toOpenAiMessages('eres siku', [
      { role: 'user', content: 'hazme 8x50' },
      { role: 'assistant', content: 'voy' },
    ]);
    expect(out).toEqual([
      { role: 'system', content: 'eres siku' },
      { role: 'user', content: 'hazme 8x50' },
      { role: 'assistant', content: 'voy' },
    ]);
  });

  it('assistant con text+tool_use → content + tool_calls; tool_result → role tool ANTES del texto user', () => {
    const out = toOpenAiMessages('sys', [
      { role: 'user', content: 'genera' },
      {
        role: 'assistant',
        content: [
          { type: 'text', text: 'Genero la sesión.' },
          {
            type: 'tool_use',
            id: 'call_1',
            name: 'session.generate',
            input: { sport: 'swimming' },
          },
        ],
      },
      {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'call_1',
            content: '{"ok":true}',
          },
          { type: 'text', text: 'ahora hazla más corta' },
        ],
      },
    ]);

    expect(out).toEqual([
      { role: 'system', content: 'sys' },
      { role: 'user', content: 'genera' },
      {
        role: 'assistant',
        content: 'Genero la sesión.',
        tool_calls: [
          {
            id: 'call_1',
            type: 'function',
            function: {
              name: 'session__generate',
              arguments: '{"sport":"swimming"}',
            },
          },
        ],
      },
      // El mensaje tool va INMEDIATAMENTE tras el assistant con tool_calls (regla
      // de la API); el texto user restante viaja detrás como mensaje propio.
      { role: 'tool', tool_call_id: 'call_1', content: '{"ok":true}' },
      { role: 'user', content: 'ahora hazla más corta' },
    ]);
  });

  it('assistant solo-tools → content null (sin texto vacío)', () => {
    const out = toOpenAiMessages('sys', [
      {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 'c1',
            name: 'platform.info',
            input: { topic: 'inicio' },
          },
        ],
      },
    ]);
    expect(out[1]).toMatchObject({ role: 'assistant', content: null });
  });

  it('preserva extra_content en tool_use para compatibilidad con Gemini thought_signature', () => {
    const thought = { google: { thought_signature: 'sig123' } };
    const out = toOpenAiMessages('sys', [
      {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 'c1',
            name: 'athlete.get_profile',
            input: {},
            extra_content: thought,
          },
        ],
      },
    ]);
    expect(out[1]).toEqual({
      role: 'assistant',
      tool_calls: [
        {
          id: 'c1',
          type: 'function',
          function: {
            name: 'athlete__get_profile',
            arguments: '{}',
          },
          extra_content: thought,
        },
      ],
    });
  });
});
