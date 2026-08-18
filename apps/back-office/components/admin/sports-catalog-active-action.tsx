'use client';

import type { SportsCatalogDict } from '@/lib/i18n-admin';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useId, useState } from 'react';

// Baja y reactivación de una entrada del catálogo (deportes / disciplinas).
//
// NO hay borrado y no debe haberlo: las actividades del usuario referencian la
// modalidad por Guid sin clave ajena entre esquemas, así que un DELETE corrompería
// el histórico en silencio. Por eso la acción es una baja REVERSIBLE y la
// confirmación dice exactamente qué implica en vez de un "¿seguro?" genérico.
//
// La confirmación no reutiliza `AdminConfirmDestructiveModal` a propósito: aquel
// exige teclear una palabra y afirma por escrito que la acción es IRREVERSIBLE y
// queda en audit_log, que es justo lo contrario de lo que pasa aquí. Este modal usa
// las mismas primitivas (Radix Dialog) y los mismos tokens, solo cambia el contrato.

/**
 * Estado de la fila. No depende solo del color: lleva etiqueta textual + icono, y
 * las páginas además tachan el nombre de las filas de baja.
 */
export function CatalogStatusBadge({
  isActive,
  t,
}: {
  isActive: boolean;
  t: SportsCatalogDict;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em]',
        isActive ? '' : 'border border-dashed',
      )}
      style={
        isActive
          ? {
              background: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
              color: 'var(--color-primary)',
            }
          : {
              background: 'var(--color-surface-muted)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }
      }
      data-component-id="CMP-SportsCatalog-StatusBadge"
      data-state={isActive ? 'active' : 'inactive'}
    >
      <Icon name={isActive ? 'check' : 'x'} size={11} strokeWidth={2.5} aria-hidden="true" />
      {isActive ? t.activeState.active : t.activeState.inactive}
    </span>
  );
}

/**
 * Botón de baja/reactivación de una fila.
 *
 * - Dar de baja exige confirmación explícita (modal con las tres consecuencias).
 * - Reactivar es inmediato: restaura, no destruye.
 * - Mientras la mutación está en vuelo el botón se deshabilita y anuncia `aria-busy`.
 * - Si el backend falla, el error se muestra (`role="alert"`) y el estado NO cambia.
 */
export function CatalogActiveAction({
  name,
  isActive,
  t,
  onToggle,
}: {
  /** Nombre de la entrada, se interpola en la confirmación. */
  name: string;
  isActive: boolean;
  t: SportsCatalogDict;
  /** Persiste el nuevo estado. Debe rechazar si el backend falla. */
  onToggle: (nextIsActive: boolean) => Promise<void>;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descId = useId();

  async function run(nextIsActive: boolean) {
    setPending(true);
    setError(null);
    try {
      await onToggle(nextIsActive);
      setConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.activeState.error);
    } finally {
      setPending(false);
    }
  }

  function handleClick() {
    if (isActive) {
      setError(null);
      setConfirmOpen(true);
      return;
    }
    void run(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending}
        className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        data-component-id="CMP-SportsCatalog-ToggleActive"
      >
        {pending ? t.activeState.working : isActive ? t.actions.deactivate : t.actions.reactivate}
      </button>

      {/* Error de la reactivación (la de la baja se muestra dentro del modal). */}
      {error && !confirmOpen ? (
        <span
          role="alert"
          className="ml-2 text-[11px] font-semibold text-[color:var(--color-primary-deep)]"
        >
          {error}
        </span>
      ) : null}

      <Dialog.Root
        open={confirmOpen}
        onOpenChange={(open) => {
          if (pending) return;
          setConfirmOpen(open);
          if (!open) setError(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
          <Dialog.Content
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="-translate-x-1/2 -translate-y-1/2 fixed top-1/2 left-1/2 z-50 w-full max-w-[480px] rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
            data-component-id="CMP-SportsCatalog-DeactivateConfirm"
          >
            <Dialog.Title
              id={titleId}
              className="font-[family-name:var(--font-display)] font-semibold text-[18px] text-[color:var(--color-text-strong)] leading-tight tracking-[-0.015em]"
            >
              {t.activeState.confirm.title(name)}
            </Dialog.Title>
            <Dialog.Description
              id={descId}
              className="mt-1.5 text-[12.5px] text-[color:var(--color-text-muted)] leading-relaxed"
            >
              {t.activeState.confirm.intro(name)}
            </Dialog.Description>

            <ul className="my-4 flex list-disc flex-col gap-2 pl-5 text-[12.5px] text-[color:var(--color-text)] leading-relaxed">
              <li>{t.activeState.confirm.consequenceApp}</li>
              <li>{t.activeState.confirm.consequenceHistory}</li>
              <li>{t.activeState.confirm.consequenceReversible}</li>
            </ul>

            {error ? (
              <p
                role="alert"
                className="mb-3 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-primary-deep)]"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmOpen(false)}
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-semibold text-[12.5px] text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                {t.activeState.confirm.cancel}
              </button>
              <button
                type="button"
                disabled={pending}
                aria-busy={pending}
                onClick={() => void run(false)}
                className="flex h-9 items-center rounded-md bg-[color:var(--color-primary-deep)] px-3 font-semibold text-[12.5px] tracking-tight shadow-[var(--shadow-cta)] transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                style={{ color: 'var(--color-on-primary)' }}
                data-component-id="CMP-SportsCatalog-DeactivateConfirm-Submit"
              >
                {pending ? t.activeState.working : t.activeState.confirm.submit}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
