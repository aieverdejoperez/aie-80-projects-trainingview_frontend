import { LibraryContainer } from '@/features/planning/library';

// Biblioteca de sesiones/plantillas — ruta TOP-LEVEL /library (transversal, no de
// temporada; decisión Carles 2026-07-09). Las viejas /season/*/library redirigen aquí.
export const metadata = {
  title: 'Biblioteca · TrainingView',
};

export default function Page() {
  return <LibraryContainer />;
}
