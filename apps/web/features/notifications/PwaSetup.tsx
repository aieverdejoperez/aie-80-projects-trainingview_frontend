'use client';

import { initDeviceTracker } from '@/lib/telemetry/device-tracker';
import { useEffect } from 'react';

export function PwaSetup() {
  useEffect(() => {
    // Initialize device tracking and sync
    initDeviceTracker();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(
          (registration) => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
          },
          (err) => {
            console.log('ServiceWorker registration failed: ', err);
          },
        );
      });

      // Auto-update: Cuando un nuevo Service Worker toma el control (porque publicamos
      // una versión nueva y en sw.js hacemos skipWaiting), forzamos la recarga de la app
      // para que el usuario reciba la última versión sin tener que cerrar la app ni refrescar.
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    }
  }, []);

  return null;
}
