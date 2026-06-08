import { AdminShell } from '@/components/admin/admin-shell';
import { ExerciseCatalogManager } from '@/components/admin/exercise-catalog-manager';

// R25.C21 · Catálogo de ejercicios.
export default function AdminExercisesPage() {
  return (
    <AdminShell pageTitle="Ejercicios" crumb="R25.C21">
      <ExerciseCatalogManager />
    </AdminShell>
  );
}
