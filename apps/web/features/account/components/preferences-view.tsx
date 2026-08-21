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
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Checkbox, Text } from '@/shared/ui';
import type { UserPreferences } from '../api/contracts/preferences.contract';
import type { PreferencesViewProps } from './preferences-view-props';

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition-[border-color,box-shadow] focus-visible:border-[color:var(--color-label)]';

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
  const t = useDict(ACCOUNT_DICTIONARIES).preferences;

  const THEME_OPTIONS: { value: UserPreferences['theme']; label: string }[] = [
    { value: 'tv-default', label: t.theme_tv_default },
    { value: 'executive', label: t.theme_executive },
    { value: 'mountain', label: t.theme_mountain },
    { value: 'studio', label: t.theme_studio },
    { value: 'midnight', label: t.theme_midnight },
    { value: 'paper', label: t.theme_paper },
    { value: 'sport', label: t.theme_sport },
    { value: 'wellness', label: t.theme_wellness },
  ];

  return (
    <div
      data-page-id="PAGE-R052-Preferences"
      data-figma-frame="R052"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title={t.section_title}
        frameId="R052"
        description={t.section_description}
        actions={
          <Button
            eventId="settings.preferences.save"
            size="sm"
            loading={saving}
            disabled={!dirty || loading || error}
            onClick={onSave}
          >
            {t.save}
          </Button>
        }
      />

      {loading ? (
        <AutoSkeleton variant="form" items={4} />
      ) : error || !preferences ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.load_error}
        </div>
      ) : (
        <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label={t.field_theme} htmlFor="pref-theme">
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

            <Field label={t.field_locale} htmlFor="pref-locale">
              <select
                id="pref-locale"
                className={SELECT_CLASS}
                value={preferences.locale}
                onChange={(e) => onChange('locale', e.target.value)}
              >
                <option value="es">{t.locale_es}</option>
                <option value="en">{t.locale_en}</option>
                <option value="ca">{t.locale_ca}</option>
              </select>
            </Field>

            <Field label="Vocabulario Simplificado (Modo Atleta)" htmlFor="pref-vocab">
              <div className="flex items-center justify-between gap-4 mt-2">
                <p className="text-sm text-gray-500">
                  Ocultar jerga técnica (macrociclo, mesociclo, microciclo)
                </p>
                <input
                  type="checkbox"
                  id="pref-vocab"
                  className="toggle"
                  checked={preferences.use_simplified_vocabulary}
                  onChange={(e) => onChange('use_simplified_vocabulary', e.target.checked)}
                />
              </div>
            </Field>

            <Field label={t.field_units_distance} htmlFor="pref-units-distance">
              <select
                id="pref-units-distance"
                className={SELECT_CLASS}
                value={preferences.units_distance}
                onChange={(e) =>
                  onChange('units_distance', e.target.value as UserPreferences['units_distance'])
                }
              >
                <option value="metric">{t.units_metric}</option>
                <option value="imperial">{t.units_imperial}</option>
              </select>
            </Field>

            <Field label={t.field_units_weight} htmlFor="pref-units-weight">
              <select
                id="pref-units-weight"
                className={SELECT_CLASS}
                value={preferences.units_weight}
                onChange={(e) =>
                  onChange('units_weight', e.target.value as UserPreferences['units_weight'])
                }
              >
                <option value="kg">{t.units_kg}</option>
                <option value="lbs">{t.units_lbs}</option>
              </select>
            </Field>

            <Field label={t.field_units_temperature} htmlFor="pref-units-temp">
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
                <option value="celsius">{t.units_celsius}</option>
                <option value="fahrenheit">{t.units_fahrenheit}</option>
              </select>
            </Field>

            <Field label={t.field_week_start} htmlFor="pref-week-start">
              <select
                id="pref-week-start"
                className={SELECT_CLASS}
                value={preferences.week_starts_on}
                onChange={(e) =>
                  onChange('week_starts_on', e.target.value as UserPreferences['week_starts_on'])
                }
              >
                <option value="monday">{t.week_monday}</option>
                <option value="sunday">{t.week_sunday}</option>
              </select>
            </Field>

            <Field label={t.field_date_format} htmlFor="pref-date-format">
              <select
                id="pref-date-format"
                className={SELECT_CLASS}
                value={preferences.date_format}
                onChange={(e) =>
                  onChange('date_format', e.target.value as UserPreferences['date_format'])
                }
              >
                <option value="DD/MM/YYYY">{t.date_format_dmy}</option>
                <option value="MM/DD/YYYY">{t.date_format_mdy}</option>
                <option value="YYYY-MM-DD">{t.date_format_ymd}</option>
              </select>
            </Field>

            <Field label={t.field_timezone} htmlFor="pref-timezone">
              <select
                id="pref-timezone"
                className={SELECT_CLASS}
                value={preferences.timezone}
                onChange={(e) => onChange('timezone', e.target.value)}
              >
                <option value="Europe/Madrid">{t.timezone_madrid}</option>
                <option value="Europe/London">{t.timezone_london}</option>
                <option value="America/New_York">{t.timezone_new_york}</option>
                <option value="America/Los_Angeles">{t.timezone_los_angeles}</option>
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
              {t.accessibility_title}
            </Text>
            <label className="flex items-center gap-3">
              <Checkbox
                checked={preferences.reduce_motion}
                onChange={(e) => onChange('reduce_motion', e.target.checked)}
              />
              <Text as="span" size="sm" tone="base">
                {t.reduce_motion}
              </Text>
            </label>
            <label className="flex items-center gap-3">
              <Checkbox
                checked={preferences.high_contrast}
                onChange={(e) => onChange('high_contrast', e.target.checked)}
              />
              <Text as="span" size="sm" tone="base">
                {t.high_contrast}
              </Text>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
