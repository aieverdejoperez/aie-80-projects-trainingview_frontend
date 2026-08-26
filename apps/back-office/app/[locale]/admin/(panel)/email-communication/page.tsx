'use client';

import {
  EmailEditorWorkspace,
  EmailPlaceholdersBar,
  EmailTemplateHeader,
  EmailTemplateTypeTabs,
  EmailTranslationsManager,
  useEmailTemplateEditor,
} from '@/features/admin/email-communication';
import { useRequirePermission } from '@/lib/admin/use-require-permission';

export default function AdminEmailCommunicationPage() {
  useRequirePermission('notifications.write');

  const {
    authReady,
    loading,
    saving,
    templateTypes,
    selectedNotificationType,
    template,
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
    setActiveField,
    switchEditorMode,
    handleNotificationTypeChange,
    setDraftFieldValue,
    insertPlaceholderIntoActiveField,
    addTranslationRow,
    updateTranslationRow,
    removeTranslationRow,
    handleSaveTemplate,
    registerFieldRef,
    reload,
  } = useEmailTemplateEditor();

  if (!authReady || loading) {
    return (
      <div className="flex h-64 items-center justify-center font-mono text-xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        Cargando plantillas de correo...
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-sm)] space-y-4">
        <h1 className="font-[family-name:var(--font-display)] text-lg font-bold text-[color:var(--color-text-strong)]">
          {pageConfig.title}
        </h1>
        <p className="text-xs text-[color:var(--color-text-muted)]">
          {errorMessage ?? 'No se pudo cargar la plantilla desde el servidor.'}
        </p>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-lg bg-[color:var(--color-primary)] px-4 py-2 text-xs font-semibold text-[color:var(--color-on-primary)] transition-all hover:opacity-90 active:scale-95"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <EmailTemplateHeader
        title={pageConfig.title}
        description={pageConfig.description}
        notificationType={selectedNotificationType}
        statusMessage={statusMessage}
        errorMessage={errorMessage}
        templateTypesError={templateTypesError}
        saving={saving}
        hasValidationErrors={hasValidationErrors}
        validationErrors={validationErrors}
        onSave={() => void handleSaveTemplate()}
        onReload={() => void reload()}
      />

      {/* Template Type Selector Tabs */}
      <EmailTemplateTypeTabs
        selectedType={selectedNotificationType}
        templateTypes={templateTypes}
        onSelectType={handleNotificationTypeChange}
      />

      {/* Grid Layout: Main Editor + Placeholders & Translations */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Primary Template Editor Workspace */}
          <EmailEditorWorkspace
            draft={draft}
            editorMode={editorMode}
            activeField={activeField}
            templateId={template?.id}
            onFocusField={setActiveField}
            onChangeSubject={(val) => setDraftFieldValue('subject', val)}
            onChangeBody={(val) => setDraftFieldValue('body', val)}
            onSwitchMode={switchEditorMode}
            registerFieldRef={registerFieldRef}
          />

          {/* Translations Manager */}
          <EmailTranslationsManager
            translations={draft.translations}
            localeSuggestions={localeSuggestions}
            editorMode={editorMode}
            onAddTranslation={addTranslationRow}
            onUpdateTranslation={updateTranslationRow}
            onRemoveTranslation={removeTranslationRow}
            onFocusField={setActiveField}
            registerFieldRef={registerFieldRef}
          />
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6">
          {/* Interactive Placeholders Toolbar */}
          <EmailPlaceholdersBar
            placeholders={availablePlaceholders}
            activeFieldLabel={activeFieldLabel}
            onInsertPlaceholder={insertPlaceholderIntoActiveField}
          />
        </aside>
      </div>
    </div>
  );
}
