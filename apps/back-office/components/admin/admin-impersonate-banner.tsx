'use client';

import { impersonateEndRequest } from '@/features/admin/api/contracts/impersonate.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useImpersonateStore } from '@/lib/admin/impersonate-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { Icon } from '@shared/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

// CMP-R025-NAV-AdminImpersonateBanner — sticky top rojo · countdown 30:00 · CTA salir.
// Detalle: ADR admin-003 + R025_BACKOFFICE_SPEC.md §6.2.

export function AdminImpersonateBanner() {
  const router = useRouter();
  const active = useImpersonateStore((s) => s.active);
  const target = useImpersonateStore((s) => s.target);
  const expiresAt = useImpersonateStore((s) => s.expiresAt);
  const end = useImpersonateStore((s) => s.end);

  const [seconds, setSeconds] = useState<number>(0);

  useEffect(() => {
    if (!active || !expiresAt) return;
    const tick = () => setSeconds(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [active, expiresAt]);

  // Auto-expire — gate por expiresAt real (Date.now() compara contra epoch ms).
  // NO usamos seconds===0 porque seconds inicial es 0 (estado React useState inicial).
  useEffect(() => {
    if (!active || !expiresAt) return;
    if (Date.now() < expiresAt) return; // aún no expirado
    const tid = target?.id;
    void emitAudit({
      action: 'admin.impersonate.end',
      entity: { type: 'user', id: tid ?? 'unknown' },
      severity: 'INFO',
      reason: 'auto-expired',
    });
    end('expired');
    router.push(`${ADMIN_ROUTES.users()}?reason=impersonate_expired`);
  }, [seconds, active, expiresAt, target, end, router]);

  async function handleExit() {
    const tid = target?.id;
    try {
      await impersonateEndRequest();
    } catch {
      /* ignore — best-effort */
    }
    void emitAudit({
      action: 'admin.impersonate.end',
      entity: { type: 'user', id: tid ?? 'unknown' },
      severity: 'INFO',
      reason: 'manual',
    });
    end('manual');
    router.push(ADMIN_ROUTES.users());
  }

  if (!active || !target) return null;

  const isWarning = seconds <= 60; // último minuto

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-40 flex items-center justify-between gap-3 px-5 py-2 shadow-[var(--shadow-sm)]"
      style={{
        background: isWarning
          ? 'linear-gradient(180deg, var(--color-primary-deep), var(--color-primary))'
          : 'var(--color-primary-deep)',
        color: 'rgb(255 255 255)',
      }}
      data-component-id="CMP-R025-NAV-ImpersonateBanner"
    >
      <div className="flex items-center gap-3">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-md"
          style={{ background: 'rgb(255 255 255 / 0.18)' }}
          aria-hidden="true"
        >
          <Icon name="profile" size={14} strokeWidth={2.5} />
        </span>
        <div className="flex flex-col">
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: 'rgb(255 255 255 / 0.85)' }}
          >
            Modo impersonación · solo lectura
          </span>
          <span className="text-[13px] font-semibold leading-tight">
            {target.name}{' '}
            <span className="font-mono" style={{ color: 'rgb(255 255 255 / 0.7)' }}>
              ({target.email})
            </span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="flex flex-col items-end leading-tight"
          aria-label={`Caduca en ${formatCountdown(seconds)}`}
        >
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{ color: 'rgb(255 255 255 / 0.7)' }}
          >
            Caduca en
          </span>
          <span
            className="font-mono text-[14.5px] font-bold tabular-nums"
            style={
              isWarning
                ? {
                    color: 'rgb(255 255 255)',
                    textShadow: '0 0 12px rgb(255 255 255 / 0.4)',
                  }
                : undefined
            }
            data-component-id="CMP-R025-NAV-ImpersonateBanner-Countdown"
          >
            {formatCountdown(seconds)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleExit}
          className="flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-semibold transition-all hover:opacity-90"
          style={{
            background: 'rgb(255 255 255 / 0.18)',
            color: 'rgb(255 255 255)',
          }}
          data-component-id="CMP-R025-NAV-ImpersonateBanner-Exit"
        >
          <Icon name="x" size={12} strokeWidth={2.5} />
          Salir
        </button>
      </div>
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
