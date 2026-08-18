// profile-view-props.ts — contrato visual de settings/profile (R047 / R24.C01).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.
//
// Migra el legacy components/settings/profile-form.tsx al split view/container:
//   · campos EDITABLES hoy soportados por backend: first_name, last_name,
//     birthdate, phone, avatar_url, timezone.
//   · campos del prototipo aún NO persistidos en backend (visibles, disabled):
//     handle, locale, bio, city, country. Se mantienen para no perder diseño.
//   · campos READ-ONLY de cuenta: email + username de acceso.

/** Valores del formulario de perfil que rellena el container. */
export interface ProfileFormValues {
  first_name: string;
  last_name: string;
  birthdate: string;
  phone: string;
  /** Campos del prototipo (disabled, pendientes de backend). */
  handle: string;
  locale: string;
  bio: string;
  city: string;
  country: string;
  /** Localización (editable). */
  timezone: string;
  /** URL/dataURL del avatar, o null si no hay. */
  avatar_url: string | null;
}

/** Errores de validación por campo (mensaje legible o undefined). */
export type ProfileFieldErrors = Partial<Record<keyof ProfileFormValues, string>>;

/** Campos obligatorios que el perfil GUARDADO todavía no tiene. */
export type MissingProfileFieldKey = 'first_name' | 'last_name' | 'birthdate' | 'timezone';

export interface ProfileViewProps {
  /** Valores actuales del formulario. */
  values: ProfileFormValues;
  /** Errores por campo. */
  errors: ProfileFieldErrors;
  /**
   * Campos obligatorios aún vacíos en el perfil guardado (cuenta recién registrada).
   * Se enseñan en un aviso visible: mientras falten, el backend rechaza el guardado.
   */
  missingFields: MissingProfileFieldKey[];
  /** Iniciales para el fallback del avatar (ya en mayúsculas, ≤2 chars). */
  avatarInitials: string;
  /** Email de acceso (read-only). */
  accountEmail: string;
  /** Nombre de usuario de acceso (read-only). */
  accountUsername: string;
  /** Cargando el perfil. */
  loading: boolean;
  /** Error al cargar el perfil. */
  error: boolean;
  /** Guardando cambios. */
  saving: boolean;
  /** Hay cambios sin guardar. */
  dirty: boolean;
  /** Mensaje de error de guardado (banner), o null. */
  saveError?: string | null;
  /** True durante ~2.5s tras un guardado correcto (pill "Guardado"). */
  saved: boolean;
  onChange: <K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) => void;
  onSubmit: () => void;
  onDiscard: () => void;
}
