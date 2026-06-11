'use client';

// figma-frame: /settings/preferences
// preferences-view.tsx — visual PURO de settings/preferences. Recibe
// PreferencesViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.
//
// Nota: no existe primitiva Select en shared/ui todavía; se usa el elemento select
// nativo estilado con tokens (B4/B5 solo bloquean button/input raw, no select).
// Cuando exista la primitiva, este view se regenera sin tocar props ni container.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { Button, Checkbox, Spinner, Text } from '@/shared/ui';
import type { UserPreferences } from '../api/contracts/preferences.contract';
import type { PreferencesViewProps } from './preferences-view-props';

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition-[border-color,box-shadow] focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]';

const THEME_OPTIONS: { value: UserPreferences['theme']; label: string }[] = [
  { value: 'tv-default', label: 'TrainingView (por defecto)' },
  { value: 'executive', label: 'Executive' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'studio', label: 'Studio' },
  { value: 'midnight', label: 'Midnight' },
  { value: 'paper', label: 'Paper' },
  { value: 'sport', label: 'Sport' },
  { value: 'wellness', label: 'Wellness' },
];

function Field({
  label,
  htmlFor,
  children,
}: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium leading-5 text-[color:var(--color-text-strong)]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function PreferencesView({
  preferences,
  loading,
  error,
  saving,
  dirty,
  onChange,
  onSave,
}: PreferencesViewProps) {
  return (
    <div
      data-page-id="PAGE-R052-Preferences"
      data-figma-frame="R052"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title="Preferencias"
        frameId="R052"
        description="Idioma, tema, unidades y accesibilidad de tu cuenta."
        actions={
          <Button
            eventId="settings.preferences.save"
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
          <Spinner size="lg" aria-label="Cargando preferencias" />
        </div>
      ) : error || !preferences ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar tus preferencias. Reintenta en unos segundos.
        </div>
      ) : (
        <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Tema" htmlFor="pref-theme">
              <select
                id="pref-theme"
                className={SELECT_CLASS}
                value={preferences.theme}
                onChange={(e) => onChange('theme', e.target.value as UserPreferences['theme'])}
              >
                {THEME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Idioma" htmlFor="pref-locale">
              <select
                id="pref-locale"
                className={SELECT_CLASS}
                value={preferences.locale}
                onChange={(e) => onChange('locale', e.target.value)}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="ca">Català</option>
              </select>
            </Field>

            <Field label="Unidades de distancia" htmlFor="pref-units-distance">
              <select
                id="pref-units-distance"
                className={SELECT_CLASS}
                value={preferences.units_distance}
                onChange={(e) =>
                  onChange('units_distance', e.target.value as UserPreferences['units_distance'])
                }
              >
                <option value="metric">Métrico (km)</option>
                <option value="imperial">Imperial (mi)</option>
              </select>
            </Field>

            <Field label="Unidades de peso" htmlFor="pref-units-weight">
              <select
                id="pref-units-weight"
                className={SELECT_CLASS}
                value={preferences.units_weight}
                onChange={(e) =>
                  onChange('units_weight', e.target.value as UserPreferences['units_weight'])
                }
              >
                <option value="kg">Kilogramos (kg)</option>
                <option value="lbs">Libras (lbs)</option>
              </select>
            </Field>

            <Field label="Temperatura" htmlFor="pref-units-temp">
              <select
                id="pref-units-temp"
                className={SELECT_CLASS}
                value={preferences.units_temperature}
                onChange={(e) =>
                  onChange(
                    'units_temperature',
                    e.target.value as UserPreferences['units_temperature'],
                  )
                }
              >
                <option value="celsius">Celsius (°C)</option>
                <option value="fahrenheit">Fahrenheit (°F)</option>
              </select>
            </Field>

            <Field label="Inicio de semana" htmlFor="pref-week-start">
              <select
                id="pref-week-start"
                className={SELECT_CLASS}
                value={preferences.week_starts_on}
                onChange={(e) =>
                  onChange('week_starts_on', e.target.value as UserPreferences['week_starts_on'])
                }
              >
                <option value="monday">Lunes</option>
                <option value="sunday">Domingo</option>
              </select>
            </Field>

            <Field label="Formato de fecha" htmlFor="pref-date-format">
              <select
                id="pref-date-format"
                className={SELECT_CLASS}
                value={preferences.date_format}
                onChange={(e) =>
                  onChange('date_format', e.target.value as UserPreferences['date_format'])
                }
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </Field>

            <Field label="Zona horaria" htmlFor="pref-timezone">
              <select
                id="pref-timezone"
                className={SELECT_CLASS}
                value={preferences.timezone}
                onChange={(e) => onChange('timezone', e.target.value)}
              >
                <option value="Europe/Madrid">Europe/Madrid</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
              </select>
            </Field>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-[color:var(--color-border-soft)] pt-5">
            <Text
              as="span"
              size="xs"
              weight="semibold"
              tone="faint"
              className="uppercase tracking-widest"
            >
              Accesibilidad
            </Text>
            <label className="flex items-center gap-3">
              <Checkbox
                checked={preferences.reduce_motion}
                onChange={(e) => onChange('reduce_motion', e.target.checked)}
              />
              <Text as="span" size="sm" tone="base">
                Reducir animaciones
              </Text>
            </label>
            <label className="flex items-center gap-3">
              <Checkbox
                checked={preferences.high_contrast}
                onChange={(e) => onChange('high_contrast', e.target.checked)}
              />
              <Text as="span" size="sm" tone="base">
                Alto contraste
              </Text>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
