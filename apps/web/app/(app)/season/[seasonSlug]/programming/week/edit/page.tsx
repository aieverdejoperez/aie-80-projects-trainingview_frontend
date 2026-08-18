import { SessionsPageClient } from '../../../sessions/sessions-page-client';

export const metadata = {
  title: 'Edición · Sesiones · TrainingView',
};

// PAGE-R012.C001-session-editor — la ruta `/season/<seasonSlug>/programming/week/edit` muestra
// el planificador semanal + editor SIKU.
export default async function Page({ params }: { params: Promise<{ seasonSlug: string }> }) {
  const { seasonSlug } = await params;
  return <SessionsPageClient seasonSlug={seasonSlug} />;
}
