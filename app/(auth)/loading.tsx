// Streaming fallback para el route group (auth) — /login, /register,
// /recovery y todos los flujos derivados (2FA, magic-link, SSO callback,
// verify-email). Mantiene el split-shell visible mientras el container
// del flujo arranca, evitando pantalla en blanco entre navegaciones.

import { Spinner } from '@/shared/ui';

export default function AuthLoading() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Cargando"
    >
      <Spinner size="md" />
    </div>
  );
}
