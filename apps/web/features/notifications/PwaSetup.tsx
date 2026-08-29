'use client';

import { useEffect } from 'react';

export function PwaSetup() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        // Los dos manejadores estaban vacíos. Si el registro fallaba —fichero no servido,
        // ámbito equivocado, navegador con el almacenamiento bloqueado— la app se quedaba
        // sin PWA y sin notificaciones, y no había NADA en ningún sitio que lo dijera.
        const isOffline = localStorage.getItem('tv_offline_mode') === 'true';
        navigator.serviceWorker.register(`/sw.js?offline=${isOffline}`).then(
          () => {
            // El registro correcto no se anuncia: `noConsole` solo admite warn y error, y
            // un exito no es ninguna de las dos. Lo que hacia falta era enterarse del
            // FALLO, que es lo de abajo.
          },
          (err) => {
            console.error('[pwa] no se ha podido registrar el service worker', err);
          },
        );
      });

      // Auto-update: Cuando un nuevo Service Worker toma el control (porque publicamos
      // una versión nueva y en sw.js hacemos skipWaiting), forzamos la recarga de la app
      // para que el usuario reciba la última versión sin tener que cerrar la app ni refrescar.
      let refreshing = false;
      const hadController = !!navigator.serviceWorker.controller;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    }
  }, []);

  return null;
}
