import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Mi Equipo · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R015"
      title="Mi Equipo"
      subtitle="Vista coach: 12 atletas, MRR, plan progress, SIKU scores."
      icon="team"
      phase="Fase 4"
      artifacts={[
        'PAGE-R015-MyTeam',
        'CMP-R015-TEAM-Roster',
      ]}
    />
  );
}
