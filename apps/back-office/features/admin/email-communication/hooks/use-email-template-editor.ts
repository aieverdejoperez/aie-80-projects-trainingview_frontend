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
import { getAccessToken, refreshSession } from '@shared/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ActiveFieldKey,
  BODY_MAX_LENGTH,
  EMAIL_TEMPLATE_PAGE_CONFIGS,
  type EmailTemplateNotificationTypeKey,
  SUBJECT_MAX_LENGTH,
  type TemplateDraft,
  type TemplateDraftTranslation,
  type TemplateEditorMode,
} from '../types';

export function useEmailTemplateEditor() {
  const [templateTypes, setTemplateTypes] = useState<NotificationTemplateType[]>([]);
  const [selectedNotificationType, setSelectedNotificationType] =
    useState<NotificationTemplateNotificationType>('emailValidation');
  const [template, setTemplate] = useState<NotificationTemplate | null>(null);
  const [supportedLocales, setSupportedLocales] = useState<SupportedLocale[]>([]);
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [templateTypesError, setTemplateTypesError] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<ActiveFieldKey>('body');
  const [editorMode, setEditorMode] = useState<TemplateEditorMode>('text');

  const fieldRefs = useRef<
    Record<string, HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null>
  >({});
  const selectedNotificationTypeRef = useRef(selectedNotificationType);

  const pageConfig = useMemo(
    () =>
      EMAIL_TEMPLATE_PAGE_CONFIGS[
        (selectedNotificationType as EmailTemplateNotificationTypeKey) ?? 'emailValidation'
      ] ?? EMAIL_TEMPLATE_PAGE_CONFIGS.emailValidation,
    [selectedNotificationType],
  );

  useEffect(() => {
    selectedNotificationTypeRef.current = selectedNotificationType;
  }, [selectedNotificationType]);

  useEffect(() => {
    let cancelled = false;

    async function ensureAuthReady() {
      if (!getAccessToken()) {
        await refreshSession();
      }
      if (!cancelled) {
        setAuthReady(true);
      }
    }

    void ensureAuthReady();

    return () => {
      cancelled = true;
    };
  }, []);

  function registerFieldRef(fieldKey: string) {
    return (element: HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null) => {
      fieldRefs.current[fieldKey] = element;
    };
  }

  const applyTemplateResponse = useCallback(
    (
      notificationType: NotificationTemplateNotificationType,
      response: NotificationTemplate,
      message = 'Plantilla cargada correctamente.',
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

  function resolveNotificationTypeSelection(
    currentType: NotificationTemplateNotificationType,
    types: NotificationTemplateType[],
  ): NotificationTemplateNotificationType {
    return (
      types.find((item) => item.notificationType === currentType)?.notificationType ??
      types[0]?.notificationType ??
      currentType
    );
  }

  const reload = useCallback(async () => {
    setErrorMessage(null);
    setTemplateTypesError(null);
    setLoading(true);
    try {
      let types: NotificationTemplateType[] = [];
      try {
        types = await fetchNotificationTemplateTypes();
        setTemplateTypes(types);
      } catch (error) {
        setTemplateTypes([]);
        setTemplateTypesError(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar el catálogo de tipos de email.',
        );
      }
      try {
        const locales = await fetchSupportedLocales();
        setSupportedLocales(locales);
      } catch (error) {
        setSupportedLocales([]);
        setErrorMessage(
          error instanceof Error ? error.message : 'No se pudo cargar los idiomas soportados.',
        );
      }
      const notificationType = resolveNotificationTypeSelection(
        selectedNotificationTypeRef.current,
        types,
      );
      if (notificationType !== selectedNotificationTypeRef.current) {
        setSelectedNotificationType(notificationType);
      }
      try {
        const response = await fetchNotificationTemplate(notificationType);
        applyTemplateResponse(notificationType, response);
      } catch (error) {
        if (isNotificationTemplateNotFoundError(error)) {
          applyEmptyTemplateResponse(
            notificationType,
            'No existe plantilla guardada para este tipo. Se muestra formulario limpio.',
          );
        } else {
          throw error;
        }
      }
    } catch (error) {
      setTemplate(null);
      setDraft(null);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo cargar la plantilla.');
    } finally {
      setLoading(false);
    }
  }, [applyEmptyTemplateResponse, applyTemplateResponse]);

  useEffect(() => {
    if (!authReady) return;
    void reload();
  }, [authReady, reload]);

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

  function updateDraft(updater: (current: TemplateDraft) => TemplateDraft) {
    setDraft((current) => (current ? updater(current) : current));
    setStatusMessage(null);
  }

  function setDraftFieldValue(fieldKey: ActiveFieldKey, value: string) {
    updateDraft((current) => setFieldValue(current, fieldKey, value));
  }

  function readRichEditorValue(fieldKey: string, fallbackValue: string) {
    const ref = fieldRefs.current[fieldKey];
    if (ref instanceof HTMLDivElement && ref.isContentEditable) {
      return ref.innerHTML;
    }
    return fallbackValue;
  }

  function commitDraftFromRichEditors(currentDraft: TemplateDraft) {
    return {
      ...currentDraft,
      body: readRichEditorValue('body', currentDraft.body),
      translations: currentDraft.translations.map((translation, index) => ({
        ...translation,
        body: readRichEditorValue(`translation-body-${index}`, translation.body),
      })),
    };
  }

  function switchEditorMode(nextMode: TemplateEditorMode) {
    if (nextMode === editorMode) return;
    updateDraft((current) => (current ? commitDraftFromRichEditors(current) : current));
    setEditorMode(nextMode);
  }

  function insertPlaceholderIntoActiveField(placeholder: string) {
    if (!draft) return;
    const fieldKey = activeField;
    const ref = fieldRefs.current[fieldKey];
    const currentValue = getFieldValue(draft, fieldKey);
    const insertion = `{{${placeholder}}}`;

    if (ref instanceof HTMLDivElement && ref.isContentEditable) {
      const nextValue = insertTextIntoContentEditable(ref, insertion);
      setDraftFieldValue(fieldKey, nextValue);
      setStatusMessage(`Se insertó ${insertion} en ${activeFieldLabel}.`);
      return;
    }

    const textRef = ref as HTMLInputElement | HTMLTextAreaElement | null;
    const selectionStart =
      typeof textRef?.selectionStart === 'number' ? textRef.selectionStart : currentValue.length;
    const selectionEnd =
      typeof textRef?.selectionEnd === 'number' ? textRef.selectionEnd : currentValue.length;
    const nextValue =
      currentValue.slice(0, selectionStart) + insertion + currentValue.slice(selectionEnd);

    setDraftFieldValue(fieldKey, nextValue);
    setStatusMessage(`Se insertó ${insertion} en ${activeFieldLabel}.`);

    window.requestAnimationFrame(() => {
      textRef?.focus();
      textRef?.setSelectionRange?.(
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
          'No existe plantilla guardada para este tipo. Se muestra formulario limpio.',
        );
      } else {
        setErrorMessage(error instanceof Error ? error.message : 'No se pudo cargar la plantilla.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleNotificationTypeChange(notificationType: NotificationTemplateNotificationType) {
    if (notificationType === selectedNotificationType) return;
    setSelectedNotificationType(notificationType);
    void loadTemplateForType(notificationType);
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

    const committedDraft = commitDraftFromRichEditors(draft);
    setDraft(committedDraft);

    const serializedDraft = serializeDraft(committedDraft);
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
      setStatusMessage(`La plantilla "${pageConfig.title}" se guardó correctamente.`);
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

  return {
    authReady,
    loading,
    saving,
    templateTypes,
    selectedNotificationType,
    template,
    supportedLocales,
    draft,
    pageConfig,
    statusMessage,
    errorMessage,
    templateTypesError,
    activeField,
    activeFieldLabel,
    editorMode,
    availablePlaceholders,
    validationErrors,
    hasValidationErrors,
    localeSuggestions,
    supportedTemplateType,
    setActiveField,
    switchEditorMode,
    handleNotificationTypeChange,
    updateDraft,
    setDraftFieldValue,
    insertPlaceholderIntoActiveField,
    addTranslationRow,
    updateTranslationRow,
    removeTranslationRow,
    handleSaveTemplate,
    registerFieldRef,
    reload,
  };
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
    'Asunto principal (Subject)',
    draft.subject,
    SUBJECT_MAX_LENGTH,
    allowedPlaceholders,
    errors,
    notificationType,
  );
  validateTextField(
    'Cuerpo del mensaje (Body)',
    draft.body,
    BODY_MAX_LENGTH,
    allowedPlaceholders,
    errors,
    notificationType,
  );

  draft.translations.forEach((translation, index) => {
    const normalizedLocale = normalizeLocale(translation.locale);
    if (!normalizedLocale) {
      errors.push(`La traducción #${index + 1} necesita un idioma válido.`);
      return;
    }

    const localeKey = normalizedLocale.toLowerCase();
    if (supportedLocaleSet.size > 0 && !supportedLocaleSet.has(localeKey)) {
      errors.push(`El idioma ${normalizedLocale} no está en el catálogo del sistema.`);
    }

    if (seenLocales.has(localeKey)) {
      errors.push(`El idioma ${normalizedLocale} está duplicado.`);
    } else {
      seenLocales.add(localeKey);
    }

    validateTextField(
      `Asunto de traducción #${index + 1}`,
      translation.subject,
      SUBJECT_MAX_LENGTH,
      allowedPlaceholders,
      errors,
      notificationType,
    );
    validateTextField(
      `Cuerpo de traducción #${index + 1}`,
      translation.body,
      BODY_MAX_LENGTH,
      allowedPlaceholders,
      errors,
      notificationType,
    );
  });

  if (allowedPlaceholders.length === 0) {
    errors.push('No hay placeholders permitidos cargados desde el backend.');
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
    errors.push(`${label} no puede estar vacío.`);
    return;
  }
  if (trimmed.length > maxLength) {
    errors.push(`${label} supera el máximo de ${maxLength} caracteres.`);
  }

  for (const placeholder of extractPlaceholders(trimmed)) {
    if (!allowedPlaceholders.includes(placeholder)) {
      errors.push(`El placeholder {{${placeholder}}} no está permitido para ${notificationType}.`);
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

export function normalizeLocale(locale: string): string {
  const trimmed = locale.trim();
  if (!trimmed) return '';

  try {
    return Intl.getCanonicalLocales(trimmed)[0] ?? trimmed;
  } catch {
    return trimmed;
  }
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
  if (fieldKey === 'subject') return 'Asunto principal';
  if (fieldKey === 'body') return 'Cuerpo principal';
  if (fieldKey.startsWith('translation-subject-')) {
    const index = Number(fieldKey.split('-').at(-1)) + 1;
    return `Asunto de traducción #${index}`;
  }
  if (fieldKey.startsWith('translation-body-')) {
    const index = Number(fieldKey.split('-').at(-1)) + 1;
    return `Cuerpo de traducción #${index}`;
  }
  return 'campo activo';
}

function insertTextIntoContentEditable(element: HTMLDivElement, insertion: string): string {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    element.focus();
    element.innerHTML = `${element.innerHTML}${insertion}`;
    return element.innerHTML;
  }

  const range = selection.getRangeAt(0);
  if (!element.contains(range.commonAncestorContainer)) {
    element.focus();
    element.innerHTML = `${element.innerHTML}${insertion}`;
    return element.innerHTML;
  }

  range.deleteContents();
  const textNode = document.createTextNode(insertion);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  return element.innerHTML;
}
