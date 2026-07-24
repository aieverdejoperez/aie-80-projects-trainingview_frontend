import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { Bike } from 'lucide-react';

export function SessionMaterialTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Equipamiento"
      description="Material usado durante la sesión (bicicletas, zapatillas, etc)."
      icon={<Bike className="h-6 w-6" aria-hidden />}
      ctaLabel="Gestionar material"
      bullets={['Kilometraje de zapatillas.', 'Componentes de bicicleta.']}
    />
  );
}
