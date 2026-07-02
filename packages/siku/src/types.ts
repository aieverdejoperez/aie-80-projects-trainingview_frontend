// Core non-Zod types shared across packages/siku. Zod schemas + their inferred types
// live in ./schemas — import those when you need runtime validation. This file is for
// shapes that are either pure TS (no wire validation needed) or re-exports for
// ergonomic single-import access from apps/web's route handlers.

export type { SikuSurface, SikuContext, SportSlug } from './schemas/siku-context.schema';
export type { SikuMessage, SikuContentBlock } from './schemas/message.schema';
export type { SessionBlock, IRDiff, SikuValidation } from './schemas/session.schema';

// ─── LLM Router (SIKU_SPEC.md §5) ──────────────────────────────────────────

export type Tier = 'T1' | 'T2' | 'T3';

export interface RoutingDecision {
  model: string;
  maxTokens: number;
  temperature: number;
}

// ─── SSE Streaming Protocol (SIKU_SPEC.md §6) ──────────────────────────────

export type SSEEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'text_done'; text: string }
  | { type: 'tool_call'; id: string; name: string; input: unknown }
  | { type: 'tool_result'; tool_call_id: string; output: unknown; isError: boolean }
  | { type: 'tool_frontend'; id: string; name: string; input: unknown }
  | { type: 'thinking'; delta: string }
  | { type: 'metadata'; model: string; tier: Tier; inputTokens: number; outputTokens: number }
  | { type: 'done' }
  | { type: 'error'; code: string; message: string };

// ─── Tool Registry (shape only — handlers land per-surface in Phase 2+) ───

export interface SikuToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>; // JSON Schema, passed to the Anthropic SDK tools param
  /** Frontend tools are never executed server-side — the SSE stream emits a
   * `tool_frontend` event and waits for the client's follow-up POST with the result. */
  executesOn: 'server' | 'frontend';
}
