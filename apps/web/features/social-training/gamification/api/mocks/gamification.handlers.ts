// MSW handlers — SOCIAL TRAINING · GAMIFICACIÓN (R027).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy este endpoint.
// Este handler es la spec ejecutable que permite desarrollar la pantalla de
// gamificación sin backend. Contrato:
// gamification/api/contracts/gamification.contract.ts.
//   GET social-training/gamification → resumen (level, xp, badges, streak, rank)

import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import gamificationFx from "./fixtures/gamification.json";

const API = getApiBaseUrl();

export const gamificationHandlers = [
	// GET social-training/gamification → resumen del usuario
	http.get(`${API}/social-training/gamification`, () =>
		HttpResponse.json(gamificationFx),
	),
];
