import { LibraryRedirect } from '@/features/planning/library';

// Legacy: /season/<seasonSlug>/library → /library (la biblioteca es transversal,
// se sacó de la sección temporada; decisión Carles 2026-07-09).
export const metadata = {
  title: 'Biblioteca · TrainingView',
};

export default function Page() {
  return <LibraryRedirect />;
}
