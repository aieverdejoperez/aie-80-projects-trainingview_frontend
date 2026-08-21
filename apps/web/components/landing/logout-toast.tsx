'use client';

// LogoutToast — banner discreto en /?logout=1 confirmando cierre de sesión.
//
// Se monta como sibling del Hero. Lee searchParams, se auto-oculta tras 5s,
// elimina el query param del URL para que el banner no reaparezca al recargar.
//
// TV-129 — Landing pública post-logout.

import { clearAuthSession } from '@/lib/auth/session';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { Check, CheckCircle2, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const AUTO_DISMISS_MS = 5000;

export function LogoutToast() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const fromLogout = searchParams.get('logout') === '1';

  const [visible, setVisible] = useState(fromLogout);

  useEffect(() => {
    if (!fromLogout) return;
    clearAuthSession();
    const timer = window.setTimeout(() => setVisible(false), AUTO_DISMISS_MS);
    // Limpia el query param sin recargar para que F5 no re-muestre el banner.
    router.replace('/', { scroll: false });
    return () => window.clearTimeout(timer);
  }, [fromLogout, router]);

  if (!visible || !fromLogout) return null;

  return (
    <output
      role="status"
      aria-live="polite"
      className="fixed top-[88px] left-1/2 z-50 flex w-[min(420px,calc(100vw-32px))] -translate-x-1/2 items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_12%,var(--color-surface))] px-4 py-3 shadow-[var(--shadow-md)]"
      data-component-id="CMP-R001.C001-LANDING-LogoutToast"
    >
      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-success)] text-[color:var(--color-surface)]">
        <Check size={12} strokeWidth={3} />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-[var(--color-success)]">
          Sesión cerrada correctamente
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
          Ya no estás autenticado en este dispositivo.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
        aria-label="Cerrar aviso"
      >
        <X size={14} />
      </button>
    </output>
  );
}
