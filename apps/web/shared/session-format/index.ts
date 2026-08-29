// shared/session-format — vocabulario y ORDEN canónico de una sesión de entrenamiento.
// Vive en shared/ y no en una feature porque lo consumen calendario, sesiones y
// biblioteca, y una feature no puede importar de otra (regla B1).
export {
  EXECUTION_ONLY_METRICS,
  SESSION_FIELD_LABEL,
  SESSION_FIELD_ORDER,
  SESSION_TOTAL_LABEL,
  SESSION_TOTALS_ORDER,
  orderSessionFields,
  orderSessionTotals,
} from './session-field-order';
export type {
  OrderedField,
  SessionField,
  SessionTotal,
} from './session-field-order';

// Lenguaje visual compartido: carril de repetición + línea de trabajo. Salió de la
// biblioteca y vive aquí para que el editor de sesiones renderice con lo MISMO.
export { RepeatRail, WorkLine, WorkSep, WorkSet, railTint } from './work-line';
export type { WorkBlockRailVM, WorkLineVM } from './work-line';

// Campos del formulario de creación de un paso, por deporte.
export {
  resolveSportFieldConfig,
  sportHasStepEditor,
} from './sport-field-catalog';
export type { SportFieldConfig, VolumeUnit } from './sport-field-catalog';
