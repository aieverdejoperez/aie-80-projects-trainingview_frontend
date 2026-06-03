import { StubPage } from '@/components/dashboard/stub-page';

// PAGE-R021-public-profile — Perfil público de usuario por handle (/u/[handle]).
// FASE 2G: ruta modelada en el registro (lib/routes/config.ts → ROUTES.app.publicProfile)
// y reservado el namespace. La UI real está pendiente del mockup de Laurent
// (regla laurent-first del handbook); hoy renderiza el placeholder StubPage.

export const metadata = {
  title: 'Perfil público · TrainingView',
};

export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return (
    <StubPage
      frameId="R021"
      title={`@${handle}`}
      subtitle="Perfil público del usuario: bio, deportes, logros, actividad reciente y badges. Pendiente del diseño de Laurent."
      icon="profile"
      phase="Fase 2G"
      artifacts={[
        'CMP-R021-PROFILE-Header',
        'CMP-R021-PROFILE-SportsBadges',
        'CMP-R021-PROFILE-ActivityFeed',
        'API-GET-users-by-handle',
      ]}
    />
  );
}
