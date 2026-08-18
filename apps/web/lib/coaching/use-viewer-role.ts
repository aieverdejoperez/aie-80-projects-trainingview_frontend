'use client';

// useViewerRole — el rol con el que se está usando la app, en UN solo sitio.
//
// Hasta ahora esta resolución vivía suelta dentro de `components/nav/top-nav.tsx`:
//
//     const storedRole = useActiveRoleStore((s) => s.role);
//     const role = storedRole ?? navRoleFromUserRole(authUser?.role);
//
// Mientras el único que preguntaba por el rol era la navegación, valía. En cuanto
// una segunda pantalla necesita saber si quien mira es entrenador —el carril de
// atletas— copiar esas dos líneas garantiza que algún día una de las copias se
// quede atrás. Se extrae tal cual, sin cambiar el comportamiento.
//
// `role` del backend es OPCIONAL en `auth/me` y `navRoleFromUserRole` cae a
// `deportista` por defecto: quien no se sabe qué es, ve la app de atleta. Es el
// lado seguro — enseñar de más el roster de un entrenador sería peor.

import { useAuthMeQuery } from '@/features/auth/api/queries';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { type NavRole, navRoleFromUserRole } from '@/lib/nav/top-nav-config';

export interface ViewerRole {
  role: NavRole;
  /** Gestiona a otros: ve el carril de atletas, el roster y el negocio. */
  isCoach: boolean;
  /** Se entrena a sí mismo. Es el rol por defecto cuando no se sabe. */
  isAthlete: boolean;
}

export function useViewerRole(): ViewerRole {
  const { data: authUser } = useAuthMeQuery();
  const storedRole = useActiveRoleStore((s) => s.role);
  const role: NavRole = storedRole ?? navRoleFromUserRole(authUser?.role);

  // `empresa` también gestiona atletas (mismas secciones que `entrenador` en la
  // nav), así que a efectos del carril cuenta como entrenador.
  const isCoach = role === 'entrenador' || role === 'empresa';

  return { role, isCoach, isAthlete: !isCoach };
}
