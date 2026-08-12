'use client';

import {
  type SikuAdminAgentConfig,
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
        newConfig = {
          llm_primary: formData.get('llm_primary') as string,
          llm_fallback_1: (formData.get('llm_fallback_1') as string) || null,
          llm_fallback_2: (formData.get('llm_fallback_2') as string) || null,
          llm_fallback_3: (formData.get('llm_fallback_3') as string) || null,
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
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="llm_primary"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                LLM Principal
              </label>
              <input
                id="llm_primary"
                name="llm_primary"
                type="text"
                defaultValue={config?.llm_primary ?? ''}
                placeholder="ej: gemini-3.5-pro"
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>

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

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="llm_fallback_1"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Fallback 1
              </label>
              <input
                id="llm_fallback_1"
                name="llm_fallback_1"
                type="text"
                defaultValue={config?.llm_fallback_1 ?? ''}
                placeholder="ej: gemini-3.5-flash"
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>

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

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="llm_fallback_2"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Fallback 2
              </label>
              <input
                id="llm_fallback_2"
                name="llm_fallback_2"
                type="text"
                defaultValue={config?.llm_fallback_2 ?? ''}
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="llm_fallback_3"
                className="text-[12px] font-medium text-[color:var(--color-text-muted)]"
              >
                Fallback 3
              </label>
              <input
                id="llm_fallback_3"
                name="llm_fallback_3"
                type="text"
                defaultValue={config?.llm_fallback_3 ?? ''}
                disabled={!canWrite}
                className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:outline-none"
              />
            </div>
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
