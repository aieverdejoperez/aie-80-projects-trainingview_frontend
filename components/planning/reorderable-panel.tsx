'use client';

// CMP-R013-ReorderablePanel
// Wrapper draggable con grip handle (GripVertical 6 puntos) que permite
// reordenar paneles dentro de un contenedor común. La lógica de orden vive
// en el padre vía hook `usePanelOrder` para persistir en localStorage y
// preparar la futura ampliación a N paneles.

import { GripVertical } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils/cn';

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
  // Refs sincronizados con el estado para los handlers de DnD nativo: la
  // sucesión `dragstart → dragover` puede ocurrir antes de que React
  // re-renderice y rebinde los closures, así que el ref evita lecturas
  // stale (causa: 2ª re-ordenación que aparentaba no iniciar el drag).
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
    draggingIdRef.current = id;
    setDraggingId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const onPanelDragOver = (e: React.DragEvent, id: TId) => {
    const from = draggingIdRef.current;
    if (!from || from === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const next: DropPosition =
      e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    dropPositionRef.current = next;
    setDragOverId((prev) => (prev === id ? prev : id));
    setDropPosition((prev) => (prev === next ? prev : next));
  };

  const onPanelDragLeave = (e: React.DragEvent, id: TId) => {
    // Solo limpiar si el drag salió del panel completo (no de un hijo)
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragOverId((prev) => (prev === id ? null : prev));
  };

  const onPanelDrop = (e: React.DragEvent, id: TId) => {
    e.preventDefault();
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

// Handle drag-to-reorder consumido por el header de cada panel hijo.
// Se monta en la esquina superior izquierda del propio header del panel
// (NO flotando fuera) para que el affordance viva dentro del contenedor.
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
        'inline-flex h-6 w-6 shrink-0 cursor-grab items-center justify-center rounded text-[color:var(--color-text-faint)] opacity-0 transition-[opacity,color,background-color] duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] active:cursor-grabbing group-hover/panel:opacity-100',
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
  children,
}: {
  id: TId;
  api: PanelOrderApi<TId>;
  label: string;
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
          isDragging && 'scale-[0.995] opacity-60',
        )}
      >
        {/* Drop indicator — barra horizontal primary entre paneles para señalar
            dónde aterriza el panel arrastrado. */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 right-0 z-20 h-[3px] rounded-full bg-[color:var(--color-primary)] shadow-[0_0_0_2px_color-mix(in_oklch,var(--color-primary)_25%,transparent)] transition-opacity duration-100',
            indicateBefore ? 'opacity-100' : 'opacity-0',
          )}
          style={{ top: -6 }}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 right-0 z-20 h-[3px] rounded-full bg-[color:var(--color-primary)] shadow-[0_0_0_2px_color-mix(in_oklch,var(--color-primary)_25%,transparent)] transition-opacity duration-100',
            indicateAfter ? 'opacity-100' : 'opacity-0',
          )}
          style={{ bottom: -6 }}
        />
        {children}
      </div>
    </DragHandleContext.Provider>
  );
}
