import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// El calendario "a secas" no es una pantalla: es el atajo a la vista de programación.
//
// El QUERY STRING SE ARRASTRA a propósito. `redirect()` no lo conserva, y todo lo que
// dice a quién y qué se está mirando viaja precisamente ahí: `?athlete=` (el sujeto,
// lib/coaching/subject.ts) y el `new=1&date=` con el que se abre el modal de nueva
// sesión. Sin esto, "Programar sesión" desde la ficha de un atleta aterrizaba en el
// calendario del propio entrenador y sin modal — el salto se comía la intención entera.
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

  const target = withSeasonSlug(ROUTES.app.season.bySeason.programming.programming(), seasonSlug);
  const qs = search.toString();
  redirect(qs ? `${target}?${qs}` : target);
}
