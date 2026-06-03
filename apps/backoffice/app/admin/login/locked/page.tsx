'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { ShieldAlert } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

// PAGE-R-admin.C004-locked — cuenta bloqueada (5 fallos password o 5 fallos 2FA).
// Mensaje + razón + CTA contacto super_admin. NO countdown (info dura).
// MIGRADO A BRANDING V2 — 2026-06-02. Centered card (transient/info page).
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
  const copy = REASON_COPY[reason] ?? REASON_COPY.default!;

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C004-locked"
      className="flex min-h-screen flex-col items-center justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)]"
    >
      <div
        className="flex w-full max-w-[480px] flex-col gap-[var(--brand-v2-space-form-stack)]"
        data-component-id="CMP-R-admin.C004-LockedCard"
      >
        <div className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)] text-center">
          <span
            className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)]"
            aria-hidden="true"
          >
            <ShieldAlert
              size={26}
              className="text-[var(--brand-v2-color-danger)]"
              aria-hidden="true"
            />
          </span>
          <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
            Backoffice · acceso restringido
          </span>
          <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
            {copy.title}
          </h1>
          <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            {copy.body}
          </p>
        </div>

        <div
          className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]"
          data-component-id="CMP-R-admin.C004-LockedPanel"
        >
          <div className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
            Cómo proceder
          </div>
          <ol className="mt-2 flex list-decimal flex-col gap-[var(--brand-v2-space-input-stack)] pl-4 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)]">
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

        <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
          <button
            type="button"
            onClick={() => router.push(ADMIN_ROUTES.login())}
            className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95"
          >
            Volver al login
          </button>
          <a
            href="mailto:super.admin@trainingview.com?subject=Solicitud%20desbloqueo%20cuenta%20admin"
            className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-primary)] transition-opacity hover:opacity-90"
          >
            Contactar super_admin
          </a>
        </div>
      </div>
    </div>
  );
}
