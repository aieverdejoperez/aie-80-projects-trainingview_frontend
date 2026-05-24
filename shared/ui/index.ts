// `shared/ui/` is the design-system surface. Three layers:
//   - primitives/  Atomic (Button, Input, Label, Text, Card, Spinner) — pure, no business meaning
//   - composites/  Combinations (FormField) — composites consume primitives only
//   - patterns/    Opinionated layouts (EmptyState, PageHeader) — pending
//
// Import from the top of the layer you need. Cross-layer imports are allowed
// upward only (composites can use primitives, but not the other way around).

export * from './primitives';
export * from './composites';
