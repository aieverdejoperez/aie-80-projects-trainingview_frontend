import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { LineChart } from 'lucide-react';

export function SessionChartTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Análisis Gráfico"
      description="Desglose visual avanzado del progreso de la sesión."
      icon={<LineChart className="h-6 w-6" aria-hidden />}
      ctaLabel="Ver gráfica completa"
      bullets={['Superposición de Pulso vs Potencia.', 'Mapas de calor.']}
    />
  );
}
