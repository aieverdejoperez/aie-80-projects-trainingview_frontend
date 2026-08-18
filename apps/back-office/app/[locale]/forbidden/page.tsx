'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useRouter, useSearchParams } from 'next/navigation';

// PAGE-R025-forbidden — sin permisos para acceder a una sección.
// Llega vía useRequirePermission cuando el rol del user no tiene el permiso requerido.

import { Suspense } from 'react';

export default function AdminForbiddenPage() {
  return (
    <Suspense fallback={null}>
      <AdminForbiddenContent />
    </Suspense>
  );
}

function AdminForbiddenContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const missing = searchParams.get('missing');

  return (
    <>
      <div
        className="mx-auto flex max-w-[560px] flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-8 shadow-[var(--shadow-sm)]"
        data-component-id="CMP-R025-ForbiddenCard"
      >
        <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary-deep)]">
          403 · Forbidden
        </div>
        <h2 className="font-[family-name:var(--font-display)] text-[24px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
          Tu rol no tiene permisos para esta sección
        </h2>
        <p className="text-[13.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          Si crees que se trata de un error, contacta con un <strong>super_admin</strong> para
          revisar tu set de permisos.
        </p>
        {missing && (
          <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
              Permiso requerido
            </div>
            <code className="mt-1 block font-mono text-[12.5px] text-[color:var(--color-text)]">
              {missing}
            </code>
          </div>
        )}
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-10 flex-1 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[12.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
          >
            Volver atrás
          </button>
          <button
            type="button"
            onClick={() => router.push(ADMIN_ROUTES.dashboard())}
            className="flex h-10 flex-1 items-center justify-center rounded-md text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]"
            style={{ color: 'rgb(255 255 255)' }}
          >
            Ir al dashboard
          </button>
        </div>
      </div>
    </>
  );
}
