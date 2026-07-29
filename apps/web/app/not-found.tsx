import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon } from '@/shared/ui';

// Global 404 — mostrado cuando una ruta aún no está implementada (inventario R001-R071).
// Vive FUERA del grupo (landing), así que monta TopBar/Footer propios para mantener
// header + footer coherentes con el resto del sitio.

export default function NotFound() {
  return (
    <div
      className="flex min-h-screen flex-col bg-[color:var(--color-bg)]"
      data-page-id="PAGE-NOT-FOUND"
    >
      <TopBar />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-20 text-center md:py-28">
        {/* Halo decorativo de marca */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[var(--color-primary)] opacity-10 blur-3xl"
        />

        <div className="relative flex w-full max-w-[600px] flex-col items-center">
          {/* 404 grande de marca */}
          <span className="font-[family-name:var(--font-display)] text-[120px] font-extrabold leading-none tracking-[-4px] text-[color:var(--color-primary-deep)] md:text-[160px]">
            404
          </span>

          <span className="-mt-2 flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-3.5 py-1.5 text-2xs font-bold uppercase tracking-[2px] text-[color:var(--color-text-strong)]">
            <Icon
              name="square"
              size={12}
              aria-hidden="true"
              className="text-[color:var(--color-text-strong)]"
            />
            Sección en desarrollo
          </span>

          <h1 className="mt-5 font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-[1.05] tracking-[-1px] text-[color:var(--color-text-strong)] md:text-5xl">
            Esta página todavía no existe
          </h1>

          <p className="mt-4 max-w-[460px] text-md leading-[1.6] text-[color:var(--color-text-muted)]">
            La ruta forma parte del inventario de TrainingView pero aún no está implementada en el
            frontend. Llegará en próximas fases del sprint.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href={ROUTES.landing.home()}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-6 text-base font-semibold text-[var(--color-on-primary)] shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)]"
            >
              <Icon name="home" size={16} aria-hidden="true" />
              Ir al inicio
            </Link>
            <Link
              href={ROUTES.landing.features()}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-6 text-base font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              Ver funciones
              <Icon name="chevron-right" size={16} aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-10 text-xs text-[color:var(--color-text-faint)]">
            ¿Buscabas algo concreto? Pulsa{' '}
            <kbd className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-2xs">
              ⌘K
            </kbd>{' '}
            para abrir el buscador global.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
