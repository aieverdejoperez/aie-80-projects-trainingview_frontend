// public-profile-view-props.ts — contrato visual del perfil público (R021). Archivo
// propio (guard B10).

import type { PublicProfile } from '../api/contracts/public-profile.contract';

export interface PublicProfileViewProps {
  profile?: PublicProfile;
  loading: boolean;
  error: boolean;
  /** follow/unfollow en curso. */
  pendingFollow: boolean;
  onToggleFollow: () => void;
}
