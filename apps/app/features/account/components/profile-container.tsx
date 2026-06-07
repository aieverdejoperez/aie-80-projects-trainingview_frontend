'use client';

// profile-container.tsx — wiring de settings/profile (R047 / R24.C01). Cablea
// useMeProfileQuery + useUpdateProfileMutation. Draft local editable que se
// sincroniza con el servidor al guardar. Renderiza <ProfileView/>.
//
// Migrado de components/settings/profile-form.tsx (react-hook-form) al patrón
// canónico draft + validación Zod en submit (igual que preferences/privacy
// containers). Sigue el split view/container: el view es regenerable, este wiring
// sobrevive a un re-export de diseño.
//
// Identidad de cuenta (email + username): useMeProfileQuery ya mergea auth/me en el
// UserProfile rico (lee su cache por key, sin import cross-feature B1). De ahí salen
// accountEmail y accountUsername; no se importa @/features/auth.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { UserProfileUpdateSchema } from '../api/contracts/profile.contract';
import {
  ME_PROFILE_QUERY_KEY,
  getProfileInitials,
  useMeProfileQuery,
  useUpdateProfileMutation,
} from '../api/queries';
import { ProfileView } from './profile-view';
import type { ProfileFieldErrors, ProfileFormValues } from './profile-view-props';

const EMPTY_VALUES: ProfileFormValues = {
  first_name: '',
  last_name: '',
  birthdate: '',
  phone: '',
  handle: '',
  locale: 'es',
  bio: '',
  city: '',
  country: '',
  timezone: 'Europe/Madrid',
  avatar_url: null,
};

export function ProfileContainer() {
  const queryClient = useQueryClient();
  const { data: profile, isPending, isError } = useMeProfileQuery();

  const [draft, setDraft] = useState<ProfileFormValues>(EMPTY_VALUES);
  const [baseline, setBaseline] = useState<ProfileFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Sincroniza draft + baseline cuando llega/ cambia el perfil del servidor.
  useEffect(() => {
    if (!profile) return;
    const next: ProfileFormValues = {
      first_name: profile.first_name,
      last_name: profile.last_name,
      birthdate: profile.date_of_birth ?? '',
      phone: profile.phone ?? '',
      handle: profile.handle ?? '',
      locale: profile.locale ?? 'es',
      bio: profile.bio ?? '',
      city: profile.city ?? '',
      country: profile.country ?? '',
      timezone: profile.timezone,
      avatar_url: profile.avatar_url,
    };
    setDraft(next);
    setBaseline(next);
  }, [profile]);

  const mutation = useUpdateProfileMutation({
    onSuccess: async (updated) => {
      queryClient.setQueryData(ME_PROFILE_QUERY_KEY, undefined);
      await queryClient.invalidateQueries({ queryKey: ME_PROFILE_QUERY_KEY });
      // Optimista: deja el baseline = draft actual para limpiar el estado dirty.
      setBaseline(draft);
      void updated;
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
    onError: () => {
      setSaveError('No hemos podido guardar los cambios. Inténtalo de nuevo.');
    },
  });

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(baseline),
    [draft, baseline],
  );

  const handleChange = <K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleDiscard = () => {
    setDraft(baseline);
    setErrors({});
    setSaveError(null);
  };

  const handleSubmit = () => {
    setSaveError(null);
    // Solo se persisten los campos que hoy acepta el backend (profile.contract PATCH):
    // first_name, last_name, timezone, avatar_url. birthdate/phone quedan en el draft
    // pero el contrato strict aún no los expone (gap §8 FE↔BE, ver profile.contract F2).
    const payload = {
      first_name: draft.first_name.trim(),
      last_name: draft.last_name.trim(),
      timezone: draft.timezone,
      avatar_url:
        typeof draft.avatar_url === 'string' && draft.avatar_url !== '' ? draft.avatar_url : null,
    };
    const parsed = UserProfileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      const next: ProfileFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && field in EMPTY_VALUES) {
          next[field as keyof ProfileFormValues] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  };

  return (
    <ProfileView
      values={draft}
      errors={errors}
      avatarInitials={getProfileInitials(profile)}
      accountEmail={profile?.email ?? ''}
      accountUsername={profile?.display_name || profile?.handle || 'Usuario'}
      loading={isPending}
      error={isError}
      saving={mutation.isPending}
      dirty={dirty}
      saveError={saveError}
      saved={saved}
      onChange={handleChange}
      onSubmit={handleSubmit}
      onDiscard={handleDiscard}
    />
  );
}
