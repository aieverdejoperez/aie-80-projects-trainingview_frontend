// Patterns — composiciones con criterio ya decidido. A diferencia de las primitivas, un
// pattern NO es neutro: lleva dentro una decisión de producto (qué forma tiene una pestaña,
// qué forma tiene una banda de indicadores) para que esa decisión viva en UN sitio.
//
// El motivo por el que esta capa existe está medido: sin ella había 18 barras de pestañas
// y ~20 bandas de KPI escritas a mano, y la misma pieza se veía distinta en dos pantallas
// seguidas. Una regla escrita en una guía se olvida; un componente importable, no.

export { TabBar, tabPanelProps } from './tab-bar';
export type { TabBarProps, TabItem } from './tab-bar';

export { KpiStrip } from './kpi-strip';
export type { KpiStripProps, KpiItem } from './kpi-strip';

export {
  IntensityZonesMatrixTable,
  formatMatrixRange,
  zonePillStyle,
} from './intensity-zones-matrix-table';
export type {
  IntensityZonesMatrixTableProps,
  IntensityZonesMatrixTableStrings,
  MatrixMetricColumn,
  MatrixSubzoneRow,
  MatrixZoneGroup,
  RangeBoundaryValue,
  RangeDraft,
} from './intensity-zones-matrix-table';
