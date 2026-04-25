import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Gamificacion · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R027"
      title="Gamificacion"
      subtitle="XP, niveles, logros, leaderboard."
      icon="game"
      phase="Fase 5"
      artifacts={[
        'PAGE-R027-Gamification',
      ]}
    />
  );
}
