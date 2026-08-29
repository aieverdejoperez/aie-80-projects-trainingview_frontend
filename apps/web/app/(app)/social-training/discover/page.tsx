import { CommunityContainer } from '@/features/social-training/components/community-container';

// «Descubrir» — Figma S5 (19147:10106).
//
// Baja aquí desde la raíz de Social. La raíz era lo primero que se veía al pulsar
// «Social» en el menú, y lo que el Figma pone ahí es EL MURO (S1), no el descubridor:
// descubrir gente y clubes es una acción puntual, y el muro es lo que se mira a diario.
//
// El ancho y el margen los pone el `layout.tsx` de la sección.

export const metadata = {
  title: 'Descubrir · TrainingView',
};

export default function Page() {
  return <CommunityContainer />;
}
