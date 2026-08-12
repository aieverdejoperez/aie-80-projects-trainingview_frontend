import { SessionsPageClient } from './sessions-page-client';

export const metadata = {
  title: 'Sesiones · TrainingView',
};

// PAGE-R012.C001-session-editor — la ruta `/season/<seasonSlug>/sessions` muestra
// el editor SIKU como vista por defecto. La gestión múltiple (listado/biblioteca)
// vive en `/season/<seasonSlug>/library` (R011.C020).
export default async function Page({ params }: { params: Promise<{ seasonSlug: string }> }) {
  const { seasonSlug } = await params;
  return <SessionsPageClient seasonSlug={seasonSlug} />;
}
