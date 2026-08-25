'use client';

import { useEffect } from 'react';

const MOCK_ENABLED = process.env.NEXT_PUBLIC_MOCK_API === 'true';
const PROXY_TRANSPORT = process.env.NEXT_PUBLIC_API_TRANSPORT === 'proxy';
const BROWSER_MSW_ENABLED = MOCK_ENABLED && !PROXY_TRANSPORT;

export function PwaSetup() {
  useEffect(() => {
    // Si MSW está activo en el navegador, entra en conflicto con sw.js
    // ya que ambos intentan ser el Service Worker de la raíz, causando un bucle de recargas.
    if (BROWSER_MSW_ENABLED) return;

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
          const newController = navigator.serviceWorker.controller;
          // Prevenir recarga si el nuevo controlador es MSW (por si acaso)
          if (newController && newController.scriptURL.includes('mockServiceWorker')) return;

          refreshing = true;
          window.location.reload();
        }
      });
    }
  }, []);

  return null;
}
