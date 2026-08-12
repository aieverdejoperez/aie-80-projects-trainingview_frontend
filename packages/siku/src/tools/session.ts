// Server-side tool handlers for S1 (Session Generator). SIKU_SPEC.md §7.1.
//
// [Simplification vs. earlier SDD drafts] `session.generate`/`session.refine` take
// `blocks` (the model's own structured tool-call output) as input, not `raw_text`.
// The LLM does the creative generation AS the tool call's `input` (standard Anthropic
// forced-tool-use / structured-output pattern) — these handlers then enrich that
// proposal with LOCAL validation + a notation preview, no further LLM or backend call
// needed. This avoids depending on Pedro's `/sessions/ai-generate` endpoint, whose
// existence is unconfirmed (OQ-SIKU-02), and matches the product decision that early
// generation is "100% LLM" (siku-product memory).

import type { IRDiff, SessionBlock, SikuValidation } from '../schemas/session.schema';
import type { SportSlug } from '../schemas/siku-context.schema';
import { diffBlocks } from './diff';
import { renderNotationPreview } from './notation-renderer';
import { validateSessionBlocks } from './session-validator';

export interface SessionGenerateInput {
  blocks: SessionBlock[];
  sport: SportSlug;
  pool_length_m?: 25 | 50 | 100;
}

export interface SessionGenerateOutput {
  blocks: SessionBlock[];
  warnings: SikuValidation[];
  notation_preview: string;
  is_compilable: boolean;
}

export function handleSessionGenerate(input: SessionGenerateInput): SessionGenerateOutput {
  const { validations, is_compilable } = validateSessionBlocks(input.blocks, input.sport, {
    poolLengthM: input.pool_length_m,
  });
  return {
    blocks: input.blocks,
    warnings: validations,
    notation_preview: renderNotationPreview(input.blocks),
    is_compilable,
  };
}

export interface SessionRefineInput {
  previous_blocks: SessionBlock[];
  blocks: SessionBlock[];
  sport: SportSlug;
  pool_length_m?: 25 | 50 | 100;
}

export interface SessionRefineOutput {
  blocks: SessionBlock[];
  diff: IRDiff[];
  warnings: SikuValidation[];
}

export function handleSessionRefine(input: SessionRefineInput): SessionRefineOutput {
  const { validations } = validateSessionBlocks(input.blocks, input.sport, {
    poolLengthM: input.pool_length_m,
  });
  return {
    blocks: input.blocks,
    diff: diffBlocks(input.previous_blocks, input.blocks),
    warnings: validations,
  };
}

export interface SessionValidateInput {
  blocks: SessionBlock[];
  sport: SportSlug;
  pool_length_m?: 25 | 50 | 100;
}

export function handleSessionValidate(input: SessionValidateInput) {
  return validateSessionBlocks(input.blocks, input.sport, { poolLengthM: input.pool_length_m });
}
