import type OpenAI from "openai";
import { OpenAiCompatibleProvider } from "./openai-compatible";
import type {
	ProviderStreamParams,
	ProviderTurn,
	SikuModelProvider,
} from "./types";

/**
 * NVIDIA NIM expone un endpoint chat.completions compatible con OpenAI
 * (https://integrate.api.nvidia.com/v1) — mismo patrón que GeminiProvider: delega en
 * OpenAiCompatibleProvider en vez de reimplementar streaming/tool-mapping.
 */
export class NvidiaProvider implements SikuModelProvider {
	readonly name = "nvidia" as const;
	private delegate: OpenAiCompatibleProvider;

	constructor(client: OpenAI) {
		this.delegate = new OpenAiCompatibleProvider(client);
	}

	async streamTurn(params: ProviderStreamParams): Promise<ProviderTurn> {
		return this.delegate.streamTurn(params);
	}
}
