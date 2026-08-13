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

// Identidad de persona: el id ÚNICO con el que se cruzan coaches, atletas, staff y
// concesiones. Ver `person-ref.ts` para el hueco que cierra.
export { PersonRefSchema } from './person-ref';
export type { PersonRef } from './person-ref';
