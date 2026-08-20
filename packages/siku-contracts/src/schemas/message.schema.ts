// SikuMessage — conversation turn shape, shared between the client (message history
// sent on every POST /api/siku/stream) and the server (agentic loop). SIKU_SPEC.md §10.1.
//
// Content blocks follow the Anthropic Messages API shape (text / tool_use / tool_result)
// since the agentic loop (Phase 2, packages/siku/src/streaming/agentic-loop.ts) drives
// the Anthropic SDK directly. Kept intentionally minimal for Foundation — no image/document
// blocks yet, add them when a surface actually needs multi-modal input.

import { z } from "zod";

export const SikuTextBlockSchema = z.object({
	type: z.literal("text"),
	text: z.string(),
});

export const SikuToolUseBlockSchema = z.object({
	type: z.literal("tool_use"),
	id: z.string(),
	name: z.string(),
	input: z.unknown(),
	extra_content: z.unknown().optional(),
});

export const SikuToolResultBlockSchema = z.object({
	type: z.literal("tool_result"),
	tool_use_id: z.string(),
	content: z.string(),
	is_error: z.boolean().optional(),
});

export const SikuContentBlockSchema = z.union([
	SikuTextBlockSchema,
	SikuToolUseBlockSchema,
	SikuToolResultBlockSchema,
]);
export type SikuContentBlock = z.infer<typeof SikuContentBlockSchema>;

export const SikuMessageSchema = z.object({
	id: z.string().optional(),
	role: z.enum(["user", "assistant", "tool"]),
	content: z.union([z.string(), z.array(SikuContentBlockSchema)]),
	tool_call_id: z.string().optional(), // present when role === 'tool'
});
export type SikuMessage = z.infer<typeof SikuMessageSchema>;
