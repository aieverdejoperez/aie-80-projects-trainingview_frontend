import { Icon } from '@shared/ui';
import { useEffect, useRef, useState } from 'react';
import {
  type ActiveFieldKey,
  BODY_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  type TemplateDraft,
  type TemplateEditorMode,
} from '../types';
import { EmailPreviewCard } from './email-preview-card';

type EmailEditorWorkspaceProps = {
  draft: TemplateDraft;
  editorMode: TemplateEditorMode;
  activeField: ActiveFieldKey;
  templateId?: string;
  onFocusField: (fieldKey: ActiveFieldKey) => void;
  onChangeSubject: (subject: string) => void;
  onChangeBody: (body: string) => void;
  onSwitchMode: (mode: TemplateEditorMode) => void;
  registerFieldRef: (
    fieldKey: string,
  ) => (element: HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null) => void;
};

export function EmailEditorWorkspace({
  draft,
  editorMode,
  activeField,
  templateId,
  onFocusField,
  onChangeSubject,
  onChangeBody,
  onSwitchMode,
  registerFieldRef,
}: EmailEditorWorkspaceProps) {
  const [viewTab, setViewTab] = useState<'edit' | 'preview'>('edit');

  return (
    <div className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)] space-y-4">
      {/* Top Bar with Section Title & View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[color:var(--color-border-soft)] pb-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[color:var(--color-text-strong)]">
            Plantilla Principal (Idioma por defecto)
          </h2>
          <p className="text-xs text-[color:var(--color-text-muted)]">
            Edita el asunto y cuerpo principal del mensaje de correo electrónico.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Tab Switcher Edit vs Preview */}
          <div className="inline-flex rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setViewTab('edit')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-all ${
                viewTab === 'edit'
                  ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-xs'
                  : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
              }`}
            >
              <Icon name="edit-3" size={14} />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewTab('preview')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-all ${
                viewTab === 'preview'
                  ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-xs'
                  : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
              }`}
            >
              <Icon name="eye" size={14} />
              Vista previa
            </button>
          </div>

          {/* Editor Type Toggle (Text vs Rich) */}
          {viewTab === 'edit' && (
            <div className="inline-flex rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1 text-xs">
              <button
                type="button"
                onClick={() => onSwitchMode('text')}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  editorMode === 'text'
                    ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
                title="Modo texto / HTML sin formato visual"
              >
                HTML/Texto
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('rich')}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  editorMode === 'rich'
                    ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
                title="Modo editor enriquecido"
              >
                Visual
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace Content */}
      {viewTab === 'preview' ? (
        <EmailPreviewCard
          title="Vista Previa — Plantilla Base"
          locale="default"
          subject={draft.subject}
          body={draft.body}
        />
      ) : (
        <div className="space-y-4">
          {/* Subject Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="email-subject-input"
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]"
              >
                Asunto del correo (Subject)
              </label>
              <span
                className={`font-mono text-[10px] ${
                  draft.subject.trim().length > SUBJECT_MAX_LENGTH
                    ? 'text-[color:var(--color-primary-deep)] font-bold'
                    : 'text-[color:var(--color-text-faint)]'
                }`}
              >
                {draft.subject.trim().length} / {SUBJECT_MAX_LENGTH}
              </span>
            </div>
            <input
              id="email-subject-input"
              type="text"
              value={draft.subject}
              ref={registerFieldRef('subject')}
              onFocus={() => onFocusField('subject')}
              onChange={(e) => onChangeSubject(e.target.value)}
              placeholder="Ej: Código de verificación de tu cuenta"
              className="w-full rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2.5 text-xs font-medium text-[color:var(--color-text-strong)] outline-none transition-all focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-primary)_15%,transparent)]"
            />
          </div>

          {/* Body Editor */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="email-body-input"
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]"
              >
                Cuerpo del correo (Body HTML)
              </label>
              <span
                className={`font-mono text-[10px] ${
                  draft.body.trim().length > BODY_MAX_LENGTH
                    ? 'text-[color:var(--color-primary-deep)] font-bold'
                    : 'text-[color:var(--color-text-faint)]'
                }`}
              >
                {draft.body.trim().length} / {BODY_MAX_LENGTH}
              </span>
            </div>

            <BodyInputArea
              id="email-body-input"
              value={draft.body}
              mode={editorMode}
              fieldKey="body"
              registerFieldRef={registerFieldRef}
              onFocusField={onFocusField}
              onChange={onChangeBody}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function BodyInputArea({
  id,
  value,
  mode,
  fieldKey,
  registerFieldRef,
  onFocusField,
  onChange,
}: {
  id: string;
  value: string;
  mode: TemplateEditorMode;
  fieldKey: ActiveFieldKey;
  registerFieldRef: (
    fieldKey: string,
  ) => (element: HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null) => void;
  onFocusField: (fieldKey: ActiveFieldKey) => void;
  onChange: (value: string) => void;
}) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastCommittedValueRef = useRef(value);

  function registerEditorRef(
    element: HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null,
  ) {
    registerFieldRef(fieldKey)(element);
    if (element instanceof HTMLDivElement) {
      editorRef.current = element;
      if (element.innerHTML !== value) {
        element.innerHTML = value;
      }
      lastCommittedValueRef.current = value;
    }
  }

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const isFocused = document.activeElement === editor;
    if (!isFocused && value !== lastCommittedValueRef.current && editor.innerHTML !== value) {
      editor.innerHTML = value;
      lastCommittedValueRef.current = value;
    }
  }, [value]);

  function commitEditorValue() {
    const nextValue = editorRef.current?.innerHTML ?? '';
    lastCommittedValueRef.current = nextValue;
    onChange(nextValue);
  }

  function applyRichCommand(command: string, val?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, val);
    commitEditorValue();
  }

  if (mode === 'text') {
    return (
      <textarea
        id={id}
        value={value}
        ref={registerFieldRef(fieldKey)}
        onFocus={() => onFocusField(fieldKey)}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Escribe el código HTML o texto plano del correo aquí..."
        className="min-h-[260px] w-full resize-y rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 font-mono text-xs leading-relaxed text-[color:var(--color-text-strong)] outline-none transition-all focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-primary)_15%,transparent)]"
      />
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1 text-xs">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyRichCommand('bold')}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg font-bold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface)]"
          title="Negrita"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyRichCommand('italic')}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg italic text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface)]"
          title="Cursiva"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyRichCommand('underline')}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg underline text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface)]"
          title="Subrayado"
        >
          U
        </button>
        <span className="h-4 w-px bg-[color:var(--color-border)] mx-1" />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => applyRichCommand('removeFormat')}
          className="inline-flex h-7 px-2 items-center justify-center rounded-lg text-[11px] font-medium text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)]"
          title="Limpiar formato"
        >
          Limpiar formato
        </button>
      </div>

      <div
        id={id}
        role="textbox"
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        ref={registerEditorRef}
        onFocus={() => onFocusField(fieldKey)}
        onBlur={commitEditorValue}
        className="min-h-[240px] w-full overflow-auto rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 text-xs leading-relaxed text-[color:var(--color-text-strong)] outline-none transition-all focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-primary)_15%,transparent)]"
      />
    </div>
  );
}
