// API contract: Sports Catalog admin (Catálogo de deportes).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   BE-REAL · El módulo SportsCatalog del backend YA implementa estos endpoints
//     de verdad en BackofficeApi. Grupo base real: /api/v1/backoffice/sports-catalog
//     (el apiClient añade el prefijo /api[/v1] una vez; aquí los paths van sin él,
//     igual que el resto de contracts admin — ej. dictionaries.contract.ts).
//
//   Endpoints GET lista mapeados (BackofficeApi · SportsCatalog/*Endpoints.cs):
//     GET /sports       → SportEndpoints.cs       · SportView(Id, Name)
//     GET /disciplines  → DisciplineEndpoints.cs  · DisciplineView(Id, SportId, Name, ExerciseIds[])
//     GET /exercises    → ExerciseEndpoints.cs    · ExerciseView(Id, SportId, Name, RequiredFactorIds[])
//     GET /factors      → FactorEndpoints.cs      · FactorView(Id, CategoryId, Name, ApplicableSportIds[], AppliesToAllSports)
//     GET /locales      → SupportedLocaleEndpoints.cs · SupportedLocalesView { Items: SupportedLocaleView[] }
//
//   El host serializa camelCase (Program.cs JsonNamingPolicy.CamelCase) → los
//   campos Zod van en camelCase. MVP read-only: solo los GET de lista.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ── Sports ──────────────────────────────────────────────────────────────────
export const SportSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
  })
  .strict();
export type Sport = z.infer<typeof SportSchema>;

export async function fetchSports(): Promise<Sport[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/sports', { throwHttpErrors: false })
    .json();
  return z.array(SportSchema).parse(response);
}

// ── Disciplines ─────────────────────────────────────────────────────────────
export const DisciplineSchema = z
  .object({
    id: z.string().uuid(),
    sportId: z.string().uuid(),
    name: z.string(),
    exerciseIds: z.array(z.string().uuid()),
  })
  .strict();
export type Discipline = z.infer<typeof DisciplineSchema>;

export async function fetchDisciplines(): Promise<Discipline[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/disciplines', { throwHttpErrors: false })
    .json();
  return z.array(DisciplineSchema).parse(response);
}

// ── Exercises ───────────────────────────────────────────────────────────────
export const ExerciseSchema = z
  .object({
    id: z.string().uuid(),
    sportId: z.string().uuid(),
    name: z.string(),
    requiredFactorIds: z.array(z.string().uuid()),
  })
  .strict();
export type Exercise = z.infer<typeof ExerciseSchema>;

export async function fetchExercises(): Promise<Exercise[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/exercises', { throwHttpErrors: false })
    .json();
  return z.array(ExerciseSchema).parse(response);
}

// ── Factors ─────────────────────────────────────────────────────────────────
export const FactorSchema = z
  .object({
    id: z.string().uuid(),
    categoryId: z.string().uuid(),
    name: z.string(),
    applicableSportIds: z.array(z.string().uuid()),
    appliesToAllSports: z.boolean(),
  })
  .strict();
export type Factor = z.infer<typeof FactorSchema>;

export async function fetchFactors(): Promise<Factor[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/factors', { throwHttpErrors: false })
    .json();
  return z.array(FactorSchema).parse(response);
}

// ── Supported locales (trivial · opcional) ──────────────────────────────────
export const SupportedLocaleSchema = z
  .object({
    code: z.string(),
    label: z.string(),
    fallbackLocale: z.string().nullable(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int(),
  })
  .strict();
export type SupportedLocale = z.infer<typeof SupportedLocaleSchema>;

export const SupportedLocalesViewSchema = z
  .object({
    items: z.array(SupportedLocaleSchema),
  })
  .strict();

export async function fetchSupportedLocales(): Promise<SupportedLocale[]> {
  const response = await apiClient
    .get('backoffice/sports-catalog/locales', { throwHttpErrors: false })
    .json();
  return SupportedLocalesViewSchema.parse(response).items;
}
