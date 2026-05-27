import { redirect } from 'next/navigation';

export default function BackofficeIndexPage() {
  redirect('/admin/login');
}
