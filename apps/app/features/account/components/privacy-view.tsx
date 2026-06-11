'use client';

// figma-frame: /settings/privacy
// privacy-view.tsx — visual PURO de settings/privacy + Danger Zone. Recibe
// PrivacyViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { Button, Checkbox, Input, Spinner, Text } from '@/shared/ui';
import type { PrivacySettings } from '../api/contracts/privacy.contract';
import type { PrivacyViewProps } from './privacy-view-props';

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition-[border-color,box-shadow] focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]';

const VISIBILITY_OPTIONS: { value: PrivacySettings['profile_visibility']; label: string }[] = [
  { value: 'public', label: 'Público' },
  { value: 'followers', label: 'Solo seguidores' },
  { value: 'private', label: 'Privado' },
];

const DM_OPTIONS: { value: PrivacySettings['allow_dm_from']; label: string }[] = [
  { value: 'everyone', label: 'Cualquiera' },
  { value: 'followers', label: 'Solo seguidores' },
  { value: 'none', label: 'Nadie' },
];

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-3.5">
      <span className="min-w-0">
        <Text as="span" size="sm" weight="medium" tone="strong" className="block">
          {label}
        </Text>
        <Text as="span" size="xs" tone="muted" className="mt-0.5 block">
          {description}
        </Text>
      </span>
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function PrivacyView({
  settings,
  loading,
  error,
  saving,
  dirty,
  onChange,
  onSave,
  dataExport,
  exportPending,
  onRequestExport,
  deletePassword,
  deleteConfirmation,
  deletePending,
  deleteErrorMessage,
  onDeletePasswordChange,
  onDeleteConfirmationChange,
  onDeleteAccount,
}: PrivacyViewProps) {
  const exportStatus = dataExport?.status ?? 'idle';

  return (
    <div data-page-id="PAGE-R048-Privacy" data-figma-frame="R048" className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Privacidad"
        frameId="R048"
        description="Controla quién ve tu perfil y tu actividad, exporta tus datos o elimina tu cuenta."
        actions={
          <Button
            eventId="settings.privacy.save"
            size="sm"
            loading={saving}
            disabled={!dirty || loading || error}
            onClick={onSave}
          >
            Guardar
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label="Cargando privacidad" />
        </div>
      ) : error || !settings ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar tus ajustes de privacidad. Reintenta en unos segundos.
        </div>
      ) : (
        <>
          {/* Visibilidad */}
          <section className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pv-profile"
                  className="text-sm font-medium leading-5 text-[color:var(--color-text-strong)]"
                >
                  Visibilidad del perfil
                </label>
                <select
                  id="pv-profile"
                  className={SELECT_CLASS}
                  value={settings.profile_visibility}
                  onChange={(e) =>
                    onChange(
                      'profile_visibility',
                      e.target.value as PrivacySettings['profile_visibility'],
                    )
                  }
                >
                  {VISIBILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pv-activity"
                  className="text-sm font-medium leading-5 text-[color:var(--color-text-strong)]"
                >
                  Visibilidad de la actividad
                </label>
                <select
                  id="pv-activity"
                  className={SELECT_CLASS}
                  value={settings.activity_visibility}
                  onChange={(e) =>
                    onChange(
                      'activity_visibility',
                      e.target.value as PrivacySettings['activity_visibility'],
                    )
                  }
                >
                  {VISIBILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pv-dm"
                  className="text-sm font-medium leading-5 text-[color:var(--color-text-strong)]"
                >
                  Mensajes directos de
                </label>
                <select
                  id="pv-dm"
                  className={SELECT_CLASS}
                  value={settings.allow_dm_from}
                  onChange={(e) =>
                    onChange('allow_dm_from', e.target.value as PrivacySettings['allow_dm_from'])
                  }
                >
                  {DM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-col divide-y divide-[color:var(--color-border-soft)] border-t border-[color:var(--color-border-soft)] pt-2">
              <ToggleRow
                label="Buscable por email"
                description="Permite que otros usuarios te encuentren con tu dirección de correo."
                checked={settings.searchable_by_email}
                onChange={(v) => onChange('searchable_by_email', v)}
              />
              <ToggleRow
                label="Mostrar nombre real"
                description="Muestra tu nombre real en tu perfil público además del handle."
                checked={settings.show_real_name}
                onChange={(v) => onChange('show_real_name', v)}
              />
              <ToggleRow
                label="Permitir solicitudes de entrenador"
                description="Los entrenadores pueden enviarte solicitudes para gestionar tu plan."
                checked={settings.allow_coach_requests}
                onChange={(v) => onChange('allow_coach_requests', v)}
              />
            </div>
          </section>

          {/* Data export (RGPD) */}
          <section className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Text as="h2" size="base" weight="semibold" tone="strong">
                  Exportar mis datos
                </Text>
                <Text as="p" size="xs" tone="muted" className="mt-0.5">
                  {exportStatus === 'pending'
                    ? 'Estamos preparando tu exportación. Te avisaremos cuando esté lista.'
                    : exportStatus === 'ready'
                      ? 'Tu exportación está lista para descargar.'
                      : 'Genera un archivo con todos tus datos (RGPD Art. 20).'}
                </Text>
              </div>
              <Button
                eventId="settings.privacy.export"
                variant="secondary"
                size="sm"
                loading={exportPending}
                disabled={exportStatus === 'pending'}
                onClick={onRequestExport}
              >
                {exportStatus === 'pending' ? 'En proceso…' : 'Exportar datos'}
              </Button>
            </div>
          </section>

          {/* Danger zone: delete account */}
          <section className="rounded-xl border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/5 p-6">
            <Text as="h2" size="base" weight="semibold" tone="danger">
              Eliminar cuenta
            </Text>
            <Text as="p" size="xs" tone="muted" className="mt-0.5">
              Esta acción es permanente. Para confirmar, escribe ELIMINAR e introduce tu contraseña
              actual.
            </Text>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                type="password"
                placeholder="Contraseña actual"
                aria-label="Contraseña actual"
                value={deletePassword}
                onChange={(e) => onDeletePasswordChange(e.target.value)}
              />
              <Input
                placeholder="Escribe ELIMINAR"
                aria-label="Confirmación de eliminación"
                value={deleteConfirmation}
                onChange={(e) => onDeleteConfirmationChange(e.target.value)}
              />
            </div>
            {deleteErrorMessage ? (
              <Text as="p" size="xs" tone="danger" className="mt-2">
                {deleteErrorMessage}
              </Text>
            ) : null}
            <div className="mt-4">
              <Button
                eventId="settings.privacy.delete_account"
                variant="danger"
                size="sm"
                loading={deletePending}
                disabled={deleteConfirmation !== 'ELIMINAR' || deletePassword.length === 0}
                onClick={onDeleteAccount}
              >
                Eliminar mi cuenta
              </Button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
