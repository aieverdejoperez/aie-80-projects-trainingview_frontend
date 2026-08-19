// Railway health check target for apps/siku-service.
//
// [2026-08-19] Con CORS. Descubierto usando la app con un navegador real: el harness
// (y cualquier cliente cross-origin, que son TODOS desde que este servicio se separó de
// apps/web) pinta un semáforo de estado leyendo este endpoint, y el navegador bloqueaba
// la respuesta por falta de Access-Control-Allow-Origin. El semáforo se quedaba en rojo
// con el servicio perfectamente sano: un estado pintado que nadie puede actualizar, que
// es peor que no pintarlo. curl no lo veía — CORS solo lo aplica el navegador, así que
// esto solo podía salir ejercitando la pantalla de verdad.
//
// No expone nada nuevo: la respuesta sigue siendo `{status:"ok"}` fija, y withCors solo
// autoriza los orígenes de SIKU_ALLOWED_ORIGINS. El health check de Railway no manda
// cabecera Origin y no le afecta.

import { handlePreflight, withCors } from "../siku/_lib/cors";

export function OPTIONS(request: Request): Response {
	return handlePreflight(request);
}

export function GET(request: Request): Response {
	return withCors(Response.json({ status: "ok" }), request);
}
