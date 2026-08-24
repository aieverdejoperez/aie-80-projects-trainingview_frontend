'use client';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/shared/ui/primitives/text';
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  useDeleteSikuConversationMutation,
  useSikuConversationsQuery,
} from '../api/queries/use-siku-conversations';
import { useSikuStore } from '../store';

// Helper for relative time like "hace 2 horas"
function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Ahora mismo';

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `Hace ${diffInMinutes}m`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `Hace ${diffInHours}h`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Ayer';
  if (diffInDays < 7) return `Hace ${diffInDays}d`;

  return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
}

interface SikuConversationListProps {
  onSelect?: () => void;
}

export function SikuConversationList({ onSelect }: SikuConversationListProps = {}) {
  const { data: conversations = [], isLoading, isPaused } = useSikuConversationsQuery();
  const { mutate: deleteConversation } = useDeleteSikuConversationMutation();
  const { activeConversationId, setActiveConversationId, startNewConversation } = useSikuStore();
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

  return (
    <div className="flex flex-col h-full bg-[color:var(--color-surface-muted)] border-r border-[color:var(--color-border-soft)] w-64 flex-shrink-0">
      <div className="p-4 border-b border-[color:var(--color-border-soft)]">
        <button
          type="button"
          className="w-full flex items-center justify-start rounded-md bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)] transition-colors px-3 py-2 text-sm font-semibold text-[color:var(--color-text-strong)]"
          onClick={() => {
            startNewConversation();
            if (onSelect) onSelect();
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nueva conversación
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading && !isPaused ? (
          <div className="p-4 text-center">
            <Text size="sm" className="text-[color:var(--color-text-faint)]">
              Cargando...
            </Text>
          </div>
        ) : isOffline && conversations.length === 0 ? (
          <div className="p-4 text-center">
            <Text size="sm" className="text-[color:var(--color-text-faint)]">
              Modo sin conexión. Inicia un nuevo chat con la GPU local.
            </Text>
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-4 text-center">
            <Text size="sm" className="text-[color:var(--color-text-faint)]">
              No hay conversaciones.
            </Text>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = activeConversationId === conv.id;
            const isConfirming = confirmingDeleteId === conv.id;

            return (
              <button
                type="button"
                key={conv.id}
                className={`group flex w-full items-center justify-between p-2 rounded-lg text-left cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[color:var(--color-surface)] border border-[color:var(--color-border)] shadow-sm'
                    : 'hover:bg-[color:var(--color-surface)]/50 border border-transparent'
                }`}
                onClick={() => {
                  if (confirmingDeleteId) setConfirmingDeleteId(null);
                  setActiveConversationId(conv.id);
                  if (onSelect) onSelect();
                }}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <MessageSquare
                    size={16}
                    className={`flex-shrink-0 ${
                      isActive
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text-faint)]'
                    }`}
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span
                      className={`truncate text-sm font-medium ${
                        isActive
                          ? 'text-[color:var(--color-text-strong)]'
                          : 'text-[color:var(--color-text)]'
                      }`}
                    >
                      {conv.title || 'Nueva conversación'}
                    </span>
                    <span className="text-xs text-[color:var(--color-text-faint)]">
                      {formatRelativeTime(conv.updated_at)}
                    </span>
                  </div>
                </div>

                {isConfirming ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-600 text-white hover:bg-red-700 transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversation(conv.id);
                        if (isActive) startNewConversation();
                        setConfirmingDeleteId(null);
                      }}
                    >
                      Borrar
                    </button>
                    <button
                      type="button"
                      className="px-1 py-0.5 text-[10px] text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text)]"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmingDeleteId(null);
                      }}
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="opacity-0 group-hover:opacity-100 p-1 text-[color:var(--color-text-faint)] hover:text-red-500 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmingDeleteId(conv.id);
                    }}
                    aria-label="Eliminar conversación"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
