'use client';

import {
  type SikuAdminAgentConfig,
  type SikuModelStep,
  fetchSikuAdminAgentConfig,
  updateSikuAdminAgentConfig,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { useEffect, useState } from 'react';
import { SikuBadge, SikuCard, SikuStateBlock, fmtTokens, useSikuFetch } from './siku-shared';

const MODEL_PRESETS = [
  {
    label: 'Gemini 1.5 Flash (Google - Rápido & Económico)',
    value: 'gemini-1.5-flash',
  },
  {
    label: 'Gemini 1.5 Pro (Google - Razonamiento Avanzado)',
    value: 'gemini-1.5-pro',
  },
  {
    label: 'Gemini 3.5 Pro (Google - Alta Capacidad)',
    value: 'gemini-3.5-pro',
  },
  { label: 'GPT-4o Mini (OpenAI - Ligero)', value: 'gpt-4o-mini' },
  { label: 'GPT-4o (OpenAI - Multimodal Avanzado)', value: 'gpt-4o' },
  {
    label: 'Claude 3.5 Sonnet (Anthropic - Alta Precisión)',
    value: 'claude-3-5-sonnet',
  },
  {
    label: 'Claude 3.5 Haiku (Anthropic - Latencia Baja)',
    value: 'claude-3-5-haiku',
  },
];

export function SikuAgentTab() {
  const canWrite = useHasPermission('siku.write');
  const { state, reload } = useSikuFetch<SikuAdminAgentConfig>(async () => {
    return await fetchSikuAdminAgentConfig();
  }, []);

  if (state.status !== 'ready')
    return <SikuStateBlock state={state} onRetry={() => void reload()} />;

  return <SikuAgentForm configData={state.data} canWrite={canWrite} reload={reload} />;
}

function SikuAgentForm({
  configData,
  canWrite,
  reload,
}: {
  configData: SikuAdminAgentConfig;
  canWrite: boolean;
  reload: () => Promise<void>;
}) {
  const config = configData.config;
  const [enabled, setEnabled] = useState(!!config);
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'critical'>(
    (config?.priority as 'low' | 'normal' | 'high' | 'critical') ?? 'normal',
  );

  // Inicializar el pipeline en cascada (Waterfall)
  const [pipeline, setPipeline] = useState<SikuModelStep[]>(() => {
    if (config?.models_pipeline && config.models_pipeline.length > 0) {
      return config.models_pipeline;
    }
    // Fallback desde campos planos heredados
    const list: SikuModelStep[] = [];
    const globalMax = config?.max_tokens_per_agent ?? 4096;
    if (config?.llm_primary) {
      list.push({
        model:
          typeof config.llm_primary === 'string' ? config.llm_primary : config.llm_primary.model,
        provider:
          typeof config.llm_primary === 'object' && 'provider' in config.llm_primary
            ? config.llm_primary.provider
            : 'openai-compatible',
        max_tokens: globalMax,
      });
    }
    if (config?.llm_fallback_1) {
      list.push({
        model:
          typeof config.llm_fallback_1 === 'string'
            ? config.llm_fallback_1
            : config.llm_fallback_1.model,
        provider:
          typeof config.llm_fallback_1 === 'object' && 'provider' in config.llm_fallback_1
            ? config.llm_fallback_1.provider
            : 'openai-compatible',
        max_tokens: Math.min(globalMax * 2, 8192),
      });
    }
    if (config?.llm_fallback_2) {
      list.push({
        model:
          typeof config.llm_fallback_2 === 'string'
            ? config.llm_fallback_2
            : config.llm_fallback_2.model,
        provider:
          typeof config.llm_fallback_2 === 'object' && 'provider' in config.llm_fallback_2
            ? config.llm_fallback_2.provider
            : 'openai-compatible',
        max_tokens: Math.min(globalMax * 3, 16384),
      });
    }
    if (config?.llm_fallback_3) {
      list.push({
        model:
          typeof config.llm_fallback_3 === 'string'
            ? config.llm_fallback_3
            : config.llm_fallback_3.model,
        provider:
          typeof config.llm_fallback_3 === 'object' && 'provider' in config.llm_fallback_3
            ? config.llm_fallback_3.provider
            : 'openai-compatible',
        max_tokens: Math.min(globalMax * 4, 32768),
      });
    }

    if (list.length === 0) {
      return [
        { model: 'gemini-1.5-flash', provider: 'gemini', max_tokens: 2000 },
        { model: 'gemini-1.5-pro', provider: 'gemini', max_tokens: 4000 },
        { model: 'claude-3-5-sonnet', provider: 'openai-compatible', max_tokens: 8000 },
      ];
    }
    return list;
  });

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (config?.models_pipeline) {
      setPipeline(config.models_pipeline);
    }
  }, [config]);

  const addStep = () => {
    setPipeline((prev) => [
      ...prev,
      {
        model: 'gemini-1.5-flash',
        provider: 'gemini',
        max_tokens: (prev[prev.length - 1]?.max_tokens ?? 2000) * 2,
      },
    ]);
  };

  const removeStep = (index: number) => {
    setPipeline((prev) => prev.filter((_, i) => i !== index));
  };

  const updateStep = (index: number, key: keyof SikuModelStep, val: string | number) => {
    setPipeline((prev) => {
      const next = [...prev];
      const current = next[index];
      if (!current) return prev;
      next[index] = { ...current, [key]: val };
      return next;
    });
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= pipeline.length) return;
    setPipeline((prev) => {
      const next = [...prev];
      const temp = next[index]!;
      next[index] = next[targetIndex]!;
      next[targetIndex] = temp;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canWrite) return;
    setActionError(null);

    if (enabled && pipeline.length === 0) {
      setActionError(
        'Debes añadir al menos un modelo al Waterfall si la configuración está activa.',
      );
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData(e.currentTarget);
      const reason = (formData.get('reason') as string) || '';

      let newConfig: NonNullable<SikuAdminAgentConfig['config']> | null = null;

      if (enabled && pipeline.length > 0) {
        const primary = pipeline[0]!;
        newConfig = {
          llm_primary: { model: primary.model, provider: primary.provider },
          llm_fallback_1: pipeline[1]
            ? { model: pipeline[1].model, provider: pipeline[1].provider }
            : null,
          llm_fallback_2: pipeline[2]
            ? { model: pipeline[2].model, provider: pipeline[2].provider }
            : null,
          llm_fallback_3: pipeline[3]
            ? { model: pipeline[3].model, provider: pipeline[3].provider }
            : null,
          priority,
          max_tokens_per_agent: primary.max_tokens,
          models_pipeline: pipeline,
        };
      }

      await updateSikuAdminAgentConfig(newConfig!, reason);
      await emitAudit({
        action: 'admin.siku.agent_config',
        entity: { type: 'siku_settings', id: 'agent_config' },
        severity: 'WARN',
        reason: `Configuración de Agente SIKU (Waterfall) actualizada · ${reason}`,
      });
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] p-3 text-[12px] text-[color:var(--color-olive)]"
        >
          {actionError}
        </div>
      )}

      <SikuCard
        title="Enrutado de Modelos IA · Cascada / Waterfall con Límites por Modelo"
        subtitle="Define el orden de fallback y el límite máximo de tokens para cada modelo (Optimización de Costes)"
        componentId="CMP-R025.C09-SIKU-AgentConfigWaterfall"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="enabled"
                name="enabled"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                disabled={!canWrite}
                className="h-4 w-4 rounded accent-[color:var(--color-primary)]"
              />
              <label htmlFor="enabled" className="text-[13px] font-semibold">
                Habilitar enrutado personalizado en cascada (Waterfall)
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="priority"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Prioridad:
              </label>
              <select
                id="priority"
                name="priority"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as 'low' | 'normal' | 'high' | 'critical')
                }
                disabled={!canWrite || !enabled}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px] focus:border-[color:var(--color-primary)] focus:outline-none"
              >
                <option value="low">Baja (Low)</option>
                <option value="normal">Normal</option>
                <option value="high">Alta (High)</option>
                <option value="critical">Crítica (Critical)</option>
              </select>
            </div>
          </div>

          {/* Flujo de Cascada / Diagrama Visual */}
          {enabled && (
            <div className="flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                Flujo Activo de Conmutación (Waterfall Pipeline):
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {pipeline.length === 0 ? (
                  <span className="text-[12px] text-[color:var(--color-text-faint)]">
                    Sin modelos configurados. Añade uno a continuación.
                  </span>
                ) : (
                  pipeline.map((step, idx) => (
                    <div key={`flow-${idx}`} className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px] shadow-[var(--shadow-sm)]">
                        <span className="font-mono text-[10px] font-bold text-[color:var(--color-text-muted)]">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-[color:var(--color-text-strong)]">
                          {step.model || '(Sin modelo)'}
                        </span>
                        <SikuBadge tone={idx === 0 ? 'success' : 'neutral'}>
                          {fmtTokens(step.max_tokens)} tkns
                        </SikuBadge>
                      </div>
                      {idx < pipeline.length - 1 && (
                        <span className="font-mono text-[13px] text-[color:var(--color-text-muted)]">
                          ➔
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Lista editable de modelos y límite de tokens por modelo */}
          {enabled && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-strong)]">
                  Secuencia de Modelos y Límites de Tokens ({pipeline.length})
                </h4>
                {canWrite && (
                  <button
                    type="button"
                    onClick={addStep}
                    className="flex items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
                  >
                    + Añadir Modelo al Waterfall
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                {pipeline.map((step, idx) => {
                  const isPreset = MODEL_PRESETS.some((p) => p.value === step.model);
                  return (
                    <div
                      key={`step-${idx}`}
                      className="grid grid-cols-[80px_1fr_140px_100px] items-center gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 transition-colors hover:border-[color:var(--color-border)]"
                    >
                      {/* Nivel / Orden */}
                      <div className="flex flex-col">
                        <span className="font-mono text-[10px] uppercase text-[color:var(--color-text-faint)]">
                          {idx === 0 ? 'Principal' : `Fallback ${idx}`}
                        </span>
                        <span className="font-mono text-[12px] font-bold">Paso #{idx + 1}</span>
                      </div>

                      {/* Selección de Modelo */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono uppercase text-[color:var(--color-text-faint)]">
                          Modelo IA & Proveedor
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={isPreset ? step.model : 'custom'}
                            onChange={(e) => {
                              if (e.target.value !== 'custom') {
                                updateStep(idx, 'model', e.target.value);
                              }
                            }}
                            disabled={!canWrite}
                            className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[12px] outline-none focus:border-[color:var(--color-primary)]"
                          >
                            {MODEL_PRESETS.map((preset) => (
                              <option key={preset.value} value={preset.value}>
                                {preset.label}
                              </option>
                            ))}
                            <option value="custom">Otro modelo personalizado…</option>
                          </select>
                          {!isPreset && (
                            <input
                              type="text"
                              value={step.model}
                              placeholder="ej: gpt-4.5-preview"
                              onChange={(e) => updateStep(idx, 'model', e.target.value)}
                              disabled={!canWrite}
                              className="w-48 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[12px] outline-none focus:border-[color:var(--color-primary)]"
                            />
                          )}
                          <select
                            value={step.provider || 'openai-compatible'}
                            onChange={(e) => updateStep(idx, 'provider', e.target.value)}
                            disabled={!canWrite}
                            className="w-32 flex-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[12px] outline-none focus:border-[color:var(--color-primary)]"
                          >
                            <option value="nvidia">NVIDIA</option>
                            <option value="gemini">Gemini</option>
                            <option value="openai-compatible">OpenAI-compatible</option>
                          </select>
                        </div>
                      </div>

                      {/* Límite de Tokens por modelo */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-mono uppercase text-[color:var(--color-text-faint)]">
                          Máx. Tokens (Paso #{idx + 1})
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="100"
                          value={step.max_tokens}
                          onChange={(e) =>
                            updateStep(
                              idx,
                              'max_tokens',
                              Number.parseInt(e.target.value, 10) || 1000,
                            )
                          }
                          disabled={!canWrite}
                          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 font-mono text-[12px] outline-none focus:border-[color:var(--color-primary)]"
                        />
                      </div>

                      {/* Acciones Reordenar / Borrar */}
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={!canWrite || idx === 0}
                          onClick={() => moveStep(idx, 'up')}
                          title="Subir prioridad"
                          className="rounded border border-[color:var(--color-border)] p-1 text-[11px] disabled:opacity-30 hover:bg-[color:var(--color-surface-muted)]"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite || idx === pipeline.length - 1}
                          onClick={() => moveStep(idx, 'down')}
                          title="Bajar prioridad"
                          className="rounded border border-[color:var(--color-border)] p-1 text-[11px] disabled:opacity-30 hover:bg-[color:var(--color-surface-muted)]"
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          disabled={!canWrite}
                          onClick={() => removeStep(idx)}
                          title="Eliminar paso"
                          className="ml-1 rounded border border-[color:var(--color-primary-deep)] p-1 text-[11px] text-[color:var(--color-olive)] hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_10%,transparent)]"
                        >
                          <Icon name="x" size={13} strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Audit Reason */}
          <div className="flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-4">
            <label
              htmlFor="reason"
              className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
            >
              Motivo del cambio (requerido para audit log)
            </label>
            <input
              id="reason"
              name="reason"
              type="text"
              required
              disabled={!canWrite}
              placeholder="Ej: Optimización de costes: Gemini 1.5 Flash (2k tkns) ➔ Gemini 1.5 Pro (4k tkns) ➔ Claude 3.5 Sonnet (8k tkns)"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canWrite || saving}
              className="rounded-md bg-[color:var(--color-primary)] px-4 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Configuración Waterfall'}
            </button>
          </div>
        </form>
      </SikuCard>
    </div>
  );
}
