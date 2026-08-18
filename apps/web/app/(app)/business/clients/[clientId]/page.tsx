import { ClientDetailContainer } from '@/features/business/clients';

export const metadata = {
  title: 'Cliente · TrainingView',
};

// PAGE-R030D-business-client-detail — ficha del cliente: quién es, cuánto vale y qué tiene
// contratado. Es además el único sitio desde el que se gestionan sus suscripciones.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params;
  return <ClientDetailContainer clientId={clientId} />;
}
