'use client';

import { X, Sparkles } from 'lucide-react';
import { useSikuStore } from '../store';
import { SikuChatInterface } from './siku-chat-interface';

export function SikuGlobalWidget() {
  const { isOpen, context, closeGlobalSiku, openGlobalSiku } = useSikuStore();

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => openGlobalSiku()}
          className="fixed bottom-6 right-6 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/30 hover:scale-105 hover:shadow-emerald-500/50 transition-all"
        >
          <Sparkles size={24} />
        </button>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/40 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={closeGlobalSiku}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-[100] w-full max-w-sm transform bg-[color:var(--color-surface)] shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        } flex flex-col border-l border-[color:var(--color-border-soft)]`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md">
              <Sparkles size={16} />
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
          <button
            type="button"
            onClick={closeGlobalSiku}
            className="rounded-full p-2 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Chat Interface */}
        <div className="flex-1 overflow-hidden">
          <SikuChatInterface context={context} mode="global" />
        </div>
      </div>
    </>
  );
}
