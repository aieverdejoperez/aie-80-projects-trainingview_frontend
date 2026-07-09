import { LibraryRedirect } from '@/features/planning/library';

// Legacy sin slug: /season/library → /library (biblioteca sacada de la sección
// temporada; es transversal — decisión Carles 2026-07-09).
export const metadata = {
  title: 'Biblioteca · TrainingView',
};

export default function Page() {
  return <LibraryRedirect />;
}
