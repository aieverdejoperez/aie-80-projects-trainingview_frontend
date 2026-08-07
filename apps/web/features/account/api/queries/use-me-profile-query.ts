// useMeProfileQuery — TanStack Query hook para GET /users/me/profile.
// Incluye helpers para componer display name + initials desde el perfil.
//
// Migrado de `lib/api/queries/me-profile.query.ts` en TV-528.

import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  type ProfileIdentity,
  type UserProfile,
  composeUserProfile,
  getUserProfile,
} from '../contracts';
import { getProfileExtras } from '../contracts/profile-extras.contract';

export const ME_PROFILE_QUERY_KEY = ['users', 'me', 'profile'] as const;
export const ME_PROFILE_EXTRAS_QUERY_KEY = ['users', 'me', 'profile-extras'] as const;
// auth/me lo posee features/auth; leemos su cache por la key (sin import cross-feature, B1).
const AUTH_ME_QUERY_KEY = ['auth', 'me'] as const;

/**
 * Perfil RICO que consume el UI, compuesto honestamente de tres fuentes:
 * GET /users/me/profile (backend) + GET /users/me/profile-extras (FE-first) + auth/me (cache).
 * Mantiene el shape `UserProfile` estable para no romper consumidores.
 */
export function useMeProfileQuery() {
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ME_PROFILE_QUERY_KEY,
    queryFn: getUserProfile,
    staleTime: 60 * 1000,
  });
  const extrasQuery = useQuery({
    queryKey: ME_PROFILE_EXTRAS_QUERY_KEY,
    queryFn: getProfileExtras,
    staleTime: 60 * 1000,
  });

  const identity = queryClient.getQueryData<ProfileIdentity>(AUTH_ME_QUERY_KEY);

  /**
   * MEMOIZADO, y no por rendimiento: por corrección.
   *
   * `composeUserProfile` fabrica un objeto NUEVO en cada render. Quien lo pone en las
   * dependencias de un `useEffect` —lo hace `ProfileContainer` para volcar el perfil al
   * formulario— entra en bucle infinito: el efecto ve una referencia distinta, llama a
   * `setState`, eso provoca otro render, que compone otro objeto, que dispara el efecto
   * otra vez. React lo corta con "Maximum update depth exceeded" y la pantalla de perfil
   * se queda inservible.
   *
   * No se arregla en el efecto poniendo campos sueltos en las dependencias: el fallo está
   * aquí, en un hook que promete un valor estable y no lo es. Con `useMemo` la referencia
   * sólo cambia cuando cambia alguna de las tres fuentes de verdad.
   */
  const data: UserProfile | undefined = useMemo(
    () =>
      profileQuery.data
        ? composeUserProfile(profileQuery.data, identity, extrasQuery.data)
        : undefined,
    [profileQuery.data, identity, extrasQuery.data],
  );

  return { ...profileQuery, data };
}

export async function prefetchMeProfile(queryClient: QueryClient): Promise<void> {
  await queryClient.prefetchQuery({
    queryKey: ME_PROFILE_QUERY_KEY,
    queryFn: getUserProfile,
    staleTime: 60 * 1000,
  });
}

export function getProfileFullName(profile: UserProfile | null | undefined): string {
  const firstName = profile?.first_name?.trim() ?? '';
  const lastName = profile?.last_name?.trim() ?? '';
  const combined = `${firstName} ${lastName}`.trim();
  if (combined) return combined;
  return profile?.display_name?.trim() || profile?.email?.trim() || 'Usuario';
}

export function getProfileDisplayName(profile: UserProfile | null | undefined): string {
  return getProfileFullName(profile);
}

export function getProfileInitials(profile: UserProfile | null | undefined): string {
  const displayName = getProfileFullName(profile);
  if (displayName) {
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('');
    if (initials) return initials.toUpperCase();
  }

  const email = profile?.email?.trim();
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }

  return 'TV';
}
