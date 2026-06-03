import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

export default function BackofficeIndexPage() {
  redirect(ADMIN_ROUTES.login());
}
