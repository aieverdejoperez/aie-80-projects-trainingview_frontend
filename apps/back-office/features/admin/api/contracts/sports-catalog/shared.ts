// API contract: Sports Catalog admin (Catálogo de deportes).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   BE-REAL · El módulo SportsCatalog del backend YA implementa estos endpoints
//     de verdad en BackofficeApi. Grupo base real: /api/v1/backoffice/sports-catalog
//     (el apiClient añade el prefijo /api[/v1] una vez; aquí los paths van sin él,
//     igual que el resto de contracts admin — ej. dictionaries.contract.ts).
//
//   Endpoints GET lista mapeados (BackofficeApi · SportsCatalog/*Endpoints.cs):
//     GET /sports                      → SportEndpoints.cs       · SportView(Id, Name)
//     GET /disciplines                 → DisciplineEndpoints.cs  · DisciplineView(Id, SportId, Name, ExerciseIds[], MetricIds[])
//     GET /exercises                   → ExerciseEndpoints.cs    · ExerciseView(Id, SportId, Name, RequiredFactorIds[])
//     GET /factors                     → FactorEndpoints.cs      · FactorView(Id, CategoryId, Name, ApplicableSportIds[], AppliesToAllSports)
//     GET /metrics                     → MetricsEndpoints.cs     · MetricView(Id, Name, Measure)
//     GET /training-factor-categories  → TrainingFactorCategoryEndpoints.cs · TrainingFactorCategoryView(Id, Name)
//     GET /locales                     → SupportedLocaleEndpoints.cs · SupportedLocalesView { Items: SupportedLocaleView[] }
//
//   Mutaciones CRUD (BE-REAL · *Endpoints.cs MapPost/MapPut · commands CreateX/UpdateX):
//     POST /sports          {name,code,colorHex?}                    · PUT /sports/{id}          {id,name,code,colorHex?}
//     `colorHex` tiene tres lecturas (omitido/null · '' · '#RRGGBB'): ver el
//     bloque sobre SportColorInput más abajo antes de tocarlo.
//     POST /disciplines     {sportId,name,code,exerciseIds?,metricIds?} · PUT /disciplines/{id}   {id,sportId,name,code,exerciseIds?,metricIds?}
//     POST /exercises       {sportId,name,requiredFactorIds?}        · PUT /exercises/{id}       {id,sportId,name,requiredFactorIds?}
//     POST /factors         {categoryId,name,applicableSportIds?}    · PUT /factors/{id}         {id,categoryId,name,applicableSportIds?}
//     POST /metrics         {name,measure}                            · PUT /metrics/{id}         {id,name,measure}
//   El POST devuelve la entidad creada (con su id); el PUT devuelve la entidad
//   actualizada. Ambos reusan los *View → reusamos los schemas read aquí.
//
//   Baja reversible (BE-PENDIENTE · se implementa en paralelo en el backend):
//     PUT /sports/{id}/active        {isActive}
//     PUT /disciplines/{id}/active   {isActive}
//   NO existe borrado y no debe existir: las actividades del usuario referencian la
//   modalidad por Guid SIN clave ajena entre esquemas, así que un DELETE corrompería
//   el histórico en silencio. Una entrada dada de baja desaparece de los selectores
//   de la app, pero el histórico sigue resolviendo su nombre.
//
//   El host serializa camelCase (Program.cs JsonNamingPolicy.CamelCase) → los
//   campos Zod van en camelCase.

import { apiClient } from "@shared/api";
import { z } from "zod";
import { readBackofficeJson } from "../api-error";

export const GROUP = "backoffice/sports-catalog";
export const CatalogCodeSchema = z
	.string({ required_error: "El código es obligatorio" })
	.trim()
	.min(1, "El código es obligatorio")
	.regex(
		/^[a-z0-9]+(?:-[a-z0-9]+)*$/,
		"El código solo admite minúsculas, números y guiones simples",
	);
