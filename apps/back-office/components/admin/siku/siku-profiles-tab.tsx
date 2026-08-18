'use client';

import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { Button } from '@shared/ui';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface ChatProfile {
  id: string;
  name: string;
  system_prompt: string;
  enabled_skills: string[];
}

// Todos los tools registrados en Siku para poder elegirlos.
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

export function SikuProfilesTab() {
  // Require siku.write permission
  const { allowed } = useRequirePermission('siku.write');
  const [profiles, setProfiles] = useState<ChatProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState<ChatProfile | null>(null);

  async function fetchProfiles() {
    try {
      setLoading(true);
      const res = await fetch('/bff-siku/api/siku/admin/profiles');
      if (!res.ok) throw new Error('Error fetching profiles');
      const data = await res.json();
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

  async function saveProfile(profile: ChatProfile) {
    try {
      const res = await fetch('/bff-siku/api/siku/admin/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      if (!res.ok) throw new Error('Error saving profile');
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
      const res = await fetch(`/bff-siku/api/siku/admin/profiles/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Error deleting profile');
      toast.success('Perfil eliminado');
      fetchProfiles();
    } catch (err) {
      toast.error('Error al eliminar el perfil');
    }
  }

  if (editingProfile) {
    return (
      <div className="flex flex-col gap-4 bg-[color:var(--color-surface)] p-4 rounded-md border border-[color:var(--color-border-soft)]">
        <h3 className="font-semibold">{editingProfile.id ? 'Editar Perfil' : 'Nuevo Perfil'}</h3>
        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-medium text-[color:var(--color-text-muted)]">
            ID del Chat (ej. general_chat)
          </label>
          <input
            type="text"
            disabled={!!editingProfile.id && profiles.some((p) => p.id === editingProfile.id)} // disable if editing existing
            value={editingProfile.id}
            onChange={(e) => setEditingProfile({ ...editingProfile, id: e.target.value })}
            className="border rounded px-2 py-1 text-sm bg-transparent"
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
            className="border rounded px-2 py-1 text-sm bg-transparent"
          />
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
            className="border rounded px-2 py-1 text-sm bg-transparent font-mono"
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
                />
                <code className="bg-[color:var(--color-surface-hover)] px-1 rounded">{skill}</code>
              </label>
            ))}
          </div>
        </div>
        <div className="flex gap-2 mt-4">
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
      <div className="flex justify-between items-center">
        <h2 className="text-[14px] font-semibold">Perfiles de Chat Configurables</h2>
        <Button
          eventId="siku.admin.profile.create"
          onClick={() =>
            setEditingProfile({
              id: '',
              name: '',
              system_prompt: '',
              enabled_skills: [],
            })
          }
        >
          Crear Perfil
        </Button>
      </div>
      {loading ? (
        <div className="text-[13px] text-[color:var(--color-text-muted)]">Cargando...</div>
      ) : profiles.length === 0 ? (
        <div className="text-[13px] text-[color:var(--color-text-muted)]">No hay perfiles.</div>
      ) : (
        <div className="grid gap-3">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between p-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]"
            >
              <div className="flex flex-col gap-1">
                <div className="font-medium text-[14px] flex items-center gap-2">
                  {p.name}{' '}
                  <code className="text-[11px] bg-[color:var(--color-surface-hover)] px-1 py-0.5 rounded text-[color:var(--color-text-muted)]">
                    {p.id}
                  </code>
                </div>
                <div className="text-[12px] text-[color:var(--color-text-muted)] line-clamp-1">
                  {p.system_prompt}
                </div>
                <div className="text-[11px] text-[color:var(--color-text-muted)]">
                  {p.enabled_skills.length} skills habilitadas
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
