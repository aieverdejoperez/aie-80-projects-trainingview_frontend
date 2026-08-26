'use client';

// CMP-R025.C09-SIKU-Shared — piezas comunes del panel SIKU admin: hook de fetch
// con estados tipados (loading / error / "admin deshabilitado" 501 / "sin BD" 503),
// tarjeta métrica, card de sección, banners y formateadores.

import {
  SikuAdminDisabledError,
  SikuAdminNoDatabaseError,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { fetchAdminUserList } from '@/features/admin/api/contracts/users.contract';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

// ─── Hook de carga ──────────────────────────────────────────────────────────

export type SikuFetchState<T> =
  | { status: 'loading' }
  | { status: 'disabled' }
  | { status: 'no-database' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

export function useSikuFetch<T>(fetcher: () => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<SikuFetchState<T>>({ status: 'loading' });

  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const data = await fetcher();
      setState({ status: 'ready', data });
    } catch (err) {
      if (err instanceof SikuAdminDisabledError) setState({ status: 'disabled' });
      else if (err instanceof SikuAdminNoDatabaseError) setState({ status: 'no-database' });
      else
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : String(err),
        });
    }
    // fetcher cambia por render (closure) — deps explícitas del caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { state, reload };
}

// ─── Estados no-ready (compartidos por todas las pestañas) ──────────────────

export function SikuStateBlock({
  state,
  onRetry,
}: {
  state: { status: 'loading' | 'disabled' | 'no-database' } | { status: 'error'; message: string };
  onRetry?: () => void;
}) {
  if (state.status === 'loading') {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando…
      </div>
    );
  }
  if (state.status === 'disabled') {
    return (
      <div
        role="alert"
        className="rounded-xl border-2 border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-6 text-center"
        data-component-id="CMP-R025.C09-SIKU-DisabledBanner"
      >
        <strong className="font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-strong)]">
          Panel no conectado
        </strong>
        <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
          Falta <code className="font-mono">SIKU_ADMIN_SECRET</code> (en siku-service y/o en el
          back-office). Configúrala en Railway para habilitar la administración del motor.
        </p>
      </div>
    );
  }
  if (state.status === 'no-database') {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-6 text-center text-[12.5px] text-[color:var(--color-text-muted)]"
      >
        siku-service no tiene base de datos configurada (
        <code className="font-mono">SIKU_DATABASE_URL</code>) — no hay datos que administrar.
      </div>
    );
  }
  const message = state.status === 'error' ? state.message : 'Error inesperado';
  return (
    <div
      role="alert"
      className="flex items-center justify-between rounded-xl border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)] px-4 py-3"
    >
      <span className="text-[12.5px] text-[color:var(--color-text)]">{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)]"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

// ─── Piezas visuales ────────────────────────────────────────────────────────

export function SikuMetric({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'neutral' | 'warning' | 'danger' | 'success';
}) {
  const color =
    tone === 'danger'
      ? 'var(--color-primary-deep)'
      : tone === 'warning'
        ? 'var(--color-primary)'
        : tone === 'success'
          ? 'var(--color-accent)'
          : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color }}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-1 font-mono text-[9.5px] text-[color:var(--color-text-muted)]">
          {hint}
        </div>
      )}
    </div>
  );
}

export function SikuCard({
  title,
  subtitle,
  children,
  componentId,
  actions,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  componentId?: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
      data-component-id={componentId}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            {title}
          </h3>
          {subtitle && (
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {subtitle}
            </p>
          )}
        </div>
        {actions}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export function SikuBadge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]',
        // Tonos por su semántico propio, no por una mezcla del color de marca. El
        // `success` anterior era lima sobre lima al 15% -> 1,13:1, invisible (medido en
        // el DOM); `warning` y `danger` se distinguían sólo por un gris un poco más
        // oscuro. Los pares `-soft`/`-strong` son invariantes entre temas (theme.css).
        tone === 'success' &&
          'bg-[color:var(--color-success-soft)] text-[color:var(--color-success-strong)]',
        tone === 'warning' &&
          'bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]',
        tone === 'danger' &&
          'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger-strong)]',
        tone === 'neutral' &&
          'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
      )}
    >
      {children}
    </span>
  );
}

// ─── Formateadores / etiquetas ──────────────────────────────────────────────

export function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
  });
}

export const SIKU_SURFACE_LABELS: Record<string, string> = {
  session_generator: 'S1 · Generador de sesiones',
  daily_recommender: 'S2 · Recomendación diaria',
  plan_mutator: 'S3 · Temporadas',
  monitoring_reader: 'S4 · Monitoring',
};

export function surfaceLabel(surface: string): string {
  return SIKU_SURFACE_LABELS[surface] ?? surface;
}

export const SIKU_FEEDBACK_LABELS: Record<string, string> = {
  accepted: 'Aceptado',
  accepted_with_edits: 'Aceptado con ediciones',
  rejected: 'Rechazado',
  regenerated: 'Regenerado',
  rating: 'Valoración',
};

/** userId UUID → forma corta legible para tablas (8 primeros chars). */
export function shortUserId(userId: string): string {
  return userId.length > 12 ? `${userId.slice(0, 8)}…` : userId;
}

const MOCK_USER_FALLBACKS: Record<string, string> = {
  '7b326a5e-2f4c-4a7d-9e1f-0a1b2c3d4e5f': 'Marta García',
  'c1d2e3f4-5a6b-4c7d-8e9f-101112131415': 'Carlos Pérez',
  '99887766-5544-4332-a211-000000000042': 'Lucía López',
  '00000003-0000-4000-8000-000000000001': 'Marta García',
  '00000003-0000-4000-8000-000000000002': 'Carlos Pérez',
  '00000003-0000-4000-8000-000000000003': 'Lucía López',
};

/**
 * Resuelve user_id → nombre legible usando el resultado de `useSikuUserMap`.
 * Si el mapa no contiene el usuario, cae al mapa de fallback o al UUID truncado.
 */
export function resolveUserName(userId: string, userMap: Map<string, string> | null): string {
  if (userMap?.has(userId)) return userMap.get(userId)!;
  if (MOCK_USER_FALLBACKS[userId]) return MOCK_USER_FALLBACKS[userId];
  return shortUserId(userId);
}

// ─── Hook de resolución de usuarios ─────────────────────────────────────────

export type SikuUserMap = Map<string, string>;

/**
 * Hook que carga el catálogo de usuarios del BackofficeApi y devuelve un
 * `Map<userId, displayName>` para cruzar con los UUIDs opacos de siku_turns.
 *
 * Diseño intencionado del SIKU_SPEC: siku-service almacena UUIDs opacos del JWT;
 * la re-identificación (nombre/email) la hace el back-office cruzando con su
 * propia lista de usuarios (ver comment en admin/usage/users/route.ts).
 *
 * El hook pagina automáticamente (GET backoffice/users?skip=0&take=100, …)
 * hasta agotar resultados. Se invoca una sola vez y se cachea en un ref.
 */
export function useSikuUserMap(): SikuUserMap | null {
  const [userMap, setUserMap] = useState<SikuUserMap | null>(null);
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;

    async function loadAllUsers() {
      const map = new Map<string, string>();
      let cursor: string | null = null;
      const PAGE_SIZE = 100;

      // Paginar hasta agotar (max 20 páginas = 2000 usuarios, guard de seguridad)
      for (let page = 0; page < 20; page++) {
        try {
          const result = await fetchAdminUserList({
            limit: PAGE_SIZE,
            sort: 'created_desc',
            cursor: cursor ?? undefined,
          });
          for (const user of result.items) {
            const display = user.name || user.email || shortUserId(user.id);
            map.set(user.id, display);
          }
          cursor = result.nextCursor;
          if (!cursor) break;
        } catch {
          // Si falla la carga de usuarios (permisos, red), degradamos a UUIDs
          console.warn('[siku-admin] No se pudo cargar catálogo de usuarios — degradando a UUIDs');
          break;
        }
      }

      setUserMap(map);
    }

    void loadAllUsers();
  }, []);

  return userMap;
}
