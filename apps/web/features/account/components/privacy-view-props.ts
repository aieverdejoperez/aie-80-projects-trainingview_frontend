// privacy-view-props.ts — contrato visual de settings/privacy + Danger Zone
// (R048 + R24.C03). Archivo propio (guard B10) para que un re-export de diseño
// regenere el view sin pisar el contrato.

import type { DataExportRequest, PrivacySettings } from '../api/contracts/privacy.contract';

export type PrivacyKey = keyof PrivacySettings;

export interface PrivacyViewProps {
  /** null mientras carga / en error. */
  settings: PrivacySettings | null;
  loading: boolean;
  error: boolean;
  saving: boolean;
  dirty: boolean;
  onChange: <K extends PrivacyKey>(key: K, value: PrivacySettings[K]) => void;
  onSave: () => void;

  // ── Data export (RGPD) ──
  dataExport: DataExportRequest | null;
  exportPending: boolean;
  onRequestExport: () => void;

  // ── Danger zone: delete account ──
  /** input de confirmación (debe ser 'ELIMINAR') + contraseña actual. */
  deletePassword: string;
  deleteConfirmation: string;
  deletePending: boolean;
  deleteErrorMessage?: string;
  onDeletePasswordChange: (value: string) => void;
  onDeleteConfirmationChange: (value: string) => void;
  onDeleteAccount: () => void;
}
