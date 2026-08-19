import { apiClient } from '@/lib/api/client';
import { useEffect, useState } from 'react';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_KEY || '';

export function usePushNotifications() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window)
    ) {
      return;
    }

    async function checkAndHealSubscription() {
      try {
        const registration = await navigator.serviceWorker.ready;
        let sub = await registration.pushManager.getSubscription();

        if (sub) {
          // Auto-healing: verificar si la clave VAPID actual coincide con la de la suscripción
          if (VAPID_PUBLIC_KEY && sub.options && sub.options.applicationServerKey) {
            const currentKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
            const existingKey = new Uint8Array(sub.options.applicationServerKey);

            let isSameKey = currentKey.length === existingKey.length;
            if (isSameKey) {
              for (let i = 0; i < currentKey.length; i++) {
                if (currentKey[i] !== existingKey[i]) {
                  isSameKey = false;
                  break;
                }
              }
            }

            if (!isSameKey) {
              console.log('Clave VAPID distinta detectada. Regenerando suscripción push...');
              await sub.unsubscribe();
              sub = null; // Forzar regeneración
            }
          }

          // Si la suscripción era válida, actualizamos el estado.
          if (sub) {
            setSubscription(sub);
            setIsSubscribed(true);
          }
        }

        // Si el usuario ya había dado permisos pero no tiene suscripción (o se acaba de purgar por ser inválida)
        if (!sub && Notification.permission === 'granted' && VAPID_PUBLIC_KEY) {
          console.log('Permiso concedido pero sin suscripción activa. Suscribiendo en segundo plano...');
          sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
          });
          
          setSubscription(sub);
          setIsSubscribed(true);

          const subscriptionJson = sub.toJSON();
          if (subscriptionJson.endpoint && subscriptionJson.keys) {
            await apiClient.post('notifications/push-subscriptions', {
              json: {
                endpoint: subscriptionJson.endpoint,
                p256dh: subscriptionJson.keys.p256dh,
                auth: subscriptionJson.keys.auth,
              },
            });
          }
        }
      } catch (err) {
        console.debug('Error en la verificación en segundo plano de push:', err);
      }
    }

    checkAndHealSubscription();
  }, []);

  const subscribe = async () => {
    // Solicitar el permiso ANTES de cualquier estado asíncrono o de React.
    // Navegadores estrictos como Safari descartan el 'user gesture' si hay demoras.
    let permissionPromise: Promise<NotificationPermission> | undefined;
    try {
      permissionPromise = Notification.requestPermission();
    } catch (e) {
      // Fallback para navegadores MUY antiguos
    }

    setLoading(true);
    setError(null);

    try {
      const permission = permissionPromise ? await permissionPromise : await Notification.requestPermission();
      
      if (permission !== 'granted') {
        throw new Error('Permiso de notificaciones denegado por el usuario.');
      }

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('Tu navegador no soporta Notificaciones Push.');
      }

      if (!VAPID_PUBLIC_KEY) {
        throw new Error(
          'Las notificaciones push no están disponibles en este momento. Contacta con el administrador.',
        );
      }

      const registration = await navigator.serviceWorker.ready;
      let sub = await registration.pushManager.getSubscription();

      // Mismo chequeo de healing por si lo invoca manualmente el usuario
      if (sub && sub.options && sub.options.applicationServerKey) {
        const currentKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
        const existingKey = new Uint8Array(sub.options.applicationServerKey);

        let isSameKey = currentKey.length === existingKey.length;
        if (isSameKey) {
          for (let i = 0; i < currentKey.length; i++) {
            if (currentKey[i] !== existingKey[i]) {
              isSameKey = false;
              break;
            }
          }
        }

        if (!isSameKey) {
          await sub.unsubscribe();
          sub = null;
        }
      }

      if (!sub) {
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      setSubscription(sub);
      setIsSubscribed(true);

      const subscriptionJson = sub.toJSON();
      if (!subscriptionJson.endpoint || !subscriptionJson.keys) {
        throw new Error('Suscripción generada no válida');
      }

      await apiClient.post('notifications/push-subscriptions', {
        json: {
          endpoint: subscriptionJson.endpoint,
          p256dh: subscriptionJson.keys.p256dh,
          auth: subscriptionJson.keys.auth,
        },
      });
    } catch (err: unknown) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      setError(errorObj);
      console.error('Error suscribiendo a notificaciones push', err);
    } finally {
      setLoading(false);
    }
  };

  return { isSubscribed, subscription, loading, error, subscribe };
}
