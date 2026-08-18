// MSW handlers — monitoring/outdoor (pantalla R018 · sesión outdoor en vivo).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend NO expone esta ruta. El contrato Zod (.strict()) + este
// mock SON la spec ejecutable. El fixture incluye una sesión live de ejemplo (para el
// caso null bastaría devolver { live: null }).

import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import outdoorLiveFx from "./fixtures/outdoor-live.json";

const API = getApiBaseUrl();

export const outdoorHandlers = [
	// GET monitoring/outdoor/live → OutdoorLiveResponse ({ live: ... | null })
	http.get(`${API}/monitoring/outdoor/live`, () =>
		HttpResponse.json(outdoorLiveFx),
	),
];
