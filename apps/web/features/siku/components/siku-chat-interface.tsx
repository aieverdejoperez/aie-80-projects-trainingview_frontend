'use client';

import type React from 'react';
import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { SikuContext } from '../store';

interface SikuChatInterfaceProps {
  context: SikuContext;
  mode: 'global' | 'inline';
}

export function SikuChatInterface({ context, mode }: SikuChatInterfaceProps) {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content: `Hola, soy SIKU. ¿En qué te ayudo hoy? (Contexto: ${context.surface})`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: 'user', content: input }]);
    setInput('');
    setIsGenerating(true);

    // Simulate SIKU processing for now
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Aquí tienes mi respuesta simulada desde la nueva arquitectura genérica.',
        },
      ]);
      setIsGenerating(false);
    }, 1500);
  };

  return (
    <div
      className={`flex flex-col h-full bg-[color:var(--color-surface)] overflow-hidden ${
        mode === 'global' ? '' : 'rounded-2xl border border-[color:var(--color-border-soft)]'
      }`}
    >
      {/* Header if inline, global widget might have its own header */}
      {mode === 'inline' && (
        <div className="flex items-center gap-2 p-4 border-b border-[color:var(--color-border-soft)]">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md">
            <Sparkles size={16} />
          </div>
          <h3 className="font-extrabold text-[color:var(--color-text-strong)]">SIKU Assistant</h3>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`rounded-2xl px-4 py-2.5 max-w-[85%] text-sm ${
                m.role === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-sm'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] rounded-tl-sm shadow-sm'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)] border border-[color:var(--color-border-soft)] text-sm shadow-sm flex items-center gap-2">
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce" />
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 pt-2 border-t border-[color:var(--color-border-soft)]">
        <form onSubmit={handleSend} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregúntale a SIKU..."
            className="w-full rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3 pr-12 text-sm text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-inner"
            disabled={isGenerating}
          />
          <button
            type="submit"
            disabled={isGenerating || !input.trim()}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-emerald-500 text-slate-950 rounded-full hover:bg-emerald-400 disabled:opacity-50 transition-colors"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
