// shared/people — vocabulario de PERSONAS, transversal a todo el producto.
//
// Punto de entrada único: los consumidores importan de `@/shared/people`, nunca de los
// archivos internos. Mismo criterio que `shared/permissions`.

export {
  PROFESSIONAL_KINDS,
  ProfessionalKindSchema,
  trainsSports,
} from './professional-kind';
export type { ProfessionalKind } from './professional-kind';
