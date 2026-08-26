import { Icon } from '@shared/ui';
import { useState } from 'react';
import {
  type ActiveFieldKey,
  BODY_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  type TemplateDraftTranslation,
  type TemplateEditorMode,
} from '../types';
import { EmailPreviewCard } from './email-preview-card';

type EmailTranslationsManagerProps = {
  translations: TemplateDraftTranslation[];
  localeSuggestions: string[];
  editorMode: TemplateEditorMode;
  onAddTranslation: (locale?: string) => void;
  onUpdateTranslation: (index: number, patch: Partial<TemplateDraftTranslation>) => void;
  onRemoveTranslation: (index: number) => void;
  onFocusField: (fieldKey: ActiveFieldKey) => void;
  registerFieldRef: (
    fieldKey: string,
  ) => (element: HTMLInputElement | HTMLTextAreaElement | HTMLDivElement | null) => void;
};

export function EmailTranslationsManager({
  translations,
  localeSuggestions,
  editorMode,
  onAddTranslation,
  onUpdateTranslation,
  onRemoveTranslation,
  onFocusField,
  registerFieldRef,
}: EmailTranslationsManagerProps) {
  const [activeTranslationTab, setActiveTranslationTab] = useState<number | null>(
    translations.length > 0 ? 0 : null,
  );
  const [previewTranslationIndex, setPreviewTranslationIndex] = useState<number | null>(null);

  return (
    <div className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)] space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[color:var(--color-border-soft)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight text-[color:var(--color-text-strong)]">
              Traducciones Multi-Idioma
            </h2>
            <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]">
              {translations.length}
            </span>
          </div>
          <p className="text-xs text-[color:var(--color-text-muted)]">
            Define versiones traducidas del correo (opcional) según el idioma preferido del
            destinatario.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onAddTranslation();
            setActiveTranslationTab(translations.length);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-text-strong)] transition-all hover:bg-[color:var(--color-surface)] active:scale-95 shadow-xs self-start sm:self-auto"
        >
          <Icon name="plus" size={14} className="text-[color:var(--color-olive)]" />
          Añadir traducción
        </button>
      </div>

      {/* Quick Locale Suggestions Bar */}
      {localeSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs bg-[color:var(--color-surface-muted)] p-3 rounded-xl border border-[color:var(--color-border-soft)]">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
            Sugerencias de idioma:
          </span>
          {localeSuggestions.map((locale) => (
            <button
              key={locale}
              type="button"
              onClick={() => {
                onAddTranslation(locale);
                setActiveTranslationTab(translations.length);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[color:var(--color-text-strong)] transition-all hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
            >
              <Icon name="plus" size={10} />
              <span className="uppercase">{locale}</span>
            </button>
          ))}
        </div>
      )}

      {/* Translations List */}
      {translations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-8 text-center text-xs text-[color:var(--color-text-muted)]">
          <Icon name="globe" size={28} className="mb-2 text-[color:var(--color-text-faint)]" />
          <p className="font-medium text-[color:var(--color-text-strong)]">
            No hay traducciones configuradas
          </p>
          <p className="mt-1 max-w-sm text-[color:var(--color-text-faint)]">
            Si no agregas traducciones, el sistema enviará la plantilla base por defecto.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {translations.map((translation, index) => {
            const isExpanded = activeTranslationTab === index;
            const isPreviewing = previewTranslationIndex === index;

            return (
              <div
                key={`${translation.locale}-${index}`}
                className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] transition-all shadow-xs"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-[color:var(--color-surface)] border-b border-[color:var(--color-border-soft)]">
                  <button
                    type="button"
                    onClick={() => setActiveTranslationTab(isExpanded ? null : index)}
                    className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-strong)]"
                  >
                    <Icon
                      name={isExpanded ? 'chevron-down' : 'chevron-right'}
                      size={16}
                      className="text-[color:var(--color-text-faint)]"
                    />
                    <span className="rounded bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[color:var(--color-on-primary)]">
                      {translation.locale || `#${index + 1}`}
                    </span>
                    <span>{translation.subject || '(Sin asunto)'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewTranslationIndex(isPreviewing ? null : index)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] font-semibold text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]"
                    >
                      <Icon name="eye" size={12} />
                      {isPreviewing ? 'Ocultar preview' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveTranslation(index)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] font-semibold text-[color:var(--color-olive)] hover:bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]"
                    >
                      <Icon name="trash-2" size={12} />
                      Quitar
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                {isExpanded && (
                  <div className="p-4 bg-[color:var(--color-surface)] space-y-3">
                    {isPreviewing ? (
                      <EmailPreviewCard
                        title={`Vista Previa — Traducción ${translation.locale}`}
                        locale={translation.locale || `#${index + 1}`}
                        subject={translation.subject}
                        body={translation.body}
                      />
                    ) : (
                      <div className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
                          <div className="space-y-1">
                            <label
                              htmlFor={`trans-locale-${index}`}
                              className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
                            >
                              Código Idioma (ISO)
                            </label>
                            <input
                              id={`trans-locale-${index}`}
                              type="text"
                              value={translation.locale}
                              ref={registerFieldRef(`translation-locale-${index}`)}
                              onChange={(e) =>
                                onUpdateTranslation(index, {
                                  locale: e.target.value,
                                })
                              }
                              placeholder="es, en, ca"
                              className="w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 font-mono text-xs font-semibold text-[color:var(--color-text-strong)] uppercase outline-none focus:border-[color:var(--color-primary)]"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <label
                                htmlFor={`trans-subject-${index}`}
                                className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
                              >
                                Asunto Traducido (Subject)
                              </label>
                              <span className="font-mono text-[9px] text-[color:var(--color-text-faint)]">
                                {translation.subject.trim().length} / {SUBJECT_MAX_LENGTH}
                              </span>
                            </div>
                            <input
                              id={`trans-subject-${index}`}
                              type="text"
                              value={translation.subject}
                              ref={registerFieldRef(`translation-subject-${index}`)}
                              onFocus={() => onFocusField(`translation-subject-${index}`)}
                              onChange={(e) =>
                                onUpdateTranslation(index, {
                                  subject: e.target.value,
                                })
                              }
                              placeholder="Asunto en este idioma..."
                              className="w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-xs text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor={`trans-body-${index}`}
                              className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
                            >
                              Cuerpo Traducido (Body HTML)
                            </label>
                            <span className="font-mono text-[9px] text-[color:var(--color-text-faint)]">
                              {translation.body.trim().length} / {BODY_MAX_LENGTH}
                            </span>
                          </div>
                          <textarea
                            id={`trans-body-${index}`}
                            value={translation.body}
                            ref={registerFieldRef(`translation-body-${index}`)}
                            onFocus={() => onFocusField(`translation-body-${index}`)}
                            onChange={(e) =>
                              onUpdateTranslation(index, {
                                body: e.target.value,
                              })
                            }
                            placeholder="Contenido HTML del correo traducido..."
                            className="min-h-[140px] w-full resize-y rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 font-mono text-xs text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
