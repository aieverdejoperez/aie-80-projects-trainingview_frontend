'use client';

import { apiClient } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/session';

export interface DeviceTelemetryData {
  deviceId: string;
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'unknown';
  platform: string;
  browser: string;
  userAgent: string;
  isStandalone: boolean;
  installedAt?: string;
  installationSource?: string;
  screenResolution: string;
  language: string;
  timeZone: string;
  firstSeenAt: string;
  pushEndpoint?: string;
}

const STORAGE_KEYS = {
  DEVICE_ID: 'tv_device_id',
  FIRST_SEEN_AT: 'tv_first_seen_at',
  INSTALLED_AT: 'tv_installed_at',
  INSTALLATION_SOURCE: 'tv_installation_source',
  LAST_SYNC_AT: 'tv_device_last_sync_at',
  LAST_SYNC_USER: 'tv_device_last_sync_user',
  PUSH_ENDPOINT: 'tv_push_endpoint',
};

export function getOrInitDeviceId(): string {
  if (typeof window === 'undefined') return '';
  try {
    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
    }
    if (!localStorage.getItem(STORAGE_KEYS.FIRST_SEEN_AT)) {
      localStorage.setItem(STORAGE_KEYS.FIRST_SEEN_AT, new Date().toISOString());
    }
    return id || 'anonymous_device';
  } catch {
    return 'anonymous_device';
  }
}

export function detectIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true,
  );
}

export function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' | 'unknown' {
  if (typeof window === 'undefined') return 'unknown';
  const ua = navigator.userAgent;
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (
    /Mobile|iP(hone|od)|Android|BlackBerry|IEMobile|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(
      ua,
    )
  ) {
    return 'mobile';
  }
  return 'desktop';
}

export function detectPlatform(): string {
  if (typeof window === 'undefined') return 'unknown';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macOS';
  if (/Windows NT/i.test(ua)) return 'Windows';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'unknown';
}

export function detectBrowser(): string {
  if (typeof window === 'undefined') return 'unknown';
  const ua = navigator.userAgent;
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) return 'Chrome';
  if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return 'Safari';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  return 'unknown';
}

export function markInstallationEvent(
  source: 'pwa_prompt' | 'browser_menu' | 'manual_standalone' = 'pwa_prompt',
) {
  if (typeof window === 'undefined') return;
  try {
    if (!localStorage.getItem(STORAGE_KEYS.INSTALLED_AT)) {
      localStorage.setItem(STORAGE_KEYS.INSTALLED_AT, new Date().toISOString());
    }
    if (!localStorage.getItem(STORAGE_KEYS.INSTALLATION_SOURCE)) {
      localStorage.setItem(STORAGE_KEYS.INSTALLATION_SOURCE, source);
    }
    // Disparar sincronización inmediata al registrar instalación
    syncDeviceTelemetry(true);
  } catch {
    // Ignore storage errors
  }
}

export function collectDeviceTelemetry(): DeviceTelemetryData {
  const deviceId = getOrInitDeviceId();
  const isStandalone = detectIsStandalone();

  let installedAt =
    typeof localStorage !== 'undefined'
      ? (localStorage.getItem(STORAGE_KEYS.INSTALLED_AT) ?? undefined)
      : undefined;
  let installationSource =
    typeof localStorage !== 'undefined'
      ? (localStorage.getItem(STORAGE_KEYS.INSTALLATION_SOURCE) ?? undefined)
      : undefined;

  // Si arranca en standalone y no se había guardado la fecha de instalación, registrarla ahora
  if (isStandalone && !installedAt) {
    installedAt = new Date().toISOString();
    installationSource = 'manual_standalone';
    try {
      localStorage.setItem(STORAGE_KEYS.INSTALLED_AT, installedAt);
      localStorage.setItem(STORAGE_KEYS.INSTALLATION_SOURCE, installationSource);
    } catch {
      // En ventana privada, con las cookies de terceros bloqueadas o con la cuota llena,
      // `setItem` lanza. Es telemetría de instalación: perderla no le cambia nada a quien
      // está usando la app, y avisarle de esto sería ruido puro.
    }
  }

  const pushEndpoint =
    typeof localStorage !== 'undefined'
      ? (localStorage.getItem(STORAGE_KEYS.PUSH_ENDPOINT) ?? undefined)
      : undefined;

  const firstSeenAt =
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem(STORAGE_KEYS.FIRST_SEEN_AT)
      : null) ?? new Date().toISOString();
  const screenResolution =
    typeof window !== 'undefined'
      ? `${window.screen.width}x${window.screen.height} @ ${window.devicePixelRatio || 1}x`
      : 'unknown';
  const language = typeof navigator !== 'undefined' ? navigator.language || 'es-ES' : 'es-ES';
  const timeZone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';

  return {
    deviceId,
    deviceType: detectDeviceType(),
    platform: detectPlatform(),
    browser: detectBrowser(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    isStandalone,
    installedAt,
    installationSource,
    screenResolution,
    language,
    timeZone,
    firstSeenAt,
    pushEndpoint,
  };
}

export async function syncDeviceTelemetry(force = false): Promise<void> {
  if (typeof window === 'undefined') return;

  const data = collectDeviceTelemetry();
  if (!data.deviceId) return;

  const token = getAccessToken();
  const currentUserId = token || 'anon';

  const lastSync = localStorage.getItem(STORAGE_KEYS.LAST_SYNC_AT);
  const lastUser = localStorage.getItem(STORAGE_KEYS.LAST_SYNC_USER);

  // Sincronizar si forzado, si cambió el estado de usuario (ej. de anónimo a logueado), o si pasaron más de 6 horas
  const now = Date.now();
  const elapsed = lastSync ? now - Number(lastSync) : Number.POSITIVE_INFINITY;
  const userChanged = lastUser !== currentUserId;

  if (!force && !userChanged && elapsed < 6 * 60 * 60 * 1000) {
    return;
  }

  try {
    const response = await apiClient.post('devices/sync', {
      json: data,
    });

    if (response.ok) {
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC_AT, String(now));
      localStorage.setItem(STORAGE_KEYS.LAST_SYNC_USER, currentUserId);
    }
  } catch {
    // Falla silenciosa para no bloquear la app
  }
}

export function initDeviceTracker(): void {
  if (typeof window === 'undefined') return;

  getOrInitDeviceId();

  // Escuchar evento de instalación nativo del navegador
  window.addEventListener('appinstalled', () => {
    markInstallationEvent('browser_menu');
  });

  // Sincronizar en carga inicial
  syncDeviceTelemetry();
}

export function registerPushEndpoint(endpoint: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.PUSH_ENDPOINT, endpoint);
    syncDeviceTelemetry(true);
  } catch {
    // Mismo motivo que arriba: almacenamiento no disponible. La suscripción push sigue
    // viva en el navegador; lo único que se pierde es poder identificarla desde aquí.
  }
}
