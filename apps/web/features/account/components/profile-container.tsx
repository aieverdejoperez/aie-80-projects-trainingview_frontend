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

import { TabBar, tabPanelProps } from '@/shared/ui';
import {
  ProfileSaveError,
  UserProfileUpdateSchema,
  getMissingProfileFields,
} from '../api/contracts/profile.contract';
import {
  ME_PROFILE_QUERY_KEY,
  getProfileInitials,
  useMeProfileQuery,
  useUpdateProfileMutation,
} from '../api/queries';
import { AthleteProfileContainer } from './athlete-profile-container';
import { ProfileView } from './profile-view';
import type { ProfileFieldErrors, ProfileFormValues } from './profile-view-props';

const DEFAULT_TIMEZONE = 'Europe/Madrid';

/** Zona horaria del navegador; sirve de propuesta cuando el perfil no trae ninguna. */
function resolveBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIMEZONE;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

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
  timezone: DEFAULT_TIMEZONE,
  avatar_url: null,
};

function AccountProfileContainer() {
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
      // Una cuenta recién registrada puede no tener zona horaria: proponemos la del
      // navegador en vez de mandar '' (el backend la exige y devolvería 400).
      timezone: profile.timezone?.trim() || resolveBrowserTimezone(),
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
    onError: (error) => {
      // El backend dice EXACTAMENTE qué rechaza (ValidationProblem por propiedad o
      // errorCode de OperationResult). Enseñarlo en su campo evita el "algo ha ido
      // mal" que deja al usuario sin saber que le falta el nombre o la zona horaria.
      if (error instanceof ProfileSaveError) {
        setErrors((prev) => ({ ...prev, ...error.fieldErrors }));
        setSaveError(error.message);
        return;
      }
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
    // Al backend viajan todos los campos (first_name, last_name, birthdate, phone, timezone, avatar_url, handle, bio, city, country, locale).
    // birthdate solo si tiene formato YYYY-MM-DD (omitirlo conserva el valor actual,
    // incluido el centinela 1900-01-01); phone vacío → null.
    const birthdate = /^\d{4}-\d{2}-\d{2}$/.test(draft.birthdate) ? draft.birthdate : undefined;
    const phone = draft.phone.trim() === '' ? null : draft.phone.trim();
    const payload = {
      first_name: draft.first_name.trim(),
      last_name: draft.last_name.trim(),
      birthdate,
      phone,
      timezone: draft.timezone,
      handle: draft.handle.trim(),
      bio: draft.bio.trim() || undefined,
      city: draft.city.trim() || undefined,
      country: draft.country || null,
      locale: draft.locale,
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
      // Banner además del error de campo: el avatar no tiene hueco donde pintarlo
      // (AvatarUpload gestiona su propio error) y no puede quedarse en silencio.
      setSaveError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  };

  // Lo que le falta al perfil GUARDADO (no al borrador): mientras siga incompleto el
  // backend rechaza el PUT y el nav enseña el email en vez del nombre.
  const missingFields = useMemo(() => getMissingProfileFields(profile), [profile]);

  return (
    <ProfileView
      values={draft}
      errors={errors}
      missingFields={missingFields}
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

export function ProfileContainer() {
  const [activeTab, setActiveTab] = useState<'account' | 'athlete'>('account');

  return (
    <div>
      {/* PESTAÑAS DEL PERFIL. Eran dos `Button` sueltos sobre un riel `border-b`: la solapa,
          que es la única de las seis formas que EXIGE una línea divisoria debajo para
          sostenerse. Y esa línea cruzaba la pantalla justo encima de un formulario que ya
          está partido en secciones con sus propios filetes, así que el perfil se leía como
          tres bloques desconectados en vez de un panel bajo una pestaña. La activa además
          usaba `variant="primary"` —el mismo lima del botón «Guardar cambios» del pie del
          propio formulario—, y ahí sí hay una acción de verdad con la que competía.
          El panel también gana: tenía `role="tabpanel"` a secas, sin `aria-labelledby`, o
          sea el rol sin el vínculo que lo hace útil; nada decía a qué pestaña pertenece. */}
      <TabBar
        id="profile"
        ariaLabel="Secciones del perfil"
        eventId="settings.profile.tab.select"
        value={activeTab}
        onChange={setActiveTab}
        className="mb-6"
        tabs={[
          { key: 'account' as const, label: 'Cuenta' },
          { key: 'athlete' as const, label: 'Deporte' },
        ]}
      />
      <div {...tabPanelProps('profile', activeTab)}>
        {activeTab === 'account' ? <AccountProfileContainer /> : <AthleteProfileContainer />}
      </div>
    </div>
  );
}
