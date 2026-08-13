// `shared/ui/` is the design-system surface. Three layers:
//   - primitives/  Atomic (Button, Input, Label, Text, Card, Spinner) — pure, no business meaning
//   - composites/  Combinations (FormField) — composites consume primitives only
//   - patterns/    Opinionated layouts (TabBar, KpiStrip) — piezas con criterio decidido
//
// Import from the top of the layer you need. Cross-layer imports are allowed
// upward only (composites can use primitives, but not the other way around).

export * from './primitives';
export * from './composites';
export * from './patterns';

// Icon vive aún en components/ui/icon (legacy). Se re-exporta aquí para que los
// consumidores cross-app (back-office) lo obtengan vía la superficie shared/ui.
export { Icon, type IconName } from '@/components/ui/icon';
