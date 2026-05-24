'use client';

import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

// PAGE-R-admin.C004-locked — cuenta bloqueada (5 fallos password o 5 fallos 2FA).
// Mensaje + razón + CTA contacto super_admin. NO countdown (info dura).
// Detalle: ADRs admin-001/002 + R025_BACKOFFICE_SPEC.md §4.

const REASON_COPY: Record<string, { title: string; body: string }> = {
  password: {
    title: 'Acceso bloqueado',
    body: 'Detectamos demasiados intentos fallidos de identificación. Espera al final del periodo o contacta con un super_admin para desbloquear.',
  },
  tfa: {
    title: 'Verificación 2FA bloqueada',
    body: 'Tu cuenta superó el número máximo de intentos 2FA. La verificación se reabre automáticamente en 24 horas. Si necesitas acceso urgente, usa un código de recuperación o contacta con un super_admin.',
  },
  default: {
    title: 'Acceso bloqueado',
    body: 'Tu cuenta admin está temporalmente bloqueada. Si consideras que es un error, contacta con un super_admin.',
  },
};

export default function AdminLockedPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason') ?? 'default';
  const copy = REASON_COPY[reason] ?? REASON_COPY['default']!;

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[color:var(--color-bg)] px-6 py-10">
      <div className="w-full max-w-[480px]">
        <div className="mb-6">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary-deep)]">
            Backoffice · acceso restringido
          </div>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
            {copy.title}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[color:var(--color-text-muted)]">
            {copy.body}
          </p>
        </div>

        <div
          className="mb-6 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4"
          data-component-id="CMP-R-admin.C004-LockedPanel"
        >
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Cómo proceder
          </div>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-4 text-[12.5px] text-[color:var(--color-text)]">
            <li>
              Espera al final del periodo de bloqueo (15 minutos para password · 24 horas para 2FA).
            </li>
            <li>
              Si tienes códigos de recuperación, vuelve al login y usa el botón{' '}
              <strong>"Usar código de recuperación"</strong>.
            </li>
            <li>
              Como último recurso, contacta con un <strong>super_admin</strong> para que desbloquee
              tu cuenta y regenere los códigos de seguridad.
            </li>
          </ol>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => router.push('/admin/login')}
            className="flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]"
            style={{ color: 'rgb(255 255 255)' }}
          >
            Volver al login
          </button>
          <a
            href="mailto:super.admin@trainingview.com?subject=Solicitud%20desbloqueo%20cuenta%20admin"
            className="flex h-11 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[12.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
          >
            Contactar super_admin
          </a>
        </div>
      </div>
    </div>
  );
}
