import { LiveContainer } from '@/features/monitoring/live';

// Visor PÚBLICO de telemetría en vivo por PIN (/{locale}/live/{pin}).
//
// Ruta pública: NO figura en PROTECTED_PATHS, así que el middleware la sirve sin
// exigir sesión (tv_session). El grupo (landing) evita el shell autenticado.
// En Next 15 App Router `params` es una Promise → hay que await.

export const metadata = {
  title: 'TrainingView — Monitorización en vivo',
  description: 'Telemetría de entrenamiento en tiempo real.',
  robots: { index: false, follow: false },
};

// Telemetría en vivo: nada que cachear ni prerender.
export const dynamic = 'force-dynamic';

export default async function LivePage({ params }: { params: Promise<{ pin: string }> }) {
  const { pin } = await params;
  return <LiveContainer pin={pin} />;
}
