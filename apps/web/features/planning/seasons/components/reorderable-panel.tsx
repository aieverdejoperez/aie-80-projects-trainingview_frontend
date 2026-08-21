'use client';

import { cn } from '@/lib/utils/cn';
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

export type DropPosition = 'before' | 'after';

export interface PanelOrderApi<TId extends string> {
  order: ReadonlyArray<TId>;
  draggingId: TId | null;
  dragOverId: TId | null;
  dropPosition: DropPosition | null;
  onHandleDragStart: (e: React.DragEvent, id: TId) => void;
  onPanelDragOver: (e: React.DragEvent, id: TId) => void;
  onPanelDragLeave: (e: React.DragEvent, id: TId) => void;
  onPanelDrop: (e: React.DragEvent, id: TId) => void;
  onDragEnd: () => void;
}

export function usePanelOrder<TId extends string>(
  defaultOrder: ReadonlyArray<TId>,
  storageKey: string,
): PanelOrderApi<TId> {
  const [order, setOrder] = useState<ReadonlyArray<TId>>(defaultOrder);
  const [draggingId, setDraggingId] = useState<TId | null>(null);
  const [dragOverId, setDragOverId] = useState<TId | null>(null);
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);
  const draggingIdRef = useRef<TId | null>(null);
  const dropPositionRef = useRef<DropPosition | null>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.length === defaultOrder.length &&
        parsed.every((x): x is TId => defaultOrder.includes(x as TId)) &&
        new Set(parsed).size === parsed.length
      ) {
        setOrder(parsed as TId[]);
      }
    } catch {
      // ignore corrupted storage
    }
  }, [defaultOrder, storageKey]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(order));
    } catch {
      // ignore quota errors
    }
  }, [order, storageKey]);

  const onHandleDragStart = (e: React.DragEvent, id: TId) => {
    e.stopPropagation();
    draggingIdRef.current = id;
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const onPanelDragOver = (e: React.DragEvent, id: TId) => {
    const from = draggingIdRef.current;
    if (!from || from === id) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const nextPos: DropPosition = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';

    dropPositionRef.current = nextPos;
    setDragOverId((prev) => (prev === id ? prev : id));
    setDropPosition((prev) => (prev === nextPos ? prev : nextPos));
  };

  const onPanelDragLeave = (e: React.DragEvent, id: TId) => {
    e.stopPropagation();
    // React's relatedTarget is often null or unreliable during drag events.
    // Clearing state here causes flickering. We instead rely on dragOver to
    // update the target, and dragEnd/drop to clear it.
  };

  const onPanelDrop = (e: React.DragEvent, id: TId) => {
    e.preventDefault();
    e.stopPropagation();
    const from = draggingIdRef.current;
    const pos = dropPositionRef.current;

    draggingIdRef.current = null;
    dropPositionRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
    setDropPosition(null);

    if (!from || from === id || !pos) return;

    setOrder((prev) => {
      const next = prev.filter((x) => x !== from);
      const targetIdx = next.indexOf(id);
      if (targetIdx < 0) return prev;
      const insertAt = pos === 'before' ? targetIdx : targetIdx + 1;
      next.splice(insertAt, 0, from);
      return next;
    });
  };

  const onDragEnd = () => {
    draggingIdRef.current = null;
    dropPositionRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
    setDropPosition(null);
  };

  return {
    order,
    draggingId,
    dragOverId,
    dropPosition,
    onHandleDragStart,
    onPanelDragOver,
    onPanelDragLeave,
    onPanelDrop,
    onDragEnd,
  };
}

interface DragHandleContextValue {
  label: string;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

const DragHandleContext = createContext<DragHandleContextValue | null>(null);

export function PanelDragHandle({ className }: { className?: string }) {
  const ctx = useContext(DragHandleContext);
  if (!ctx) return null;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Arrastrar para reordenar ${ctx.label}`}
      title="Arrastra para reordenar"
      draggable
      onDragStart={ctx.onDragStart}
      onDragEnd={ctx.onDragEnd}
      className={cn(
        'inline-flex h-6 w-6 shrink-0 cursor-grab items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-[color,background-color,border-color] duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] active:cursor-grabbing',
        className,
      )}
    >
      <GripVertical className="h-3.5 w-3.5" />
    </div>
  );
}

export function ReorderablePanel<TId extends string>({
  id,
  api,
  label,
  actions,
  children,
}: {
  id: TId;
  api: PanelOrderApi<TId>;
  label: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const isDragging = api.draggingId === id;
  const isOver = api.dragOverId === id && api.draggingId !== id;
  const indicateBefore = isOver && api.dropPosition === 'before';
  const indicateAfter = isOver && api.dropPosition === 'after';

  return (
    <DragHandleContext.Provider
      value={{
        label,
        onDragStart: (e) => api.onHandleDragStart(e, id),
        onDragEnd: api.onDragEnd,
      }}
    >
      <div
        data-panel-id={id}
        onDragOver={(e) => api.onPanelDragOver(e, id)}
        onDragLeave={(e) => api.onPanelDragLeave(e, id)}
        onDrop={(e) => api.onPanelDrop(e, id)}
        onDragEnd={api.onDragEnd}
        className={cn(
          'group/panel relative transition-[opacity,transform] duration-150',
          isDragging &&
            'opacity-40 scale-[0.99] border-2 border-dashed border-[color:var(--color-primary)] rounded-[var(--radius-lg)]',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 right-0 z-20 h-1 rounded-full bg-[color:var(--color-primary)] shadow-[0_0_8px_var(--color-primary)] transition-opacity duration-100',
            indicateBefore ? 'opacity-100' : 'opacity-0',
          )}
          style={{ top: -4 }}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 right-0 z-20 h-1 rounded-full bg-[color:var(--color-primary)] shadow-[0_0_8px_var(--color-primary)] transition-opacity duration-100',
            indicateAfter ? 'opacity-100' : 'opacity-0',
          )}
          style={{ bottom: -4 }}
        />
        <PanelShell label={label} actions={actions}>
          {children}
        </PanelShell>
      </div>
    </DragHandleContext.Provider>
  );
}

function PanelShell({
  label,
  actions,
  children,
}: { label: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PanelDragHandle />
          <span className="text-sm font-medium text-[color:var(--color-text-muted)]">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-xs font-medium text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-faint)] hover:text-[color:var(--color-text)]"
            aria-label={collapsed ? `Expandir ${label}` : `Reducir ${label}`}
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden />
            )}
            {collapsed ? 'Expandir' : 'Reducir'}
          </button>
        </div>
      </div>
      {!collapsed && children}
    </div>
  );
}
