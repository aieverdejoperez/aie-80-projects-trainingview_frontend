import { useQuery, type QueryClient } from '@tanstack/react-query';
import { getUserProfile, type UserProfile } from '@/lib/api/contracts/account.contract';

export const ME_PROFILE_QUERY_KEY = ['users', 'me', 'profile'] as const;

export function useMeProfileQuery() {
  return useQuery({
    queryKey: ME_PROFILE_QUERY_KEY,
    queryFn: getUserProfile,
    staleTime: 60 * 1000,
  });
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
