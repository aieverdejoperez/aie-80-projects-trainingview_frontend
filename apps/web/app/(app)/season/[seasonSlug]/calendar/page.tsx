import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ seasonSlug: string }> }) {
  const { seasonSlug } = await params;
  redirect(withSeasonSlug(ROUTES.app.season.bySeason.calendar.programming(), seasonSlug));
}
