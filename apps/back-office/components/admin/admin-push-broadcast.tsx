'use client';

import {
  type AdminUserListItem,
  adminUserBroadcastPush,
  fetchAdminPushBroadcastHistory,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import type { IconName } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';

type BroadcastHistoryRecord = {
  id: string;
  title: string;
  message: string;
  method: 'toast' | 'inbox' | 'pwa';
  scope: 'all' | 'selected';
  sentAt: string;
  stats: {
    sent: number;
    delivered: number;
    read: number;
    clicked: number;
  };
  status: 'completed' | 'sending' | 'failed';
};

export function AdminPushBroadcast() {
  const [deliveryMethod, setDeliveryMethod] = useState<'toast' | 'inbox' | 'pwa'>('pwa');
  const [scope, setScope] = useState<'all' | 'selected'>('all');
  const [userIds, setUserIds] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<AdminUserListItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<AdminUserListItem[]>([]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetchAdminUserList({
          q: searchQuery,
          limit: 10,
          sort: 'created_desc',
        });
        setSearchResults(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  function addUser(user: AdminUserListItem) {
    if (!selectedUsers.find((u) => u.id === user.id)) {
      const next = [...selectedUsers, user];
      setSelectedUsers(next);
      setUserIds(next.map((u) => u.id).join(', '));
    }
    setSearchQuery('');
  }

  function removeUser(id: string) {
    const next = selectedUsers.filter((u) => u.id !== id);
    setSelectedUsers(next);
    setUserIds(next.map((u) => u.id).join(', '));
  }

  const [history, setHistory] = useState<BroadcastHistoryRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await fetchAdminPushBroadcastHistory(0, 50);
        setHistory(
          res.items.map((item) => ({
            id: item.id,
            title: item.title,
            message: item.body,
            method:
              item.channel === 'push' || item.channel === 'pwa'
                ? 'pwa'
                : (item.channel as 'toast' | 'inbox') || 'pwa',
            scope: (item.scope as 'all' | 'selected') || 'all',
            sentAt: item.createdAt,
            stats: {
              sent: item.estimatedRecipients,
              delivered: item.deliveredCount,
              read: item.readCount,
              clicked: item.clickCount,
            },
            status: 'completed',
          })),
        );
      } catch (e) {
        console.error('Error loading broadcast history', e);
      } finally {
        setLoadingHistory(false);
      }
    }
    loadHistory();
  }, []);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [image, setImage] = useState('');
  const [tag, setTag] = useState('');
  const [vibrationPreset, setVibrationPreset] = useState<
    'standard' | 'urgent' | 'gentle' | 'celebration' | 'none'
  >('standard');
  const [isSilent, setIsSilent] = useState(false);
  const [requireInteraction, setRequireInteraction] = useState(false);
  const [renotify, setRenotify] = useState(false);
  const [badgeCount, setBadgeCount] = useState<string>('');
  const [action1Title, setAction1Title] = useState('');
  const [action1Url, setAction1Url] = useState('');
  const [action2Title, setAction2Title] = useState('');
  const [action2Url, setAction2Url] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const QUICK_EMOJIS = ['🚨', '🏆', '🚴‍♂️', '🏃‍♀️', '🏊‍♂️', '⚡', '💬', '🔔', '📅', '🎯', '🔥'];

  function applyPreset(type: 'urgent' | 'workout' | 'achievement' | 'coach' | 'siku' | 'silent') {
    setError(null);
    setSuccess(null);
    switch (type) {
      case 'urgent':
        setTitle('🚨 Aviso Urgente de Entrenamiento');
        setMessage('Se ha modificado la planificación de hoy. Por favor revisa los cambios.');
        setUrl('/training/calendar');
        setVibrationPreset('urgent');
        setRequireInteraction(true);
        setRenotify(true);
        setTag('urgent-alert');
        setIsSilent(false);
        break;
      case 'workout':
        setTitle('🚴‍♂️ Nueva Sesión Asignada');
        setMessage('Tu entrenador ha planificado una nueva sesión en tu calendario.');
        setUrl('/training/calendar');
        setVibrationPreset('standard');
        setTag('workout-schedule');
        setIsSilent(false);
        break;
      case 'achievement':
        setTitle('🏆 ¡Nuevo Récord Personal!');
        setMessage('¡Enhorabuena! Has superado tu mejor marca en el último test.');
        setUrl('/performance');
        setVibrationPreset('celebration');
        setTag('achievement');
        setIsSilent(false);
        break;
      case 'coach':
        setTitle('💬 Mensaje de tu Entrenador');
        setMessage('Tienes un nuevo comentario pendiente de lectura.');
        setUrl('/messages');
        setVibrationPreset('gentle');
        setTag('coach-message');
        setIsSilent(false);
        break;
      case 'siku':
        setTitle('⚡ Siku: Zonas de Entrenamiento Actualizadas');
        setMessage(
          'Hemos recalculado tus zonas de potencia y ritmo basadas en tu última actividad.',
        );
        setUrl('/settings/profile');
        setVibrationPreset('standard');
        setTag('siku-insight');
        setIsSilent(false);
        break;
      case 'silent':
        setTitle('🔄 Sincronización Completada');
        setMessage('Tus actividades recientes se han actualizado correctamente.');
        setUrl('/');
        setVibrationPreset('none');
        setIsSilent(true);
        setTag('sync-silent');
        break;
    }
  }

  function addEmoji(emoji: string) {
    setTitle((prev) => `${emoji} ${prev.replace(/^[^\w\s]+/, '').trim()}`);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    if (!trimmedTitle || !trimmedMessage) return;

    setSending(true);
    setError(null);
    setSuccess(null);

    try {
      // F10: Solo enviar user_ids cuando scope=selected y hay IDs válidos
      const resolvedUserIds =
        scope === 'selected' && userIds.trim()
          ? userIds
              .split(',')
              .map((id) => id.trim())
              .filter((id) => id.length > 0)
          : undefined;

      const res = await adminUserBroadcastPush({
        title: trimmedTitle,
        body: trimmedMessage,
        url: url.trim() || undefined,
        scope: scope,
        method: deliveryMethod,
        user_ids: resolvedUserIds,
        image: image.trim() || undefined,
        vibrate:
          vibrationPreset === 'standard'
            ? [100, 50, 100]
            : vibrationPreset === 'urgent'
              ? [300, 100, 600]
              : vibrationPreset === 'gentle'
                ? [80, 40, 80]
                : vibrationPreset === 'celebration'
                  ? [100, 50, 200]
                  : undefined,
        tag: tag.trim() || undefined,
        renotify: renotify,
        silent: isSilent,
        requireInteraction: requireInteraction,
        badgeCount: badgeCount ? Number.parseInt(badgeCount, 10) : undefined,
        actions:
          action1Title || action2Title
            ? [
                ...(action1Title ? [{ action: 'action1', title: action1Title }] : []),
                ...(action2Title ? [{ action: 'action2', title: action2Title }] : []),
              ]
            : undefined,
        actionUrls:
          action1Url || action2Url
            ? {
                ...(action1Url ? { action1: action1Url } : {}),
                ...(action2Url ? { action2: action2Url } : {}),
              }
            : undefined,
      });

      const newRecord: BroadcastHistoryRecord = {
        id: `pending-${Date.now()}`,
        title: trimmedTitle,
        message: trimmedMessage,
        method: deliveryMethod,
        scope,
        sentAt: new Date().toISOString(),
        stats: {
          sent: res.requestedCount,
          delivered: res.deliveredCount,
          read: 0,
          clicked: 0,
        },
        status: 'completed',
      };
      setHistory((prev) => [newRecord, ...prev]);

      setSuccess('Notificación enviada con éxito a la audiencia seleccionada.');
      setError(null);

      // F6: Resetear formulario tras envío exitoso
      setTitle('');
      setMessage('');
      setUrl('');
      setImage('');
      setTag('');
      setVibrationPreset('standard');
      setIsSilent(false);
      setRequireInteraction(false);
      setRenotify(false);
      setBadgeCount('');
      setAction1Title('');
      setAction1Url('');
      setAction2Title('');
      setAction2Url('');
      setShowAdvanced(false);
      if (scope === 'selected') {
        setSelectedUsers([]);
        setUserIds('');
        setSearchQuery('');
      }
    } catch (err) {
      logError('admin-push-broadcast', err);
      setError(err instanceof Error ? err.message : 'No se pudo enviar la notificación.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-[20px] font-bold tracking-tight text-[color:var(--color-text-strong)]">
          Push Broadcast
        </h1>
        <p className="text-[13px] text-[color:var(--color-text-muted)]">
          Envía notificaciones a los usuarios de la plataforma usando distintos canales de entrega.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 2xl:col-span-5 flex flex-col gap-6">
          <form onSubmit={handleSend} className="flex flex-col gap-6">
            {/* Paso 1: Configuración de Destino */}
            <section className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-sm">
              <div className="flex flex-col gap-1">
                <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  1. Destino y Audiencia
                </h2>
                <p className="text-[12px] text-[color:var(--color-text-muted)]">
                  Configura por dónde y a quién se enviará la notificación.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)] mb-1">
                    Método de entrega
                  </legend>
                  <div className="flex flex-col gap-2">
                    <DeliveryOption
                      checked={deliveryMethod === 'pwa'}
                      label="PWA (Mobile Push)"
                      description="Directo al dispositivo móvil vía Push API."
                      icon="device"
                      onChange={() => setDeliveryMethod('pwa')}
                    />
                    <DeliveryOption
                      checked={deliveryMethod === 'inbox'}
                      label="Inbox"
                      description="Queda guardada en la campanita superior."
                      icon="bell"
                      onChange={() => setDeliveryMethod('inbox')}
                    />
                    <DeliveryOption
                      checked={deliveryMethod === 'toast'}
                      label="Toast"
                      description="Mensaje flotante rápido en la UI."
                      icon="message"
                      onChange={() => setDeliveryMethod('toast')}
                    />
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-2">
                  <legend className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)] mb-1">
                    Alcance (Scope)
                  </legend>
                  <div className="flex flex-col gap-2">
                    <DeliveryOption
                      checked={scope === 'all'}
                      label="Todos los usuarios"
                      description="Enviar masivamente a toda la plataforma."
                      icon="users"
                      onChange={() => setScope('all')}
                    />
                    <DeliveryOption
                      checked={scope === 'selected'}
                      label="Usuarios Específicos"
                      description="Seleccionar manual por IDs o correos."
                      icon="profile"
                      onChange={() => setScope('selected')}
                    />

                    {scope === 'selected' && (
                      <div className="mt-2 flex flex-col gap-1.5">
                        <label className="text-[10.5px] font-semibold text-[color:var(--color-text-strong)]">
                          Usuarios Seleccionados
                        </label>

                        <div className="flex flex-col gap-2 relative">
                          {selectedUsers.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {selectedUsers.map((u) => (
                                <div
                                  key={u.id}
                                  className="flex items-center gap-1 rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-[11px] text-[color:var(--color-olive)]"
                                >
                                  <span>{u.name || u.email}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeUser(u.id)}
                                    className="hover:text-red-500"
                                  >
                                    <Icon name="close" size={10} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="relative">
                            <input
                              type="text"
                              placeholder="Buscar por nombre o email..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                            />
                            {searching && (
                              <div className="absolute right-2 top-2 text-[10px] text-[color:var(--color-text-faint)]">
                                Buscando...
                              </div>
                            )}
                            {searchResults.length > 0 && (
                              <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-lg p-1">
                                {searchResults.map((u) => (
                                  <li key={u.id}>
                                    <button
                                      type="button"
                                      onClick={() => addUser(u)}
                                      className="flex w-full flex-col items-start gap-0.5 rounded px-2 py-1.5 hover:bg-[color:var(--color-surface-muted)] text-left"
                                    >
                                      <span className="text-[12px] font-medium text-[color:var(--color-text)]">
                                        {u.name}
                                      </span>
                                      <span className="text-[10px] text-[color:var(--color-text-faint)]">
                                        {u.email}
                                      </span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </fieldset>
              </div>
            </section>

            {/* Paso 2: Compositor */}
            <section className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    2. Compositor de Notificación
                  </h2>
                  <span className="text-[12px] text-[color:var(--color-text-muted)]">
                    Diseña el contenido visual y las acciones.
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-[color:var(--color-text-muted)]">
                  Plantillas Rápidas:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('urgent')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-red-500 hover:bg-red-50"
                  >
                    🚨 Alerta Urgente
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('workout')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-blue-500 hover:bg-blue-50"
                  >
                    🚴‍♂️ Nueva Sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('achievement')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-amber-500 hover:bg-amber-50"
                  >
                    🏆 Logro / Récord
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('coach')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-emerald-500 hover:bg-emerald-50"
                  >
                    💬 Entrenador
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('siku')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-purple-500 hover:bg-purple-50"
                  >
                    ⚡ Siku Insight
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('silent')}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] transition-colors hover:border-slate-500 hover:bg-slate-50"
                  >
                    🔄 Silenciosa
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    Previsualización en Dispositivo
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isSilent ? (
                      <span className="rounded bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        🔕 Silenciosa
                      </span>
                    ) : (
                      <span className="rounded bg-[color:var(--color-accent)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--color-olive)]">
                        Vibración: {vibrationPreset}
                      </span>
                    )}
                    {requireInteraction && (
                      <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600">
                        📌 Fijada
                      </span>
                    )}
                    {tag && (
                      <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-mono text-purple-600">
                        #{tag}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/50 p-3 flex flex-col gap-2.5 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-black to-zinc-800 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border border-white/10">
                      TV
                      {badgeCount && Number.parseInt(badgeCount, 10) > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shadow">
                          {badgeCount}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'text-[13px] font-semibold truncate',
                            title
                              ? 'text-[color:var(--color-text-strong)]'
                              : 'text-[color:var(--color-text-faint)] italic',
                          )}
                        >
                          {title || 'Título de la notificación...'}
                        </span>
                        <span className="text-[10.5px] text-[color:var(--color-text-muted)] font-mono shrink-0">
                          Ahora
                        </span>
                      </div>
                      <p
                        className={cn(
                          'text-[12px] leading-snug line-clamp-2',
                          message
                            ? 'text-[color:var(--color-text)]'
                            : 'text-[color:var(--color-text-faint)] italic',
                        )}
                      >
                        {message ||
                          'El texto del mensaje aparecerá aquí en la pantalla de bloqueo del móvil...'}
                      </p>
                      {url && (
                        <span className="text-[10px] font-mono text-[color:var(--color-olive)] truncate mt-0.5">
                          Destino: {url}
                        </span>
                      )}
                    </div>
                  </div>

                  {image && (
                    <div className="rounded-lg overflow-hidden border border-[color:var(--color-border-soft)] max-h-36 bg-black/5 flex items-center justify-center">
                      <img
                        src={image}
                        alt="Banner Preview"
                        className="w-full h-full object-cover max-h-36"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {(action1Title || action2Title) && (
                    <div className="flex items-center gap-2 pt-2 border-t border-[color:var(--color-border-soft)]">
                      {action1Title && (
                        <div className="flex-1 text-center px-3 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[11.5px] font-medium text-[color:var(--color-text-strong)] shadow-xs">
                          {action1Title}
                        </div>
                      )}
                      {action2Title && (
                        <div className="flex-1 text-center px-3 py-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[11.5px] font-medium text-[color:var(--color-text-strong)] shadow-xs">
                          {action2Title}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 mt-2">
                {error && (
                  <div className="rounded-md border border-red-500/30 bg-red-500/10 p-2.5 text-[12px] text-red-600">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[12px] text-emerald-600">
                    {success}
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-[color:var(--color-text-muted)] mr-1">
                    Añadir emoji:
                  </span>
                  {QUICK_EMOJIS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => addEmoji(e)}
                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-[color:var(--color-surface)] text-[13px] transition-transform active:scale-125"
                      title={`Insertar ${e}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                    Título *
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 🚨 ¡Sesión modificada!"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                    Mensaje *
                  </label>
                  <textarea
                    placeholder="Escribe el texto detallado..."
                    required
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full resize-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                      URL al Pulsar
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. /training"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                      Patrón de Vibración
                    </label>
                    <select
                      value={vibrationPreset}
                      disabled={isSilent}
                      onChange={(e) =>
                        setVibrationPreset(
                          e.target.value as
                            | 'standard'
                            | 'urgent'
                            | 'gentle'
                            | 'celebration'
                            | 'none',
                        )
                      }
                      className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none disabled:opacity-50"
                    >
                      <option value="standard">🔔 Estándar (100-50-100)</option>
                      <option value="urgent">🚨 Urgente (300-100-600)</option>
                      <option value="gentle">💬 Suave (80-40-80)</option>
                      <option value="celebration">🏆 Festivo (100-50-200)</option>
                      <option value="none">🔕 Sin Vibración</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-[color:var(--color-olive)] hover:underline self-start mt-2"
                >
                  <Icon name="chevron" size={12} className={cn(showAdvanced && 'rotate-90')} />
                  Opciones Avanzadas
                </button>

                {showAdvanced && (
                  <div className="flex flex-col gap-4 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/60 p-4 mt-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                        Imagen Banner (URL)
                      </label>
                      <input
                        type="url"
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)] focus:border-[color:var(--color-primary)] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                          Etiqueta (Tag)
                        </label>
                        <input
                          type="text"
                          value={tag}
                          onChange={(e) => setTag(e.target.value)}
                          className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)]"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                          Badge count
                        </label>
                        <input
                          type="number"
                          value={badgeCount}
                          onChange={(e) => setBadgeCount(e.target.value)}
                          className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] text-[color:var(--color-text)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-2 border-t border-[color:var(--color-border-soft)]">
                      <span className="text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                        Botones de Acción
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <input
                            type="text"
                            placeholder="Botón 1: Texto"
                            value={action1Title}
                            onChange={(e) => setAction1Title(e.target.value)}
                            className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px]"
                          />
                          <input
                            type="text"
                            placeholder="Botón 1: URL"
                            value={action1Url}
                            onChange={(e) => setAction1Url(e.target.value)}
                            className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px]"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <input
                            type="text"
                            placeholder="Botón 2: Texto"
                            value={action2Title}
                            onChange={(e) => setAction2Title(e.target.value)}
                            className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px]"
                          />
                          <input
                            type="text"
                            placeholder="Botón 2: URL"
                            value={action2Url}
                            onChange={(e) => setAction2Url(e.target.value)}
                            className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[color:var(--color-border-soft)] text-[12px]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSilent}
                          onChange={(e) => setIsSilent(e.target.checked)}
                          className="rounded"
                        />
                        <span>🔕 Notificación Silenciosa</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requireInteraction}
                          onChange={(e) => setRequireInteraction(e.target.checked)}
                          className="rounded"
                        />
                        <span>📌 Fijada en Pantalla</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={renotify}
                          onChange={(e) => setRenotify(e.target.checked)}
                          className="rounded"
                        />
                        <span>🔁 Re-notificar al reemplazar</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <div className="flex justify-end pt-4 pb-12">
              <button
                type="submit"
                disabled={sending || !title.trim() || !message.trim()}
                className="flex items-center justify-center gap-2 rounded-lg bg-[color:var(--color-primary)] px-8 py-3 text-[14px] font-bold text-[color:var(--color-on-primary)] shadow-md transition-all hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50"
              >
                {sending ? 'Enviando...' : 'Enviar Notificación 🚀'}
              </button>
            </div>
          </form>
        </div>
        <div className="xl:col-span-6 2xl:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="font-[family-name:var(--font-display)] text-[16px] font-semibold text-[color:var(--color-text-strong)]">
                Historial y Rendimiento
              </h2>
              <p className="text-[12px] text-[color:var(--color-text-muted)]">
                Consulta el alcance de las notificaciones enviadas.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[color:var(--color-surface-muted)] text-[10.5px] font-semibold uppercase tracking-wider text-[color:var(--color-text-faint)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Mensaje</th>
                  <th className="px-4 py-3 text-right">Alcance</th>
                  <th className="px-4 py-3 text-right">Entregados</th>
                  <th className="px-4 py-3 text-right">Leídos / Click</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--color-border-soft)]">
                {loadingHistory ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[color:var(--color-text-faint)]"
                    >
                      Cargando historial...
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[color:var(--color-text-faint)]"
                    >
                      No hay envíos recientes.
                    </td>
                  </tr>
                ) : (
                  history.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-[color:var(--color-surface-muted)] transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                          {new Date(record.sentAt).toLocaleDateString('es-ES', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-[color:var(--color-text-strong)] line-clamp-1">
                            {record.title}
                          </span>
                          <span className="text-[color:var(--color-text-muted)] line-clamp-1">
                            {record.message}
                          </span>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="inline-flex items-center rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[color:var(--color-text-faint)]">
                              {record.method}
                            </span>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider',
                                record.scope === 'all'
                                  ? 'bg-blue-500/10 text-blue-600'
                                  : 'bg-purple-500/10 text-purple-600',
                              )}
                            >
                              {record.scope === 'all' ? 'Todos' : 'Segmento'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] tabular-nums text-[color:var(--color-text-strong)]">
                        {record.stats.sent.toLocaleString('es-ES')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-strong)]">
                            {record.stats.delivered.toLocaleString('es-ES')}
                          </span>
                          {record.stats.sent > 0 && (
                            <span className="text-[10px] text-[color:var(--color-text-muted)]">
                              {Math.min(
                                100,
                                Math.round((record.stats.delivered / record.stats.sent) * 100),
                              )}
                              %
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-strong)]">
                            {record.stats.read.toLocaleString('es-ES')} /{' '}
                            {record.stats.clicked.toLocaleString('es-ES')}
                          </span>
                          {record.stats.delivered > 0 && (
                            <span className="text-[10px] text-[color:var(--color-text-muted)]">
                              {Math.round((record.stats.read / record.stats.delivered) * 100)}% open
                              {record.stats.clicked > 0 &&
                                ` · ${Math.round(
                                  (record.stats.clicked / record.stats.delivered) * 100,
                                )}% click`}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeliveryOption({
  checked,
  label,
  description,
  icon,
  onChange,
}: {
  checked: boolean;
  label: string;
  description: string;
  icon: IconName;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 transition-all',
        checked
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)]/5 shadow-sm'
          : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-border)]',
      )}
    >
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="mt-1 h-3.5 w-3.5 accent-[color:var(--color-primary)]"
      />
      <div className="flex flex-1 items-start justify-between min-w-0">
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            {label}
          </span>
          <span className="text-[11.5px] leading-relaxed text-[color:var(--color-text-muted)]">
            {description}
          </span>
        </span>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            checked
              ? 'bg-[color:var(--color-primary)]/10 text-[color:var(--color-olive)]'
              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
          )}
        >
          <Icon name={icon} size={16} />
        </span>
      </div>
    </label>
  );
}
