'use client';

import {
  type SikuAdminProfile,
  deleteSikuAdminProfile,
  fetchSikuAdminProfiles,
  updateSikuAdminProfile,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { Button } from '@shared/ui';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const AVAILABLE_SKILLS = [
  'session.generate',
  'session.refine',
  'session.validate',
  'session.select_node',
  'session.apply_blocks',
  'planning.get_state',
  'planning.update_session',
  'planning.add_session',
  'planning.remove_session',
  'athlete.get_profile',
  'athlete.get_zones',
  'calendar.get_upcoming',
  'athlete.get_load',
  'monitoring.get_load_metrics',
  'platform.info',
  'nav.navigate',
  'nav.open_modal',
];

const MODEL_PRESETS = [
  { label: 'Gemini 1.5 Flash (Google - Rápido & Económico)', value: 'gemini-1.5-flash' },
  { label: 'Gemini 1.5 Pro (Google - Razonamiento Avanzado)', value: 'gemini-1.5-pro' },
  { label: 'Gemini 3.5 Pro (Google - Alta Capacidad)', value: 'gemini-3.5-pro' },
  { label: 'GPT-4o Mini (OpenAI - Ligero)', value: 'gpt-4o-mini' },
  { label: 'GPT-4o (OpenAI - Multimodal Avanzado)', value: 'gpt-4o' },
  { label: 'Claude 3.5 Sonnet (Anthropic - Alta Precisión)', value: 'claude-3-5-sonnet' },
  { label: 'Claude 3.5 Haiku (Anthropic - Latencia Baja)', value: 'claude-3-5-haiku' },
];

export function SikuProfilesTab() {
  const { allowed } = useRequirePermission('siku.write');
  const [profiles, setProfiles] = useState<SikuAdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState<SikuAdminProfile | null>(null);

  async function fetchProfiles() {
    try {
      setLoading(true);
      const data = await fetchSikuAdminProfiles();
      setProfiles(data);
    } catch (err) {
      toast.error('No se pudieron cargar los perfiles de chat');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (allowed) fetchProfiles();
  }, [allowed]);

  if (!allowed) {
    return (
      <div className="p-4 text-[color:var(--color-text-muted)] text-[13px]">
        No tienes permisos para configurar perfiles de chat.
      </div>
    );
  }

  async function saveProfile(profile: SikuAdminProfile) {
    try {
      await updateSikuAdminProfile(profile);
      toast.success('Perfil guardado con éxito');
      setEditingProfile(null);
      fetchProfiles();
    } catch (err) {
      toast.error('Error al guardar el perfil');
    }
  }

  async function deleteProfile(id: string) {
    if (!confirm('¿Seguro que quieres eliminar este perfil?')) return;
    try {
      await deleteSikuAdminProfile(id);
      toast.success('Perfil eliminado');
      fetchProfiles();
    } catch (err) {
      toast.error('Error al eliminar el perfil');
    }
  }

  if (editingProfile) {
    const isPreset =
      !editingProfile.llm_config?.model ||
      MODEL_PRESETS.some((p) => p.value === editingProfile.llm_config?.model);

    return (
      <div className="flex flex-col gap-4 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
        <h3 className="font-semibold">
          {editingProfile.id ? 'Editar Perfil / Acción' : 'Nuevo Perfil'}
        </h3>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-medium text-[color:var(--color-text-muted)]">
            ID del Chat o Acción (ej. general_chat)
          </label>
          <input
            type="text"
            disabled={!!editingProfile.id && profiles.some((p) => p.id === editingProfile.id)}
            value={editingProfile.id}
            onChange={(e) => setEditingProfile({ ...editingProfile, id: e.target.value })}
            className="rounded border bg-transparent px-2 py-1 text-sm outline-none focus:border-[color:var(--color-primary)]"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-medium text-[color:var(--color-text-muted)]">
            Nombre descriptivo
          </label>
          <input
            type="text"
            value={editingProfile.name}
            onChange={(e) => setEditingProfile({ ...editingProfile, name: e.target.value })}
            className="rounded border bg-transparent px-2 py-1 text-sm outline-none focus:border-[color:var(--color-primary)]"
          />
        </div>

        {/* LLM Config */}
        <div className="flex flex-col gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
          <h4 className="text-[12px] font-semibold text-[color:var(--color-text-strong)]">
            Configuración de LLM para esta Acción
          </h4>
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-medium text-[color:var(--color-text-muted)]">
              Modelo
            </label>
            <div className="flex gap-2">
              <select
                value={isPreset ? editingProfile.llm_config?.model || 'gemini-1.5-flash' : 'custom'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== 'custom') {
                    setEditingProfile({
                      ...editingProfile,
                      llm_config: {
                        model: val,
                        max_tokens: editingProfile.llm_config?.max_tokens ?? 4096,
                        temperature: editingProfile.llm_config?.temperature ?? 0.7,
                      },
                    });
                  }
                }}
                className="w-full rounded border bg-[color:var(--color-surface)] px-2 py-1.5 text-sm outline-none focus:border-[color:var(--color-primary)]"
              >
                {MODEL_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Otro modelo personalizado…</option>
              </select>
              {!isPreset && (
                <input
                  type="text"
                  value={editingProfile.llm_config?.model || ''}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      llm_config: {
                        model: e.target.value,
                        max_tokens: editingProfile.llm_config?.max_tokens ?? 4096,
                        temperature: editingProfile.llm_config?.temperature ?? 0.7,
                      },
                    })
                  }
                  placeholder="ej: my-custom-llm"
                  className="w-48 rounded border bg-[color:var(--color-surface)] px-2 py-1.5 text-sm outline-none focus:border-[color:var(--color-primary)]"
                />
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium text-[color:var(--color-text-muted)]">
                Max Tokens
              </label>
              <input
                type="number"
                min="1"
                step="100"
                value={editingProfile.llm_config?.max_tokens || 4096}
                onChange={(e) =>
                  setEditingProfile({
                    ...editingProfile,
                    llm_config: {
                      ...editingProfile.llm_config,
                      model: editingProfile.llm_config?.model || 'gemini-1.5-flash',
                      max_tokens: Number.parseInt(e.target.value, 10) || 4096,
                    },
                  })
                }
                className="w-32 rounded border bg-[color:var(--color-surface)] px-2 py-1.5 text-sm outline-none focus:border-[color:var(--color-primary)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium text-[color:var(--color-text-muted)]">
                Temperatura
              </label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={editingProfile.llm_config?.temperature ?? 0.7}
                onChange={(e) =>
                  setEditingProfile({
                    ...editingProfile,
                    llm_config: {
                      ...editingProfile.llm_config,
                      model: editingProfile.llm_config?.model || 'gemini-1.5-flash',
                      max_tokens: editingProfile.llm_config?.max_tokens ?? 4096,
                      temperature: Number.parseFloat(e.target.value),
                    },
                  })
                }
                className="w-32 rounded border bg-[color:var(--color-surface)] px-2 py-1.5 text-sm outline-none focus:border-[color:var(--color-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-medium text-[color:var(--color-text-muted)]">
            Prompt del Sistema Adicional
          </label>
          <textarea
            rows={5}
            value={editingProfile.system_prompt}
            onChange={(e) =>
              setEditingProfile({
                ...editingProfile,
                system_prompt: e.target.value,
              })
            }
            className="rounded border bg-transparent px-2 py-1 font-mono text-sm outline-none focus:border-[color:var(--color-primary)]"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-medium text-[color:var(--color-text-muted)]">
            Skills Habilitadas
          </label>
          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_SKILLS.map((skill) => (
              <label key={skill} className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={editingProfile.enabled_skills.includes(skill)}
                  onChange={(e) => {
                    const set = new Set(editingProfile.enabled_skills);
                    if (e.target.checked) set.add(skill);
                    else set.delete(skill);
                    setEditingProfile({
                      ...editingProfile,
                      enabled_skills: Array.from(set),
                    });
                  }}
                  className="accent-[color:var(--color-primary)]"
                />
                <code className="rounded bg-[color:var(--color-surface-hover)] px-1">{skill}</code>
              </label>
            ))}
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button eventId="siku.admin.save_config" onClick={() => saveProfile(editingProfile)}>
            Guardar
          </Button>
          <Button
            eventId="siku.admin.profile.cancel"
            variant="secondary"
            onClick={() => setEditingProfile(null)}
          >
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-semibold">Perfiles y Acciones Siku</h2>
        <Button
          eventId="siku.admin.profile.create"
          onClick={() =>
            setEditingProfile({
              id: '',
              name: '',
              system_prompt: '',
              enabled_skills: [],
              llm_config: { model: 'gemini-1.5-flash', max_tokens: 4096, temperature: 0.7 },
            })
          }
        >
          Crear Acción / Perfil
        </Button>
      </div>
      {loading ? (
        <div className="text-[13px] text-[color:var(--color-text-muted)]">Cargando...</div>
      ) : profiles.length === 0 ? (
        <div className="text-[13px] text-[color:var(--color-text-muted)]">
          No hay perfiles configurados.
        </div>
      ) : (
        <div className="grid gap-3">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-[14px] font-medium">
                  {p.name}{' '}
                  <code className="rounded bg-[color:var(--color-surface-hover)] px-1 py-0.5 text-[11px] text-[color:var(--color-text-muted)]">
                    {p.id}
                  </code>
                </div>
                <div className="line-clamp-1 text-[12px] text-[color:var(--color-text-muted)]">
                  {p.system_prompt || <span className="italic">Sin prompt adicional</span>}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[color:var(--color-text-muted)]">
                  <span className="font-semibold text-[color:var(--color-text-strong)]">
                    {p.llm_config?.model || 'Heredado'}
                  </span>
                  <span>·</span>
                  <span>{p.enabled_skills.length} skills habilitadas</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  eventId="siku.admin.profile.edit"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditingProfile(p)}
                >
                  Editar
                </Button>
                <Button
                  eventId="siku.admin.profile.delete"
                  variant="secondary"
                  size="sm"
                  onClick={() => deleteProfile(p.id)}
                >
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
