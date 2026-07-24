import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { Activity } from 'lucide-react';

export function SessionPerformanceTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Performance metrics"
      description="Métricas avanzadas de rendimiento calculadas por TrainingView."
      icon={<Activity className="h-6 w-6" aria-hidden />}
      ctaLabel="Analizar rendimiento"
      bullets={["W' balance.", 'Eficiencia aeróbica.', 'Fatigue rate.']}
    />
  );
}
