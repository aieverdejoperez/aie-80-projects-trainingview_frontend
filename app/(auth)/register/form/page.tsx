import { redirect } from 'next/navigation';

// LEGACY R01.C07 — el flujo unificado vive en /register (R002.C006). Esta ruta se
// mantiene por compatibilidad con bookmarks y links externos previos al 2026-04-25.
// Redirect server-side preserva ?intent= y otros query params al destino.
export default async function LegacyRegisterFormRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') qs.set(key, value);
  }
  const target = qs.size > 0 ? `/register?${qs.toString()}` : '/register';
  redirect(target);
}
