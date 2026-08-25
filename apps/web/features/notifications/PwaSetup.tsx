'use client';

import { useEffect } from 'react';

export function PwaSetup() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(
          (registration) => {},
          (err) => {},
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
