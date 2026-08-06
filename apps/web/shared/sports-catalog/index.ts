// shared/sports-catalog — superficie pública del CATÁLOGO DEPORTIVO.
//
// Dato de referencia transversal: deportes y sus modalidades (disciplinas) tal como
// los define el backend en SportsCatalog. Vive en `shared/` porque lo necesitan
// varias features a la vez (planning, onboarding, performance, seasons) y la regla B1
// prohíbe que una feature importe de otra — mientras esto vivía dentro de
// `features/planning/activities/` el resto tenía que inventarse su propia lista, que
// es justo el desajuste que hay hoy en la app.
//
// Punto de entrada ÚNICO: los consumidores importan de `@/shared/sports-catalog`,
// nunca de los archivos internos. Todo named export, sin defaults.
//
// Los handlers MSW NO se exportan aquí: los consume el agregador de mocks
// (lib/api/mocks/{browser,server}.ts) importando `sports-catalog.handlers` directo,
// para que el código de producto no arrastre msw en su grafo de imports.

export {
  SportSchema,
  SportsResponseSchema,
  getSports,
} from './sports.contract';
export type { Sport, SportsResponse } from './sports.contract';

export {
  SportDisciplineSchema,
  SportsDisciplinesResponseSchema,
  getSportsDisciplines,
} from './sports-disciplines.contract';
export type { SportDiscipline, SportsDisciplinesResponse } from './sports-disciplines.contract';
export { getCatalogExercises } from './sports-exercises.contract';
export type {
  CatalogExercise,
  CatalogExerciseVariant,
  CatalogExercisesResponse,
} from './sports-exercises.contract';

export {
  SPORTS_CATALOG_QUERY_KEY,
  useSportDisciplinesQuery,
  useSportsQuery,
  useCatalogExercisesQuery,
} from './use-sports-catalog';

// Presentación (icono estático del FE + color servido por el catálogo). Vive aquí y
// no en cada pantalla para que la regla "deporte desconocido → neutro" sea una sola,
// y no seis mapas escritos a mano que caen cada uno a un deporte distinto.
export {
  NEUTRAL_SPORT_COLOR,
  DEFAULT_SPORT_COLORS,
  defaultSportColor,
  useSportColorResolver,
  isNeutralSportColor,
  normalizeSportCode,
  sportColor,
  sportColorFromHex,
  sportGlyphForCode,
} from './sport-presentation';
