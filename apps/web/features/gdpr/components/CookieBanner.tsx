'use client';

import { useEffect, useState } from 'react';

export function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Solo mostramos el banner si no hay registro de consentimiento previo.
    const consent = localStorage.getItem('gdpr_consent');
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  if (!isVisible) return null;

  const acceptAll = () => {
    localStorage.setItem('gdpr_consent', 'all');
    setIsVisible(false);
    // TODO: Habilitar scripts analíticos/marketing
  };

  const acceptEssential = () => {
    localStorage.setItem('gdpr_consent', 'essential');
    setIsVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed bottom-0 left-0 right-0 z-[100] p-4 md:p-6 bg-zinc-900 text-zinc-50 border-t border-zinc-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
    >
      <div className="flex-1 max-w-4xl">
        <h2 className="text-lg font-semibold mb-2" id="cookie-banner-title">
          Privacidad y Cookies
        </h2>
        <p className="text-sm text-zinc-300" aria-describedby="cookie-banner-title">
          Utilizamos cookies propias y de terceros para asegurar el funcionamiento básico de la
          plataforma y, si nos das tu consentimiento, para analizar nuestro tráfico y mejorar tu
          experiencia.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
        <button
          onClick={acceptEssential}
          className="px-4 py-2 rounded-md font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-500 focus-visible:ring-offset-zinc-900 transition-colors"
        >
          Solo Esenciales
        </button>
        <button
          onClick={acceptAll}
          className="px-4 py-2 rounded-md font-medium bg-blue-600 hover:bg-blue-700 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus-visible:ring-offset-zinc-900 transition-colors"
        >
          Aceptar Todas
        </button>
      </div>
    </div>
  );
}
