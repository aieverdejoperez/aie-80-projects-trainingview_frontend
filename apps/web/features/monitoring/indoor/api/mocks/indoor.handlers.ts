// MSW handlers — monitoring/indoor (pantalla R019 · sesión indoor en vivo).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend NO expone esta ruta. El contrato Zod (.strict()) + este
// mock SON la spec ejecutable. El fixture incluye una sesión live de ejemplo (para el
// caso null bastaría devolver { live: null }).

import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import indoorLiveFx from "./fixtures/indoor-live.json";

const API = getApiBaseUrl();

export const indoorHandlers = [
	// GET monitoring/indoor/live → IndoorLiveResponse ({ live: ... | null })
	http.get(`${API}/monitoring/indoor/live`, () =>
		HttpResponse.json(indoorLiveFx),
	),
];
