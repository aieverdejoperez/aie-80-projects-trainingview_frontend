// MSW handlers — CATÁLOGO DEPORTIVO (SportsCatalog).
//
//   GET /sports-catalog/sports       → Sport[]            (8 deportes canónicos)
//   GET /sports-catalog/disciplines  → SportDiscipline[]  (modalidades, N por deporte)
//
// Espejo ejecutable de los dos endpoints reales de AppApi. Los fixtures cumplen sus
// propios contratos (sports.contract.ts / sports-disciplines.contract.ts) y son
// COHERENTES entre sí: cada `sportId` de una disciplina existe en sports.json, y la
// relación es 1:N de verdad (natación → piscina + aguas abiertas; ciclismo → ruta +
// montaña). Esto es lo que permite que una pantalla pinte deportes y otra modalidades
// sin inventarse listas paralelas.
//
// Los 8 deportes canónicos son los decididos por producto: natación, running, trail,
// ciclismo, fuerza, triatlón, kayak y canoa. Kayak y canoa son deportes SEPARADOS
// (no una sola entrada "piragüismo"), y senderismo NO está en el catálogo — estaba en
// el fixture viejo de disciplinas y se ha retirado aquí.
//
// La URL se resuelve con `getApiBaseUrl()`, nunca leyendo `process.env` directo: sin
// eso MSW no intercepta en modo proxy y las peticiones se escapan al backend real.

import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import sportsDisciplinesFx from "./fixtures/sports-disciplines.json";
import sportsFx from "./fixtures/sports.json";

const API = getApiBaseUrl();

export const sportsCatalogHandlers = [
	http.get(`${API}/sports-catalog/sports`, () => HttpResponse.json(sportsFx)),
	http.get(`${API}/sports-catalog/disciplines`, () =>
		HttpResponse.json(sportsDisciplinesFx),
	),
];
