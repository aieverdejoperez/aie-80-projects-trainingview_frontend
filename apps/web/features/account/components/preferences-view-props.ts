// preferences-view-props.ts — contrato visual de settings/preferences (R052).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { UserPreferences } from '../api/contracts/preferences.contract';

/** Cualquier campo editable de UserPreferences. */
export type PreferenceKey = keyof UserPreferences;

export interface PreferencesViewProps {
  /** null mientras carga / en error. */
  preferences: UserPreferences | null;
  loading: boolean;
  error: boolean;
  saving: boolean;
  dirty: boolean;
  onChange: <K extends PreferenceKey>(key: K, value: UserPreferences[K]) => void;
  onSave: () => void;
}
