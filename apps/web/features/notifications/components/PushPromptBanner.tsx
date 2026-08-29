'use client';

import { Icon } from '@/components/ui/icon';
import { apiClient } from '@/lib/api/client';
import { detectIsStandalone } from '@/lib/telemetry/device-tracker';
import { getOrInitDeviceId } from '@/lib/telemetry/device-tracker';
import { Button, Text } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { usePushNotifications } from '../usePushNotifications';

const STORAGE_KEY_RESPONDED = 'tv_push_prompt_responded';
const STORAGE_KEY_DISMISSED_AT = 'tv_push_prompt_dismissed_at';
const DISMISS_COOLDOWN_DAYS = 7;

type PermissionOutcome = 'granted' | 'denied' | 'dismissed';

async function reportPermissionResponse(deviceId: string, permission: PermissionOutcome) {
  try {
    await apiClient.post('notifications/push-permission-response', {
      json: { deviceId, permission },
    });
  } catch (err) {
    console.error('Error reporting push permission response', err);
  }
}

function shouldShowPrompt(): boolean {
  if (typeof window === 'undefined') return false;

  // Don't show if not in standalone (PWA) mode
  if (!detectIsStandalone()) return false;

  // Don't show if browser doesn't support push
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    return false;

  // Don't show if permission was already granted or denied at browser level
  if (Notification.permission === 'granted' || Notification.permission === 'denied') return false;

  try {
    // Don't show if user permanently responded (granted or denied)
    const responded = localStorage.getItem(STORAGE_KEY_RESPONDED);
    if (responded === 'granted' || responded === 'denied') return false;

    // Don't show if dismissed within cooldown
    if (responded === 'dismissed') {
      const dismissedAt = localStorage.getItem(STORAGE_KEY_DISMISSED_AT);
      if (dismissedAt) {
        const elapsed = Date.now() - new Date(dismissedAt).getTime();
        const cooldownMs = DISMISS_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
        if (elapsed < cooldownMs) return false;
      }
    }
  } catch {
    // localStorage not available
    return false;
  }

  return true;
}

export function PushPromptBanner() {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const { subscribe } = usePushNotifications();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Delay slightly to avoid layout shift on app start
    const timer = setTimeout(() => {
      if (shouldShowPrompt() && !localStorage.getItem(STORAGE_KEY_RESPONDED)) {
        setVisible(true);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const handleActivate = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await subscribe();

      // Guardar status OK
      const deviceId = getOrInitDeviceId();
      await reportPermissionResponse(deviceId, 'granted');
      localStorage.setItem(STORAGE_KEY_RESPONDED, 'granted');
      setVisible(false);
    } catch (err: unknown) {
      // The subscribe() function handles its own errors.
      // If the native permission was denied, mark it
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        const deviceId = getOrInitDeviceId();
        await reportPermissionResponse(deviceId, 'denied');
        localStorage.setItem(STORAGE_KEY_RESPONDED, 'denied');
        setVisible(false);
      } else {
        const msg =
          err instanceof Error ? err.message : 'Error desconocido al activar notificaciones';
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = async () => {
    const deviceId = getOrInitDeviceId();
    await reportPermissionResponse(deviceId, 'dismissed');
    localStorage.setItem(STORAGE_KEY_RESPONDED, 'dismissed');
    localStorage.setItem(STORAGE_KEY_DISMISSED_AT, new Date().toISOString());
    setVisible(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 animate-in slide-in-from-bottom duration-300 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-md rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)]/10 text-[color:var(--color-text-strong)]">
            <Icon name="bell" size={20} />
          </div>
          <div className="flex flex-col gap-1">
            <Text as="h3" size="sm" weight="semibold" tone="strong">
              Activa las notificaciones
            </Text>
            <Text as="p" size="xs" tone="muted">
              Recibe alertas de entrenamientos, mensajes y recordatorios al instante en tu
              dispositivo.
            </Text>
            {errorMsg && (
              <Text as="p" size="xs" tone="danger" className="mt-2 font-semibold">
                Error: {errorMsg}
              </Text>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-end gap-3">
          <Button
            eventId="push_prompt.dismiss"
            size="sm"
            variant="ghost"
            onClick={handleDismiss}
            disabled={loading}
          >
            Ahora no
          </Button>
          <Button
            eventId="push_prompt.activate"
            size="sm"
            variant="primary"
            loading={loading}
            onClick={handleActivate}
          >
            Activar Push
          </Button>
        </div>
      </div>
    </div>
  );
}
