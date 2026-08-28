// MSW handlers — monitoring/streaming (pantalla R022 · streaming).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend NO expone esta ruta. El contrato Zod (.strict()) + este
// mock SON la spec ejecutable. Fixture con streaming disponible (para el caso no
// disponible bastaría devolver { available: false }).

import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import streamingConfigFx from "./fixtures/streaming-config.json";

const API = getApiBaseUrl();

export const streamingHandlers = [
	// GET monitoring/streaming/config → StreamingConfigResponse
	http.get(`${API}/monitoring/streaming/config`, () =>
		HttpResponse.json(streamingConfigFx),
	),
];
