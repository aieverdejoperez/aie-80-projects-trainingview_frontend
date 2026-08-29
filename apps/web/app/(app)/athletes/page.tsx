import { AthletesWithMessaging } from '@/components/athletes/athletes-with-messaging';

export const metadata = {
  title: 'Atletas · TrainingView',
};

// PAGE-athletes — roster del entrenador (Figma 11562-1904).
//
// Se monta el envoltorio de composición y no `AthletesContainer` a pelo porque el
// botón "Mensaje" de la ficha cruza a la feature de mensajería, y ese cruce no puede
// vivir dentro de una feature (guard B1). Ver components/athletes/.
export default function Page() {
  return <AthletesWithMessaging />;
}
