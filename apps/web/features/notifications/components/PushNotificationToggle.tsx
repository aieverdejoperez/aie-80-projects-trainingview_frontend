'use client';

import { usePushNotifications } from '../usePushNotifications';

export function PushNotificationToggle() {
  const { isSubscribed, subscribe, error } = usePushNotifications();

  return (
    <div className="flex flex-col gap-2 p-4 border rounded-md max-w-sm">
      <h3 className="font-semibold text-lg">Notificaciones Móviles</h3>
      <p className="text-sm text-gray-500">
        Activa las notificaciones para recibir alertas directamente en la pantalla de tu móvil sin
        necesidad de abrir la aplicación.
      </p>

      {error && (
        <p className="text-sm text-red-500 mt-2">
          {error.message || 'Error al intentar suscribirse.'}
        </p>
      )}

      <button
        type="button"
        onClick={subscribe}
        disabled={isSubscribed}
        className="mt-4 px-4 py-2 bg-black text-white rounded-md disabled:bg-gray-300 disabled:text-gray-600 font-medium"
      >
        {isSubscribed ? 'Notificaciones Activadas' : 'Habilitar Notificaciones'}
      </button>
    </div>
  );
}
