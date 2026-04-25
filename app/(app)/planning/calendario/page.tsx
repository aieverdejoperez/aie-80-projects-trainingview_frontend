import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Calendario · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R011"
      title="Calendario"
      subtitle="Vista mensual/semanal con drag & drop de sesiones."
      icon="calendar"
      phase="Fase 4"
      artifacts={[
        'PAGE-R011-Calendar',
        'CMP-R011-CAL-MonthGrid',
        'CMP-R011-CAL-DraggableSession',
      ]}
    />
  );
}
