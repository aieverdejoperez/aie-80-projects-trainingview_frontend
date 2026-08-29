'use client';

import { getApiBaseUrl } from '@/lib/api/base-url';
import { getAccessToken } from '@/lib/auth/session';
import * as signalR from '@microsoft/signalr';
import { useEffect, useRef } from 'react';
import { Toaster, toast } from 'sonner';

interface ToastPayload {
  title: string;
  body: string;
  url?: string;
}

export function SignalRToastProvider() {
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    async function connect() {
      const accessToken = getAccessToken();

      // Si no hay token y hay conexión, desconectar
      if (!accessToken) {
        if (connectionRef.current) {
          connectionRef.current.stop();
          connectionRef.current = null;
        }
        return;
      }

      // Si ya hay conexión, no hacer nada
      if (connectionRef.current) return;

      const baseUrl = getApiBaseUrl().replace('/api/v1', '') || window.location.origin;
      const hubUrl = `${baseUrl}/hubs/notifications`;

      const connection = new signalR.HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: () => accessToken,
        })
        .withAutomaticReconnect()
        .build();

      connectionRef.current = connection;

      connection.on('ReceiveToast', (data: ToastPayload) => {
        toast(data.title, {
          description: data.body,
          action: data.url
            ? {
                label: 'Ver',
                onClick: () => window.open(data.url, '_blank'),
              }
            : undefined,
        });
      });

      try {
        await connection.start();
      } catch (err) {
        console.error('SignalR Toast connection failed: ', err);
      }
    }

    // Ejecutar al montar
    void connect();

    // Escuchar cambios en la sesión
    const onAuthChange = () => void connect();
    window.addEventListener('tv-auth-session-updated', onAuthChange);

    return () => {
      window.removeEventListener('tv-auth-session-updated', onAuthChange);
      if (connectionRef.current) {
        connectionRef.current.stop();
        connectionRef.current = null;
      }
    };
  }, []);

  return <Toaster position="top-right" richColors />;
}
