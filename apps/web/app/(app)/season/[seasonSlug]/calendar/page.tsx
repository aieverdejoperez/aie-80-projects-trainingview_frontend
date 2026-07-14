import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ seasonSlug: string }> }) {
  const { seasonSlug } = await params;
  redirect(ROUTES.app.season.bySeason.calendar.programming({ seasonSlug }));
}
