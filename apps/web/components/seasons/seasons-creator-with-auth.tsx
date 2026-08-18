'use client';

// Capa de composición: resuelve el usuario autenticado y se lo pasa al creador de
// temporadas por props.
//
// Vive en `components/` y no en `features/planning/seasons/` porque cablear
// `features/auth` con `features/planning` desde dentro de una feature cruza el
// límite B1 (features↔features) que vigila `scripts/audit-boundaries.mjs`.
// Mismo patrón que `siku-plan-chat.tsx` (SIKU S3) y que el panel S1 en
// `components/sesiones/`.

import { useAuthMeQuery } from '@/features/auth/api/queries';
import { SeasonsCreatorView } from '@/features/planning/seasons/components/seasons-creator';

export function SeasonsCreatorWithAuth() {
  const { data: authUser } = useAuthMeQuery();

  return <SeasonsCreatorView userId={authUser?.id ?? null} />;
}
