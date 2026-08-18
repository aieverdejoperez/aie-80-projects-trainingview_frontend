import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ seasonSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { seasonSlug } = await params;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) for (const v of value) search.append(key, v);
    else if (value !== undefined) search.set(key, value);
  }

  const target = withSeasonSlug(ROUTES.app.season.bySeason.programming.month(), seasonSlug);
  const qs = search.toString();
  redirect(qs ? `${target}?${qs}` : target);
}
