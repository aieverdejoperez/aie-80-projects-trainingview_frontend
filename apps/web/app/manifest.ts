import type { MetadataRoute } from 'next';
import { cookies } from 'next/headers';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const cookieStore = await cookies();
  const token = cookieStore.get('accessToken'); // o el nombre de tu cookie de sesión

  if (!token) {
    // Retornamos un manifest vacío o sin display standalone para evitar la instalación si no está logueado
    return {
      name: 'TrainingView',
      short_name: 'TrainingView',
      display: 'browser',
      start_url: '/',
    };
  }

  return {
    name: 'TrainingView',
    short_name: 'TrainingView',
    description: 'Plataforma para la gestión deportiva de atletas y entrenadores',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#09090b',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
