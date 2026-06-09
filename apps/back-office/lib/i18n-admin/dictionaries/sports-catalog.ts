import type { Locale } from '../locales';

// Diccionario de la página Catálogo de deportes del back-office
// (app/admin/(panel)/sports-catalog/page.tsx). Cubre tabs, columnas de tabla,
// botones de creación, y estados empty/error/loading visibles. Los nombres de
// las pestañas (Sports/Disciplines/Exercises/Factors) son etiquetas de producto
// y se mantienen tal cual en `es`. Añadir un idioma = rellenar su clave.

export interface SportsCatalogDict {
  tabs: {
    sports: string;
    disciplines: string;
    exercises: string;
    factors: string;
  };
  create: {
    sport: string;
    discipline: string;
    exercise: string;
    factor: string;
  };
  columns: {
    name: string;
    sport: string;
    category: string;
    scope: string;
    exercises: string;
    requiredFactors: string;
    actions: string;
  };
  actions: {
    edit: string;
  };
  states: {
    loading: string;
    entries: (n: number) => string;
    error: string;
    empty: string;
  };
  scope: {
    allSports: string;
    someSports: (n: number) => string;
  };
  search: { placeholder: string };
}

export const sportsCatalogDict: Record<Locale, SportsCatalogDict> = {
  es: {
    tabs: {
      sports: 'Sports',
      disciplines: 'Disciplines',
      exercises: 'Exercises',
      factors: 'Factors',
    },
    create: {
      sport: 'Nuevo deporte',
      discipline: 'Nueva disciplina',
      exercise: 'Nuevo ejercicio',
      factor: 'Nuevo factor',
    },
    columns: {
      name: 'Nombre',
      sport: 'Deporte',
      category: 'Categoría',
      scope: 'Alcance',
      exercises: 'Ejercicios',
      requiredFactors: 'Factores req.',
      actions: 'Acciones',
    },
    actions: {
      edit: 'Editar',
    },
    states: {
      loading: 'Cargando…',
      entries: (n) => `${n} entradas`,
      error: 'Error al cargar el catálogo',
      empty: 'Sin entradas en el catálogo',
    },
    scope: {
      allSports: 'Todos los deportes',
      someSports: (n) => `${n} deportes`,
    },
    search: { placeholder: 'Buscar…' },
  },
};
