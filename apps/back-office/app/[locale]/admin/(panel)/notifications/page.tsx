'use client';

import {
  type NotificationTemplate,
  type NotificationTemplateNotificationType,
  type NotificationTemplateType,
  fetchNotificationTemplate,
  fetchNotificationTemplateTypes,
  isNotificationTemplateNotFoundError,
  saveNotificationTemplate,
} from '@/features/admin/api/contracts/notification-templates.contract';
import {
  type SupportedLocale,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

// PAGE-R025.C12-notifications — Editor dedicado a plantillas de notificación.

const NOTIFICATION_PAGE_CONFIGS = {
  emailValidation: {
    notificationType: 'emailValidation',
    slug: 'email-validation',
    title: 'Plantilla de verificacion de email',
    summary:
      'Gestiona el contenido del correo de verificación que reciben los usuarios al validar su cuenta.',
    labelFallback: 'Email validation',
    placeholderExample: '{{verificationCode}}',
  },
  passwordRecovery: {
    notificationType: 'passwordRecovery',
    slug: 'password-recovery',
    title: 'Plantilla de recuperacion de password',
    summary:
      'Gestiona el contenido del correo de recuperación de password que reciben los usuarios al restablecer su acceso.',
    labelFallback: 'Password recovery',
    placeholderExample: '{{temporaryPassword}}',
  },
} as const;

const SUBJECT_MAX_LENGTH = 200;
const BODY_MAX_LENGTH = 4000;

type TemplateDraftTranslation = {
  locale: string;
  subject: string;
  body: string;
};

type TemplateDraft = {
  subject: string;
  body: string;
  translations: TemplateDraftTranslation[];
};

type ActiveFieldKey =
  | 'subject'
  | 'body'
  | `translation-subject-${number}`
  | `translation-body-${number}`;

export default function AdminNotificationsPage() {
  useRequirePermission('notifications.write');
  const [templateTypes, setTemplateTypes] = useState<NotificationTemplateType[]>([]);
  const [selectedNotificationType, setSelectedNotificationType] =
    useState<NotificationTemplateNotificationType>('emailValidation');
  const [template, setTemplate] = useState<NotificationTemplate | null>(null);
  const [supportedLocales, setSupportedLocales] = useState<SupportedLocale[]>([]);
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<ActiveFieldKey>('body');
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});
  const selectedNotificationTypeRef = useRef(selectedNotificationType);
  const pageConfig = useMemo(
    () => NOTIFICATION_PAGE_CONFIGS[selectedNotificationType],
    [selectedNotificationType],
  );

  useEffect(() => {
    selectedNotificationTypeRef.current = selectedNotificationType;
  }, [selectedNotificationType]);

  function registerFieldRef(fieldKey: string) {
    return (element: HTMLInputElement | HTMLTextAreaElement | null) => {
      fieldRefs.current[fieldKey] = element;
    };
  }

  const applyTemplateResponse = useCallback(
    (
      notificationType: NotificationTemplateNotificationType,
      response: NotificationTemplate,
      message = 'Contenido actualizado y disponible para edición.',
    ) => {
      setSelectedNotificationType(notificationType);
      setTemplate(response);
      setDraft(buildDraft(response));
      setStatusMessage(message);
    },
    [],
  );

  const applyEmptyTemplateResponse = useCallback(
    (notificationType: NotificationTemplateNotificationType, message: string) => {
      setSelectedNotificationType(notificationType);
      setTemplate(null);
      setDraft(createEmptyDraft());
      setStatusMessage(message);
    },
    [],
  );

  const reload = useCallback(async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const notificationType = selectedNotificationTypeRef.current;
      const types = await fetchNotificationTemplateTypes();
      setTemplateTypes(types);
      try {
        const locales = await fetchSupportedLocales();
        setSupportedLocales(locales);
      } catch (error) {
        setSupportedLocales([]);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar el catálogo de locales soportados.',
        );
      }
      try {
        const response = await fetchNotificationTemplate(notificationType);
        applyTemplateResponse(notificationType, response);
      } catch (error) {
        if (isNotificationTemplateNotFoundError(error)) {
          applyEmptyTemplateResponse(
            notificationType,
            'No existe una plantilla guardada. Se muestran campos vacíos para crearla.',
          );
        } else {
          throw error;
        }
      }
    } catch (error) {
      setTemplateTypes([]);
      setTemplate(null);
      setDraft(null);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo cargar la plantilla.');
    } finally {
      setLoading(false);
    }
  }, [applyEmptyTemplateResponse, applyTemplateResponse]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const supportedTemplateType = useMemo(
    () => templateTypes.find((item) => item.notificationType === selectedNotificationType) ?? null,
    [templateTypes, selectedNotificationType],
  );

  const availablePlaceholders =
    template?.availablePlaceholders ?? supportedTemplateType?.availablePlaceholders ?? [];
  const validationErrors = useMemo(
    () => validateDraft(draft, availablePlaceholders, supportedLocales, selectedNotificationType),
    [availablePlaceholders, draft, selectedNotificationType, supportedLocales],
  );
  const localeSuggestions = useMemo(() => {
    const presentLocales = new Set(
      (draft?.translations ?? []).map((translation) => translation.locale),
    );
    return supportedLocales
      .map((locale) => locale.code)
      .filter((locale) => !presentLocales.has(locale));
  }, [draft?.translations, supportedLocales]);
  const activeFieldLabel = useMemo(() => describeActiveField(activeField), [activeField]);
  const hasValidationErrors = validationErrors.length > 0;
  const translationIdPrefix = pageConfig.slug;

  function updateDraft(updater: (current: TemplateDraft) => TemplateDraft) {
    setDraft((current) => (current ? updater(current) : current));
    setStatusMessage(null);
  }

  function setDraftFieldValue(fieldKey: ActiveFieldKey, value: string) {
    updateDraft((current) => setFieldValue(current, fieldKey, value));
  }

  function insertPlaceholderIntoActiveField(placeholder: string) {
    if (!draft) return;
    const fieldKey = activeField;
    const ref = fieldRefs.current[fieldKey];
    const currentValue = getFieldValue(draft, fieldKey);
    const insertion = `{{${placeholder}}}`;
    const selectionStart =
      typeof ref?.selectionStart === 'number' ? ref.selectionStart : currentValue.length;
    const selectionEnd =
      typeof ref?.selectionEnd === 'number' ? ref.selectionEnd : currentValue.length;
    const nextValue =
      currentValue.slice(0, selectionStart) + insertion + currentValue.slice(selectionEnd);

    setDraftFieldValue(fieldKey, nextValue);
    setStatusMessage(`Se insertó ${insertion} en ${activeFieldLabel}.`);

    window.requestAnimationFrame(() => {
      ref?.focus();
      ref?.setSelectionRange?.(
        selectionStart + insertion.length,
        selectionStart + insertion.length,
      );
    });
  }

  async function loadTemplateForType(notificationType: NotificationTemplateNotificationType) {
    setErrorMessage(null);
    setLoading(true);
    try {
      const response = await fetchNotificationTemplate(notificationType);
      applyTemplateResponse(notificationType, response);
    } catch (error) {
      if (isNotificationTemplateNotFoundError(error)) {
        applyEmptyTemplateResponse(
          notificationType,
          'No existe una plantilla guardada. Se muestran campos vacíos para crearla.',
        );
      } else {
        setErrorMessage(error instanceof Error ? error.message : 'No se pudo cargar la plantilla.');
      }
    } finally {
      setLoading(false);
    }
  }

  function addTranslationRow(locale = '') {
    updateDraft((current) => ({
      ...current,
      translations: [
        ...current.translations,
        {
          locale,
          subject: '',
          body: '',
        },
      ],
    }));
  }

  function handleNotificationTypeChange(notificationType: NotificationTemplateNotificationType) {
    if (notificationType === selectedNotificationType) return;
    setSelectedNotificationType(notificationType);
    void loadTemplateForType(notificationType);
  }

  function updateTranslationRow(index: number, patch: Partial<TemplateDraftTranslation>) {
    updateDraft((current) => ({
      ...current,
      translations: current.translations.map((translation, translationIndex) =>
        translationIndex === index ? { ...translation, ...patch } : translation,
      ),
    }));
  }

  function removeTranslationRow(index: number) {
    updateDraft((current) => ({
      ...current,
      translations: current.translations.filter(
        (_, translationIndex) => translationIndex !== index,
      ),
    }));
  }

  async function handleSaveTemplate() {
    if (!draft) return;

    const serializedDraft = serializeDraft(draft);
    const errors = validateDraft(
      serializedDraft,
      availablePlaceholders,
      supportedLocales,
      selectedNotificationType,
    );
    if (errors.length > 0) {
      setErrorMessage(errors[0] ?? 'No se pudo guardar la plantilla.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      const response = await saveNotificationTemplate(selectedNotificationType, {
        subject: serializedDraft.subject,
        body: serializedDraft.body,
        translations: serializedDraft.translations.map((translation) => ({
          locale: translation.locale,
          subject: translation.subject,
          body: translation.body,
        })),
      });

      setTemplate(response);
      setDraft(buildDraft(response));
      setStatusMessage(`La plantilla ${selectedNotificationType} se ha guardado correctamente.`);
      await emitAudit({
        action: 'admin.notifications.template_update',
        entity: {
          type: 'notification_template',
          id: response.notificationType,
        },
        severity: 'INFO',
        reason: `Plantilla ${response.notificationType} actualizada con ${response.translations.length} traducciones`,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar la plantilla.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando plantilla...
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {pageConfig.title}
            </h1>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              No se pudo cargar la plantilla desde el backend.
            </p>
          </div>
          {errorMessage && (
            <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]">
              {errorMessage}
            </div>
          )}
          <div>
            <button
              type="button"
              onClick={() => void reload()}
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)]"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
        data-component-id="CMP-R025.C12-TemplateHeader"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-[family-name:var(--font-display)] text-[19px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                {pageConfig.title}
              </h1>
              <span className="rounded-sm bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white">
                {template?.notificationType ?? selectedNotificationType}
              </span>
            </div>
            <p className="max-w-3xl text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
              {pageConfig.summary}
            </p>
            {statusMessage && (
              <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]">
                {statusMessage}
              </div>
            )}
            {errorMessage && (
              <div className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-primary-deep)]">
                {errorMessage}
              </div>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-3 lg:min-w-[340px]">
            <SummaryStat
              label="Tipo soportado"
              value={supportedTemplateType?.label ?? pageConfig.labelFallback}
            />
            <SummaryStat
              label="Placeholders"
              value={availablePlaceholders.map((item) => `{{${item}}}`).join(' ')}
              mono
            />
            <SummaryStat label="Traducciones" value={draft.translations.length.toString()} />
          </div>
        </div>
      </section>

      <section
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
        data-component-id="CMP-R025.C12-TypeSelector"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Tipo de notificacion
            </h2>
            <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Selecciona la plantilla que quieres consultar o editar.
            </p>
          </div>

          <div className="min-w-[280px]">
            <label
              htmlFor="notification-type"
              className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
            >
              Selector disponible
            </label>
            <select
              id="notification-type"
              value={selectedNotificationType}
              onChange={(event) =>
                handleNotificationTypeChange(
                  event.target.value as NotificationTemplateNotificationType,
                )
              }
              className="mt-1 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
              disabled={templateTypes.length === 0}
              data-component-id="CMP-R025.C12-TypeSelect"
            >
              {templateTypes.map((templateType) => (
                <option key={templateType.notificationType} value={templateType.notificationType}>
                  {templateType.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11.5px] text-[color:var(--color-text-faint)]">
              Cada cambio vuelve a consultar el detalle de la plantilla seleccionada.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
        <div className="flex flex-col gap-4">
          <div
            className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C12-TemplateEditor"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                    Plantilla principal
                  </h2>
                  <p className="text-[12px] text-[color:var(--color-text-muted)]">
                    Escribe el asunto y el contenido del email usando solo los placeholders
                    permitidos.
                  </p>
                </div>
                <code className="rounded bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[10px] text-[color:var(--color-text-muted)]">
                  id: {template?.id ?? 'nueva'}
                </code>
              </div>

              <div className="grid gap-3">
                <FieldLabel
                  id={`${translationIdPrefix}-subject`}
                  label="Subject"
                  helper={`${draft.subject.trim().length}/${SUBJECT_MAX_LENGTH}`}
                >
                  <input
                    id={`${translationIdPrefix}-subject`}
                    type="text"
                    value={draft.subject}
                    ref={registerFieldRef('subject')}
                    onFocus={() => setActiveField('subject')}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        subject: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
                    data-component-id="CMP-R025.C12-SubjectInput"
                  />
                </FieldLabel>

                <FieldLabel
                  id={`${translationIdPrefix}-body`}
                  label="Body HTML"
                  helper={`${draft.body.trim().length}/${BODY_MAX_LENGTH}`}
                >
                  <textarea
                    id={`${translationIdPrefix}-body`}
                    value={draft.body}
                    ref={registerFieldRef('body')}
                    onFocus={() => setActiveField('body')}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        body: event.target.value,
                      }))
                    }
                    className="min-h-[180px] w-full resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 font-mono text-[11.5px] leading-relaxed outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
                    data-component-id="CMP-R025.C12-BodyTextarea"
                  />
                </FieldLabel>
              </div>
            </div>
          </div>

          <div
            className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C12-TranslationsEditor"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  Traducciones
                </h2>
                <p className="text-[12px] text-[color:var(--color-text-muted)]">
                  Las traducciones son opcionales. Si agregas una, utiliza una existente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => addTranslationRow()}
                className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
                data-component-id="CMP-R025.C12-AddTranslationBtn"
              >
                Añadir traduccion
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {draft.translations.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[color:var(--color-border)] px-4 py-5 text-[12px] text-[color:var(--color-text-muted)]">
                  No hay traducciones. Puedes guardar la plantilla así o crear una traducción con el
                  botón de arriba.
                </div>
              ) : (
                draft.translations.map((translation, index) => (
                  <TranslationCard
                    key={`${translation.locale}-${index}`}
                    index={index}
                    translation={translation}
                    onChange={updateTranslationRow}
                    onRemove={removeTranslationRow}
                    registerFieldRef={registerFieldRef}
                    onFocusField={setActiveField}
                    idPrefix={translationIdPrefix}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <div
            className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C12-PreviewPanel"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  Vista previa
                </h2>
                <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                  Vista previa del contenido.
                </p>
              </div>
              <span className="rounded-sm bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white">
                {selectedNotificationType}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <PreviewCard
                title="Plantilla principal"
                subtitle="Contenido base"
                locale="default"
                subject={draft.subject}
                body={draft.body}
              />
              {draft.translations.map((translation, index) => (
                <PreviewCard
                  key={`${translation.locale}-${index}`}
                  title="Traduccion"
                  subtitle={normalizeLocale(translation.locale) || 'locale invalido'}
                  locale={normalizeLocale(translation.locale) || `#${index + 1}`}
                  subject={translation.subject}
                  body={translation.body}
                />
              ))}
            </div>
          </div>

          <div
            className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C12-PlaceholderGuide"
          >
            <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Placeholders permitidos
            </h2>
            <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Pulsa el placeholder para insertarlo en el cuerpo del mensaje.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {availablePlaceholders.map((placeholder) => (
                <button
                  key={placeholder}
                  type="button"
                  onClick={() => insertPlaceholderIntoActiveField(placeholder)}
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[11px] text-[color:var(--color-text-strong)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary-deep)]"
                >
                  {`{{${placeholder}}}`}
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C12-LocaleGuide"
          >
            <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Idiomas soportados
            </h2>
            <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Puedes usar idiomas que estén disponibles en el sistema. Si quieres añadir una
              traducción, elige uno de estos:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {localeSuggestions.map((locale) => (
                <button
                  key={locale}
                  type="button"
                  onClick={() => addTranslationRow(locale)}
                  className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary-deep)]"
                >
                  {locale}
                </button>
              ))}
            </div>
          </div>

          <div
            className={cn(
              'rounded-xl border p-4 shadow-[var(--shadow-sm)]',
              hasValidationErrors
                ? 'border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]',
            )}
            data-component-id="CMP-R025.C12-ValidationPanel"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  Validacion
                </h2>
                <p className="text-[12px] text-[color:var(--color-text-muted)]">
                  Antes de guardar, revisa estos puntos:
                </p>
              </div>
              <span className="rounded-sm bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white">
                {hasValidationErrors ? 'bloqueado' : 'listo'}
              </span>
            </div>

            <ul className="mt-3 space-y-1 text-[12px] text-[color:var(--color-text-muted)]">
              <li>El asunto y el cuerpo no pueden estar vacíos.</li>
              <li>Los idiomas configurados deben ser válidos y no repetirse.</li>
              <li>Solo se acepta {pageConfig.placeholderExample} como placeholder.</li>
            </ul>

            {hasValidationErrors && (
              <div className="mt-3 rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] text-[color:var(--color-primary-deep)]">
                {validationErrors[0]}
              </div>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void reload()}
                className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
              >
                Recargar
              </button>
              <button
                type="button"
                onClick={() => void handleSaveTemplate()}
                disabled={saving || hasValidationErrors}
                className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-50"
                data-component-id="CMP-R025.C12-SaveTemplateBtn"
              >
                {saving ? 'Guardando...' : 'Guardar plantilla'}
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function buildDraft(template: NotificationTemplate): TemplateDraft {
  return {
    subject: template.subject,
    body: template.body,
    translations: template.translations.map((translation) => ({
      locale: translation.locale,
      subject: translation.subject,
      body: translation.body,
    })),
  };
}

function createEmptyDraft(): TemplateDraft {
  return {
    subject: '',
    body: '',
    translations: [],
  };
}

function serializeDraft(draft: TemplateDraft): TemplateDraft {
  return {
    subject: draft.subject.trim(),
    body: draft.body.trim(),
    translations: draft.translations.map((translation) => ({
      locale: normalizeLocale(translation.locale),
      subject: translation.subject.trim(),
      body: translation.body.trim(),
    })),
  };
}

function validateDraft(
  draft: TemplateDraft | null,
  allowedPlaceholders: string[],
  supportedLocales: SupportedLocale[],
  notificationType: NotificationTemplateNotificationType,
): string[] {
  if (!draft) return [];

  const errors: string[] = [];
  const seenLocales = new Set<string>();
  const supportedLocaleSet = new Set(
    supportedLocales
      .map((locale) => normalizeLocale(locale.code))
      .filter((locale): locale is string => Boolean(locale))
      .map((locale) => locale.toLowerCase()),
  );

  validateTextField(
    'Subject',
    draft.subject,
    SUBJECT_MAX_LENGTH,
    allowedPlaceholders,
    errors,
    notificationType,
  );
  validateTextField(
    'Body',
    draft.body,
    BODY_MAX_LENGTH,
    allowedPlaceholders,
    errors,
    notificationType,
  );

  draft.translations.forEach((translation, index) => {
    const normalizedLocale = normalizeLocale(translation.locale);
    if (!normalizedLocale) {
      errors.push(`La traduccion ${index + 1} necesita un locale valido.`);
      return;
    }

    const localeKey = normalizedLocale.toLowerCase();
    if (supportedLocaleSet.size > 0 && !supportedLocaleSet.has(localeKey)) {
      errors.push(`El locale ${normalizedLocale} no está soportado por el backend.`);
    }

    if (seenLocales.has(localeKey)) {
      errors.push(`El locale ${normalizedLocale} esta duplicado.`);
    } else {
      seenLocales.add(localeKey);
    }

    validateTextField(
      `Translation ${index + 1} subject`,
      translation.subject,
      SUBJECT_MAX_LENGTH,
      allowedPlaceholders,
      errors,
      notificationType,
    );
    validateTextField(
      `Translation ${index + 1} body`,
      translation.body,
      BODY_MAX_LENGTH,
      allowedPlaceholders,
      errors,
      notificationType,
    );
  });

  if (allowedPlaceholders.length === 0) {
    errors.push('No hay placeholders permitidos cargados desde backend.');
  }

  return Array.from(new Set(errors));
}

function validateTextField(
  label: string,
  value: string,
  maxLength: number,
  allowedPlaceholders: string[],
  errors: string[],
  notificationType: NotificationTemplateNotificationType,
) {
  const trimmed = value.trim();
  if (!trimmed) {
    errors.push(`${label} no puede ir vacio.`);
    return;
  }
  if (trimmed.length > maxLength) {
    errors.push(`${label} supera el maximo de ${maxLength} caracteres.`);
  }

  for (const placeholder of extractPlaceholders(trimmed)) {
    if (!allowedPlaceholders.includes(placeholder)) {
      errors.push(`El placeholder ${placeholder} no esta permitido para ${notificationType}.`);
    }
  }
}

function extractPlaceholders(content: string): string[] {
  const matches = content.matchAll(/\{\{\s*(?<name>[^{}]+?)\s*\}\}/g);
  return Array.from(
    new Set(
      Array.from(matches)
        .map((match) => match.groups?.name?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  );
}

function normalizeLocale(locale: string): string {
  const trimmed = locale.trim();
  if (!trimmed) return '';

  try {
    return Intl.getCanonicalLocales(trimmed)[0] ?? trimmed;
  } catch {
    return trimmed;
  }
}

function SummaryStat({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className={cn(
          'mt-1 text-[12.5px] font-semibold leading-tight text-[color:var(--color-text-strong)]',
          mono && 'font-mono text-[11px] font-normal',
        )}
      >
        {value}
      </div>
    </div>
  );
}

function FieldLabel({
  id,
  label,
  helper,
  children,
}: {
  id: string;
  label: string;
  helper: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
        >
          {label}
        </label>
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
          {helper}
        </span>
      </div>
      {children}
    </div>
  );
}

function PreviewCard({
  title,
  subtitle,
  locale,
  subject,
  body,
}: {
  title: string;
  subtitle: string;
  locale: string;
  subject: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            {title}
          </div>
          <div className="mt-1 text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
            {subtitle}
          </div>
        </div>
        <span className="rounded-sm bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white">
          {locale}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2">
          <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Subject
          </div>
          <div className="mt-1 text-[12.5px] text-[color:var(--color-text-strong)]">
            {subject || 'Sin subject'}
          </div>
        </div>

        <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2">
          <div className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Body HTML
          </div>
          <div className="mt-2 rounded-md border border-dashed border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] leading-relaxed text-[color:var(--color-text-strong)]">
            {body ? (
              <iframe
                title={`${title} preview`}
                sandbox=""
                srcDoc={body}
                className="h-[180px] w-full rounded-md border-0 bg-[color:var(--color-surface)]"
              />
            ) : (
              <p className="text-[color:var(--color-text-faint)]">
                Sin contenido para previsualizar.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TranslationCard({
  index,
  translation,
  onChange,
  onRemove,
  registerFieldRef,
  onFocusField,
  idPrefix,
}: {
  index: number;
  translation: TemplateDraftTranslation;
  onChange: (index: number, patch: Partial<TemplateDraftTranslation>) => void;
  onRemove: (index: number) => void;
  registerFieldRef: (
    fieldKey: string,
  ) => (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  onFocusField: (fieldKey: ActiveFieldKey) => void;
  idPrefix: string;
}) {
  return (
    <div
      className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3"
      data-component-id={`CMP-R025.C12-Translation-${index}`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-sm bg-[color:var(--color-primary)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white">
              #{index + 1}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
              Translation locale
            </span>
          </div>
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="rounded-md border border-[color:var(--color-border)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface)]"
          >
            Quitar
          </button>
        </div>

        <div className="grid gap-3 lg:grid-cols-[160px_minmax(0,1fr)]">
          <FieldLabel id={`${idPrefix}-locale-${index}`} label="Locale" helper="BCP-47 / Culture">
            <input
              id={`${idPrefix}-locale-${index}`}
              type="text"
              value={translation.locale}
              ref={registerFieldRef(`translation-locale-${index}`)}
              onChange={(event) => onChange(index, { locale: event.target.value })}
              className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
              placeholder="es-ES"
            />
          </FieldLabel>
          <FieldLabel
            id={`${idPrefix}-translation-subject-${index}`}
            label="Subject"
            helper={`${translation.subject.trim().length}/${SUBJECT_MAX_LENGTH}`}
          >
            <input
              id={`${idPrefix}-translation-subject-${index}`}
              type="text"
              value={translation.subject}
              ref={registerFieldRef(`translation-subject-${index}`)}
              onFocus={() => onFocusField(`translation-subject-${index}`)}
              onChange={(event) => onChange(index, { subject: event.target.value })}
              className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
            />
          </FieldLabel>
        </div>

        <FieldLabel
          id={`${idPrefix}-translation-body-${index}`}
          label="Body HTML"
          helper={`${translation.body.trim().length}/${BODY_MAX_LENGTH}`}
        >
          <textarea
            id={`${idPrefix}-translation-body-${index}`}
            value={translation.body}
            ref={registerFieldRef(`translation-body-${index}`)}
            onFocus={() => onFocusField(`translation-body-${index}`)}
            onChange={(event) => onChange(index, { body: event.target.value })}
            className="min-h-[140px] w-full resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 font-mono text-[11.5px] leading-relaxed outline-none transition-colors focus-visible:border-[color:var(--color-primary)]"
          />
        </FieldLabel>
      </div>
    </div>
  );
}

function getFieldValue(draft: TemplateDraft, fieldKey: ActiveFieldKey): string {
  if (fieldKey === 'subject') return draft.subject;
  if (fieldKey === 'body') return draft.body;
  if (fieldKey.startsWith('translation-subject-')) {
    const index = Number(fieldKey.split('-').at(-1));
    return draft.translations[index]?.subject ?? '';
  }
  if (fieldKey.startsWith('translation-body-')) {
    const index = Number(fieldKey.split('-').at(-1));
    return draft.translations[index]?.body ?? '';
  }
  return '';
}

function setFieldValue(
  draft: TemplateDraft,
  fieldKey: ActiveFieldKey,
  value: string,
): TemplateDraft {
  if (fieldKey === 'subject') {
    return { ...draft, subject: value };
  }
  if (fieldKey === 'body') {
    return { ...draft, body: value };
  }
  if (fieldKey.startsWith('translation-subject-')) {
    const index = Number(fieldKey.split('-').at(-1));
    return {
      ...draft,
      translations: draft.translations.map((translation, translationIndex) =>
        translationIndex === index ? { ...translation, subject: value } : translation,
      ),
    };
  }
  if (fieldKey.startsWith('translation-body-')) {
    const index = Number(fieldKey.split('-').at(-1));
    return {
      ...draft,
      translations: draft.translations.map((translation, translationIndex) =>
        translationIndex === index ? { ...translation, body: value } : translation,
      ),
    };
  }
  return draft;
}

function describeActiveField(fieldKey: ActiveFieldKey): string {
  if (fieldKey === 'subject') return 'Subject principal';
  if (fieldKey === 'body') return 'Body principal';
  if (fieldKey.startsWith('translation-subject-')) {
    const index = Number(fieldKey.split('-').at(-1)) + 1;
    return `Subject de traduccion #${index}`;
  }
  if (fieldKey.startsWith('translation-body-')) {
    const index = Number(fieldKey.split('-').at(-1)) + 1;
    return `Body de traduccion #${index}`;
  }
  return 'ninguno';
}
