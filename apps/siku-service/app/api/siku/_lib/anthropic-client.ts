// Lazy Anthropic client. `ANTHROPIC_API_KEY` is a pure server secret — never
// `NEXT_PUBLIC_*`. We do NOT crash the whole service at boot if it's missing — the
// error surfaces only when a Siku endpoint is actually invoked, as a clean SSE `error`
// event.

import Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

export class MissingAnthropicKeyError extends Error {
  constructor() {
    super('ANTHROPIC_API_KEY no está configurada en este entorno.');
    this.name = 'MissingAnthropicKeyError';
  }
}

export function getAnthropicClient(): Anthropic {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new MissingAnthropicKeyError();
  client = new Anthropic({ apiKey });
  return client;
}
