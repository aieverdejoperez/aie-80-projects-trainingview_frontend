import { SessionAssistantContainer } from '@/features/planning/sessions';

export const metadata = {
  title: 'Asistente SIKU · TrainingView',
};

// PAGE-R012.C005-session-assistant — la ruta `/season/<seasonSlug>/sessions/create/assistant`
// para interactuar con la IA de creación de sesiones.
export default async function AssistantPage({
  params,
}: {
  params: Promise<{ seasonSlug: string }>;
}) {
  const resolvedParams = await params;
  return <SessionAssistantContainer seasonSlug={resolvedParams.seasonSlug} />;
}
