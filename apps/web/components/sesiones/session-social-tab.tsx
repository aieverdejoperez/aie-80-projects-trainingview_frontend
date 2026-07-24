import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { Users } from 'lucide-react';

export function SessionSocialTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Social & Interacciones"
      description="Aquí podrás ver los me gusta, comentarios y la interacción de otros atletas en esta sesión."
      icon={<Users className="h-6 w-6" aria-hidden />}
      ctaLabel="Ver actividad de amigos"
      bullets={[
        'Comparte tu entrenamiento.',
        'Da kudos a tus compañeros.',
        'Comenta y responde hilos directamente.',
      ]}
    />
  );
}
