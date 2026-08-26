'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

type BroadcastScope = 'all' | 'selected';

export interface AdminUserBroadcastDraft {
  subject: string;
  body: string;
  scope: BroadcastScope;
  userIds: string[];
}

interface AdminUserBroadcastDialogProps {
  open: boolean;
  selectedCount: number;
  selectedIds: string[];
  onOpenChange: (open: boolean) => void;
  onPrepare: (draft: AdminUserBroadcastDraft) => void;
  submitting?: boolean;
}

const EMPTY_EDITOR_HTML = '<p><br></p>';
const MIN_SUBJECT_LENGTH = 3;

export function AdminUserBroadcastDialog({
  open,
  selectedCount,
  selectedIds,
  onOpenChange,
  onPrepare,
  submitting = false,
}: AdminUserBroadcastDialogProps) {
  const titleId = useId();
  const descId = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState(EMPTY_EDITOR_HTML);
  const [scope, setScope] = useState<BroadcastScope>(selectedCount > 0 ? 'selected' : 'all');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) {
      setSubject('');
      setBodyHtml(EMPTY_EDITOR_HTML);
      setScope(selectedCount > 0 ? 'selected' : 'all');
      setTouched(false);
      return;
    }

    setScope((current) => (current === 'selected' && selectedCount === 0 ? 'all' : current));
    requestAnimationFrame(() => {
      if (editorRef.current && editorRef.current.innerHTML.trim() === '') {
        editorRef.current.innerHTML = EMPTY_EDITOR_HTML;
      }
    });
  }, [open, selectedCount]);

  const bodyText = useMemo(() => stripHtml(bodyHtml), [bodyHtml]);
  const subjectValid = subject.trim().length >= MIN_SUBJECT_LENGTH;
  const bodyValid = bodyText.length > 0;
  const formValid = subjectValid && bodyValid;

  function runCommand(command: 'bold' | 'italic' | 'insertUnorderedList') {
    editorRef.current?.focus();
    document.execCommand(command);
    setBodyHtml(editorRef.current?.innerHTML ?? EMPTY_EDITOR_HTML);
  }

  function handleEditorInput() {
    setBodyHtml(editorRef.current?.innerHTML ?? EMPTY_EDITOR_HTML);
  }

  function handlePrepare() {
    setTouched(true);
    if (!formValid) return;

    onPrepare({
      subject: subject.trim(),
      body: bodyHtml,
      scope,
      userIds: scope === 'selected' ? selectedIds : [],
    });
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={descId}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-32px)] w-[calc(100vw-32px)] max-w-[720px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
          data-component-id="CMP-TV836-BroadcastDialog"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-border-soft)] px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                style={{
                  background: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
                  color: 'var(--color-primary)',
                }}
                aria-hidden="true"
              >
                <Icon name="mail" size={16} strokeWidth={2.25} />
              </span>
              <div className="min-w-0">
                <Dialog.Title
                  id={titleId}
                  className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight text-[color:var(--color-text-strong)]"
                >
                  Componer broadcast de email
                </Dialog.Title>
                <Dialog.Description
                  id={descId}
                  className="mt-1 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]"
                >
                  Prepara el subject, body enriquecido y alcance visual del envío.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-border)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
                aria-label="Cerrar diálogo"
              >
                <Icon name="x" size={13} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Subject
              </span>
              <input
                type="text"
                value={subject}
                maxLength={140}
                onChange={(event) => setSubject(event.target.value)}
                className={cn(
                  'h-10 rounded-xl border bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]',
                  touched && !subjectValid
                    ? 'border-[color:var(--color-primary)]'
                    : 'border-[color:var(--color-border)]',
                )}
                placeholder="Ej: Actualización importante de TrainingView"
                data-component-id="CMP-TV836-BroadcastDialog-Subject"
              />
            </label>

            <fieldset className="flex flex-col gap-2">
              <legend className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Alcance
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <ScopeOption
                  checked={scope === 'all'}
                  label="Todos los usuarios"
                  description="Sin limitar a la selección actual."
                  onChange={() => setScope('all')}
                />
                <ScopeOption
                  checked={scope === 'selected'}
                  label={`Usuarios seleccionados (${selectedCount})`}
                  description="Usa solo la selección visible actual."
                  disabled={selectedCount === 0}
                  onChange={() => setScope('selected')}
                />
              </div>
            </fieldset>

            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Body
                </span>
                <div
                  className="flex items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1"
                  aria-label="Formato del body"
                >
                  <FormatButton label="Negrita" onClick={() => runCommand('bold')}>
                    B
                  </FormatButton>
                  <FormatButton label="Cursiva" onClick={() => runCommand('italic')}>
                    I
                  </FormatButton>
                  <FormatButton
                    label="Lista"
                    onClick={() => runCommand('insertUnorderedList')}
                    icon="report"
                  />
                </div>
              </div>
              <div
                ref={editorRef}
                role="textbox"
                aria-multiline="true"
                contentEditable
                suppressContentEditableWarning
                onInput={handleEditorInput}
                onBlur={handleEditorInput}
                className={cn(
                  'min-h-[180px] rounded-xl border bg-[color:var(--color-surface)] px-3 py-2 text-[13px] leading-relaxed text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]',
                  '[&_ul]:ml-5 [&_ul]:list-disc [&_strong]:font-semibold',
                  touched && !bodyValid
                    ? 'border-[color:var(--color-primary)]'
                    : 'border-[color:var(--color-border)]',
                )}
                data-placeholder="Escribe el mensaje del broadcast..."
                data-component-id="CMP-TV836-BroadcastDialog-Body"
              />
              <div className="flex justify-between gap-3 text-[11.5px] text-[color:var(--color-text-muted)]">
                <span>{bodyText.length} caracteres</span>
                {touched && !formValid && (
                  <span className="text-[color:var(--color-olive)]">
                    Completa subject y body para preparar el broadcast.
                  </span>
                )}
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <Dialog.Close asChild>
              <button
                type="button"
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-muted)]"
              >
                Cancelar
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={handlePrepare}
              className={cn(
                'flex h-9 items-center gap-2 rounded-md bg-[color:var(--color-primary)] px-3 text-[12.5px] font-semibold text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)]',
                (submitting || !formValid) && 'opacity-80',
              )}
              data-component-id="CMP-TV836-BroadcastDialog-Prepare"
            >
              <Icon name="check" size={12} strokeWidth={2.25} />
              {submitting ? 'Enviando...' : 'Preparar broadcast'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ScopeOption({
  checked,
  label,
  description,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  description: string;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        'flex min-h-[72px] cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors',
        checked
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-surface-muted)]'
          : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-border)]',
        disabled && 'cursor-not-allowed opacity-55',
      )}
    >
      <input
        type="radio"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="mt-1 h-3.5 w-3.5 accent-[color:var(--color-primary)]"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
          {label}
        </span>
        <span className="text-[11.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          {description}
        </span>
      </span>
    </label>
  );
}

function FormatButton({
  label,
  onClick,
  children,
  icon,
}: {
  label: string;
  onClick: () => void;
  children?: React.ReactNode;
  icon?: 'report';
}) {
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded-sm text-[12px] font-bold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-olive)]"
    >
      {icon ? <Icon name={icon} size={13} strokeWidth={2.25} /> : children}
    </button>
  );
}

function stripHtml(html: string): string {
  if (typeof window === 'undefined') return '';
  const element = document.createElement('div');
  element.innerHTML = html;
  return (element.textContent ?? '').replace(/\u00a0/g, ' ').trim();
}
