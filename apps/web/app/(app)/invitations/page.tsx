import { InvitationsInboxContainer } from '@/features/invitations';

// Bandeja de INVITACIONES RECIBIDAS — ruta TOP-LEVEL, hermana de home/messages.
// Transversal a propósito: una invitación llega antes de que exista ninguna temporada
// compartida, así que no puede vivir bajo /season/[seasonSlug]/.
export const metadata = {
  title: 'Invitaciones · TrainingView',
};

export default function Page() {
  return <InvitationsInboxContainer />;
}
