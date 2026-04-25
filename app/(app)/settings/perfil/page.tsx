import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Perfil · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R047"
      title="Perfil"
      subtitle="Datos personales, bio, avatar, handle."
      icon="profile"
      phase="Fase 5"
      artifacts={[
        'PAGE-R047-Profile',
      ]}
    />
  );
}
