// public-profile-view-props.ts — contrato visual del perfil público (R021). Archivo
// propio (guard B10).

import type { PublicProfile, PublicProfilePost } from '../api/contracts/public-profile.contract';

export interface PublicProfileViewProps {
  profile?: PublicProfile;
  loading: boolean;
  error: boolean;
  /** follow/unfollow en curso. */
  pendingFollow: boolean;
  onToggleFollow: () => void;

  /**
   * Las últimas publicaciones del perfil, ya pedidas por el contenedor.
   *
   * Entran por props y no se piden aquí porque el guard B8 prohíbe que un `*-view.tsx`
   * toque `api/`. La vista es pura: pinta lo que le dan.
   */
  posts: PublicProfilePost[];
  /** Cuántas tiene en total: la rejilla enseña las primeras, no todas. */
  postsTotal: number;
  postsLoading: boolean;
  postsError: boolean;
}
