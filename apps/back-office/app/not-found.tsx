import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { Icon } from '@shared/ui';
import Link from 'next/link';

// Global 404 — shown when a route isn't implemented yet.
// Frame stubs for sidebar routes are coming in Fase 4+ (registry.json).

export default function NotFound() {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-[color:var(--color-bg)] px-6 py-16"
      data-page-id="PAGE-NOT-FOUND"
    >
      <div className="w-full max-w-[560px] text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
          <Icon name="square" size={24} />
        </div>

        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
          Sección en desarrollo
        </span>

        <h1
          className="mt-3 font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.05] tracking-[-0.02em] text-[color:var(--color-text-strong)]"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          Esta página todavía no existe
        </h1>

        <p className="mx-auto mt-4 max-w-[440px] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
          La ruta forma parte del inventario TrainingView (R001-R071) pero aún no está implementada
          en el frontend. Llegará en próximas fases del sprint.
        </p>

        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href={ADMIN_ROUTES.dashboard()}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[color:var(--color-primary)] px-5 text-[14px] font-semibold text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)] transition hover:bg-[color:var(--color-primary-deep)]"
          >
            <Icon name="home" size={16} />
            Ir al Inicio
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 text-[14px] font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)]"
          >
            Volver a Landing
          </Link>
        </div>

        <p className="mt-10 text-[12px] text-[color:var(--color-text-faint)]">
          ¿Buscabas algo concreto? Pulsa{' '}
          <kbd className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-[11px]">
            ⌘K
          </kbd>{' '}
          para abrir el buscador global.
        </p>
      </div>
    </main>
  );
}
