'use client';

import {
  type SikuAdminAgentConfig,
  type SikuAgentModelSlot,
  fetchSikuAdminAgentConfig,
  updateSikuAdminAgentConfig,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { useState } from 'react';
import { SikuCard, SikuStateBlock, useSikuFetch } from './siku-shared';

export function SikuAgentTab() {
  const canWrite = useHasPermission('siku.write');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { state, reload } = useSikuFetch<SikuAdminAgentConfig>(async () => {
    return await fetchSikuAdminAgentConfig();
  }, []);

  if (state.status !== 'ready')
    return <SikuStateBlock state={state} onRetry={() => void reload()} />;

  const data = state.data;
  const config = data.config;

  const slotFromForm = (
    formData: FormData,
    modelField: string,
    providerField: string,
  ): SikuAgentModelSlot | null => {
    const model = (formData.get(modelField) as string) || '';
    if (!model) return null;
    const provider = formData.get(providerField) as SikuAgentModelSlot['provider'];
    return { model, provider };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canWrite) return;
    setActionError(null);
    setSaving(true);

    try {
      const formData = new FormData(e.currentTarget);
      const enabled = formData.get('enabled') === 'on';

      let newConfig: NonNullable<SikuAdminAgentConfig['config']> | null = null;

      if (enabled) {
        const primary = slotFromForm(formData, 'llm_primary_model', 'llm_primary_provider');
        if (!primary) {
          throw new Error('El modelo principal es obligatorio');
        }
        newConfig = {
          llm_primary: primary,
          llm_fallback_1: slotFromForm(formData, 'llm_fallback_1_model', 'llm_fallback_1_provider'),
          llm_fallback_2: slotFromForm(formData, 'llm_fallback_2_model', 'llm_fallback_2_provider'),
          llm_fallback_3: slotFromForm(formData, 'llm_fallback_3_model', 'llm_fallback_3_provider'),
          priority: formData.get('priority') as 'low' | 'normal' | 'high',
          max_tokens_per_agent: Number.parseInt(formData.get('max_tokens_per_agent') as string, 10),
        };
      }

      const reason = formData.get('reason') as string;

      await updateSikuAdminAgentConfig(newConfig!, reason);
      await emitAudit({
        action: 'admin.siku.agent_config',
        entity: { type: 'siku_settings', id: 'agent_config' },
        severity: 'WARN',
        reason: `Configuración de Agente SIKU actualizada · ${reason}`,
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
        <div role="alert" className="text-[12px] text-[color:var(--color-primary-deep)]">
          {actionError}
        </div>
      )}

      <SikuCard
        title="Configuración de Agente SIKU"
        subtitle="Forzar enrutado LLM · Sobrescribe selección por Tier"
        componentId="CMP-R025.C09-SIKU-AgentConfig"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enabled"
              name="enabled"
              defaultChecked={!!config}
              disabled={!canWrite}
              className="accent-[color:var(--color-primary)]"
            />
            <label htmlFor="enabled" className="text-[13px] font-semibold">
              Habilitar configuración personalizada
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <ModelSlotField
              label="LLM Principal"
              modelName="llm_primary_model"
              providerName="llm_primary_provider"
              modelId="llm_primary"
              defaultModel={config?.llm_primary?.model ?? ''}
              defaultProvider={config?.llm_primary?.provider ?? 'nvidia'}
              placeholder="ej: meta/llama-3.1-70b-instruct"
              disabled={!canWrite}
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="priority"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Prioridad
              </label>
              <select
                id="priority"
                name="priority"
                defaultValue={config?.priority ?? 'normal'}
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] focus:border-[color:var(--color-primary)] focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>

            <ModelSlotField
              label="Fallback 1"
              modelName="llm_fallback_1_model"
              providerName="llm_fallback_1_provider"
              modelId="llm_fallback_1"
              defaultModel={config?.llm_fallback_1?.model ?? ''}
              defaultProvider={config?.llm_fallback_1?.provider ?? 'nvidia'}
              placeholder="ej: meta/llama-3.3-70b-instruct"
              disabled={!canWrite}
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="max_tokens_per_agent"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Tokens máximos
              </label>
              <input
                id="max_tokens_per_agent"
                name="max_tokens_per_agent"
                type="number"
                min="1"
                defaultValue={config?.max_tokens_per_agent ?? 4096}
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>

            <ModelSlotField
              label="Fallback 2"
              modelName="llm_fallback_2_model"
              providerName="llm_fallback_2_provider"
              modelId="llm_fallback_2"
              defaultModel={config?.llm_fallback_2?.model ?? ''}
              defaultProvider={config?.llm_fallback_2?.provider ?? 'nvidia'}
              disabled={!canWrite}
            />

            <ModelSlotField
              label="Fallback 3"
              modelName="llm_fallback_3_model"
              providerName="llm_fallback_3_provider"
              modelId="llm_fallback_3"
              defaultModel={config?.llm_fallback_3?.model ?? ''}
              defaultProvider={config?.llm_fallback_3?.provider ?? 'nvidia'}
              disabled={!canWrite}
            />
          </div>

          <div className="mt-4 flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-4">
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
              placeholder="Ej: Cambio a Gemini por fallo de claude"
              className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canWrite || saving}
              className="rounded-md bg-[color:var(--color-primary)] px-4 py-2 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
          </div>
        </form>
      </SikuCard>
    </div>
  );
}

/**
 * Modelo + proveedor de un slot del agente, como un único control — nunca un input de
 * modelo suelto. Antes solo existía el texto libre del modelo y el proveedor real
 * quedaba fijo a Gemini en el servicio pasara lo que pasara aquí; con este selector el
 * valor que el operador elige es el que de verdad se usa.
 */
function ModelSlotField({
  label,
  modelId,
  modelName,
  providerName,
  defaultModel,
  defaultProvider,
  placeholder,
  disabled,
}: {
  label: string;
  modelId: string;
  modelName: string;
  providerName: string;
  defaultModel: string;
  defaultProvider: 'nvidia' | 'gemini' | 'openai-compatible';
  placeholder?: string;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={modelId}
        className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
      >
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={modelId}
          name={modelName}
          type="text"
          defaultValue={defaultModel}
          placeholder={placeholder}
          disabled={disabled}
          className="min-w-0 flex-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
        />
        <select
          name={providerName}
          defaultValue={defaultProvider}
          disabled={disabled}
          aria-label={`Proveedor de ${label}`}
          className="w-[132px] flex-none rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[12px] focus:border-[color:var(--color-primary)] focus:outline-none"
        >
          <option value="nvidia">NVIDIA</option>
          <option value="gemini">Gemini</option>
          <option value="openai-compatible">OpenAI-compatible</option>
        </select>
      </div>
    </div>
  );
}
