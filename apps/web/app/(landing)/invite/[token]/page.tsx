import { InvitationLandingContainer } from '@/features/invitations';

// LANDING DEL ENLACE DE INVITACIÓN. Es la ruta que hacía falta para que el enlace que
// genera el onboarding —el que se copia y se manda por WhatsApp— dejara de terminar en un
// 404: la vía de alta más abierta del producto no existía como página.
//
// Vive en el grupo (landing) y no en (app) porque tiene que resolverse SIN SESIÓN: la
// persona para la que existe esta pantalla es exactamente la que todavía no tiene cuenta.
export const metadata = {
  title: 'Invitación · TrainingView',
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <InvitationLandingContainer token={token} />;
}
