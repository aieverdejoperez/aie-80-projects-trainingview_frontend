'use client';

import type React from 'react';
import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { SikuContext } from '../store';
import { useSikuStream } from '../api/queries/use-siku-stream';
import { executeFrontendTool } from '../tool-bridge';
import { useRouter } from 'next/navigation';

interface SikuChatInterfaceProps {
  context: SikuContext;
  mode: 'global' | 'inline';
}

const renderContent = (content: any) => {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((c, i) => {
      if (c.type === 'text') return <div key={i} className="whitespace-pre-wrap">{c.text}</div>;
      if (c.type === 'tool_use') return <div key={i} className="italic text-xs opacity-50 mt-1">[Ejecutando: {c.name}...]</div>;
      return null;
    });
  }
  return null;
};

export function SikuChatInterface({ context, mode }: SikuChatInterfaceProps) {
  const router = useRouter();
  const [input, setInput] = useState('');

  const { messages, streamingText, isStreaming, error, sendMessage } = useSikuStream({
    surface: context.surface as any,
    buildContext: () => context as any,
    onFrontendTool: async (event) => {
      return executeFrontendTool(event, {
        setSelectedNode: () => {},
        applyGeneratedBlocks: () => {},
        requestApplyConfirmation: async () => false,
        navigate: (path) => router.push(path),
        openInfoModal: async () => { return true; },
      });
    },
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage(input);
    setInput('');
  };

  const displayMessages = messages.length > 0 ? messages : [
    { role: 'assistant', content: `Hola, soy SIKU. ¿En qué te ayudo hoy? (Contexto: ${context.surface})` }
  ];

  return (
    <div
      className={`flex flex-col h-full bg-[color:var(--color-surface)] overflow-hidden ${
        mode === 'global' ? '' : 'rounded-2xl border border-[color:var(--color-border-soft)]'
      }`}
    >
      {mode === 'inline' && (
        <div className="flex items-center gap-2 p-4 border-b border-[color:var(--color-border-soft)]">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md">
            <Sparkles size={16} />
          </div>
          <h3 className="font-extrabold text-[color:var(--color-text-strong)]">SIKU Assistant</h3>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {displayMessages.filter((m: any) => m.role !== 'tool').map((m: any, i: number) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`rounded-2xl px-4 py-2.5 max-w-[85%] text-sm ${
                m.role === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-sm'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] rounded-tl-sm shadow-sm'
              }`}
            >
              {renderContent(m.content)}
            </div>
          </div>
        ))}
        
        {isStreaming && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] text-sm shadow-sm flex flex-col gap-2 min-w-[3rem]">
              {streamingText ? (
                <div className="whitespace-pre-wrap">{streamingText}</div>
              ) : (
                <span className="flex gap-1 items-center h-5">
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-bounce" />
                </span>
              )}
            </div>
          </div>
        )}
        
        {error && (
          <div className="flex justify-center my-2">
            <div className="text-xs text-red-500 bg-red-500/10 px-3 py-1.5 rounded-md border border-red-500/20">
              {error}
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
            disabled={isStreaming}
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-emerald-500 text-slate-950 rounded-full hover:bg-emerald-400 disabled:opacity-50 transition-colors"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
