import { CommunityContainer } from '@/features/social-training/components/community-container';

// PAGE-R023 — la entrada de Social.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUE ESTA PAGINA DEJO DE SER UN REDIRECT (27-08-2026)
//
// Hasta hoy hacia `redirect(ROUTES.app.socialTraining.groups())`. O sea: la unica
// entrada social de la navegacion visible —«Social», en `lib/nav/top-nav-config.ts:68`—
// llevaba a una LISTA DE GRUPOS. Ni muro, ni retos, ni quedadas: grupos.
//
// Y mientras tanto existia `/community`, que montaba `CommunityContainer` —un hub de
// verdad con retos, grupos, quedadas y gamificacion— y que:
//   · NO estaba declarada en `lib/routes/config.ts` (grep community → 0),
//   · NO la enlazaba nadie (grep href /community → 0),
//   · y NO estaba en `PROTECTED_PATHS` (`lib/routes/gen.ts:368`), asi que el middleware
//     la trataba como publica: una pantalla de producto sin puerta de sesion.
//
// Habia por tanto dos entradas para lo mismo, y la buena era la que no se podia
// alcanzar. Se resuelve USANDO el hub, no borrandolo: esta pagina lo monta y
// `/community` se elimina. Una sola entrada, declarada, protegida y enlazada.
//
// Las sub-pantallas (grupos, retos, rutas, quedadas, gamificacion) siguen existiendo con
// su propia ruta; esto es el indice, no un sustituto.

export const metadata = {
  title: 'Social · TrainingView',
};

export default function Page() {
  // El ancho y el margen los pone `layout.tsx` de esta seccion, para que las seis
  // pantallas de Social midan igual. Aqui solo va el contenido.
  return <CommunityContainer />;
}
