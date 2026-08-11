import type OpenAI from 'openai';
import { OpenAiCompatibleProvider } from './openai-compatible';
import type { ProviderStreamParams, ProviderTurn, SikuModelProvider } from './types';

export class GeminiProvider implements SikuModelProvider {
  readonly name = 'gemini' as const;
  private delegate: OpenAiCompatibleProvider;

  constructor(client: OpenAI) {
    // Reutilizamos el adaptador OpenAI-compatible ya que Gemini expone una
    // API compatible nativamente (https://generativelanguage.googleapis.com/v1beta/openai/).
    this.delegate = new OpenAiCompatibleProvider(client);
  }

  async streamTurn(params: ProviderStreamParams): Promise<ProviderTurn> {
    return this.delegate.streamTurn(params);
  }
}
