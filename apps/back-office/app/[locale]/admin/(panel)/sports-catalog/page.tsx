import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

// `/es/admin/sports-catalog` → primera sub-ruta (`.../sports`). El catálogo se
// divide en 4 sub-rutas reales deep-linkables; esta raíz no tiene tabla propia.
export default function SportsCatalogRoot() {
  redirect(ADMIN_ROUTES.sportsCatalog.sports());
}
