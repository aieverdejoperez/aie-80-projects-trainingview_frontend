'use client';

import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { useNavLayoutStore } from '@/lib/nav/layout-store';
import { BrandLogo } from '@/shared/ui/primitives/brand-logo';
import { cn } from '@/shared/utils/cn';
import { BarChart3, ChevronLeft, Settings, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import type { SikuContext } from '../store';
import { useSikuStore } from '../store';
import { SikuAdminConfig } from './siku-admin-config';
import { SikuAdminDashboard } from './siku-admin-dashboard';
import { SikuChatInterface } from './siku-chat-interface';
import { SikuConversationList } from './siku-conversation-list';

export function SikuGlobalWidget() {
  const { isOpen, context, closeGlobalSiku, openGlobalSiku, activeConversationId } = useSikuStore();
  const pathname = usePathname();
  const [showMobileList, setShowMobileList] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'config' | 'dashboard'>('chat');

  const hasSubNav = useNavLayoutStore((s) => s.hasSubNav);
  const setIsSikuActive = useNavLayoutStore((s) => s.setIsSikuActive);

  const isHidden = pathname?.includes('/plan') || pathname?.includes('/sessions/editor');

  useEffect(() => {
    if (isHidden) {
      setIsSikuActive(false);
      return;
    }
    setIsSikuActive(true);
    return () => setIsSikuActive(false);
  }, [isHidden, setIsSikuActive]);

  // Enriquecer el contexto del store con los campos obligatorios del backend
  // (userId, sport, currentRoute) que el widget global no conocía hasta ahora.
  const enrichedContext = useMemo<SikuContext>(() => {
    const token = getAccessToken();
    const userId = token ? (getAccessTokenUserId(token) ?? 'unknown') : 'unknown';
    return {
      ...context,
      userId,
      sport: (context.sport as string) || 'running',
      currentRoute: pathname ?? '',
    };
  }, [context, pathname]);

  // Ocultar si estamos en una ruta que ya tiene su propio SIKU widget especializado
  // (evita duplicación del botón flotante en /plan o conflictos en /sessions/editor)
  if (isHidden) return null;

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => openGlobalSiku()}
          className={cn(
            'fixed right-4 sm:right-6 md:bottom-6 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--color-surface)] border border-[color:var(--color-border)] shadow-[var(--shadow-cta)] hover:scale-105 transition-all',
            hasSubNav
              ? 'bottom-[calc(140px+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(88px+env(safe-area-inset-bottom))]',
          )}
        >
          <BrandLogo aria-label="Abrir SIKU" className="h-7 w-7" />
        </button>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] bg-[color:var(--color-text-strong)]/20 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={closeGlobalSiku}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-[100] w-full max-w-sm md:max-w-3xl transform bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        } flex flex-col md:flex-row border-l border-[color:var(--color-border-soft)]`}
      >
        {activeTab === 'chat' ? (
          <>
            {/* Left Column (Conversation List) */}
            <div
              className={`w-full md:w-64 border-r border-[color:var(--color-border-soft)] flex-shrink-0 bg-[color:var(--color-surface-muted)] flex flex-col ${
                !showMobileList && activeConversationId ? 'hidden md:flex' : 'flex'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] p-4 md:hidden">
                <h2 className="font-extrabold text-[color:var(--color-text-strong)] text-sm">
                  Conversaciones
                </h2>
                <button
                  type="button"
                  onClick={closeGlobalSiku}
                  className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <SikuConversationList onSelect={() => setShowMobileList(false)} />
              </div>
            </div>

            {/* Right Column (Chat) */}
            <div
              className={`flex-1 flex flex-col min-w-0 ${
                showMobileList ? 'hidden md:flex' : 'flex'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] p-4">
                <div className="flex items-center gap-3">
                  <button
                    className="md:hidden p-2 -ml-2 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
                    onClick={() => setShowMobileList(true)}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
                    <BrandLogo className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-[color:var(--color-text-strong)] text-sm">
                      SIKU Assistant
                    </h2>
                    <p className="text-3xs font-semibold text-[color:var(--color-text-faint)] uppercase tracking-wide">
                      GLOBAL AI
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('dashboard')}
                    className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
                    title="Métricas"
                  >
                    <BarChart3 size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('config')}
                    className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
                    title="Configuración"
                  >
                    <Settings size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={closeGlobalSiku}
                    className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Chat Interface */}
              <div className="flex-1 overflow-hidden">
                <SikuChatInterface context={enrichedContext} mode="global" />
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col w-full h-full">
            <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] p-4">
              <div className="flex items-center gap-3">
                <button
                  className="p-2 -ml-2 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
                  onClick={() => setActiveTab('chat')}
                >
                  <ChevronLeft size={20} />
                </button>
                <h2 className="font-extrabold text-[color:var(--color-text-strong)] text-sm">
                  {activeTab === 'config' ? 'Configuración del Agente' : 'Dashboard SIKU'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeGlobalSiku}
                className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'config' ? <SikuAdminConfig /> : <SikuAdminDashboard />}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
