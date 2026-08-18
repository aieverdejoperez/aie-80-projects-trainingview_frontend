'use client';

// CMP-R012.C001-EDITOR-SikuPromptBar — barra de prompt a SIKU al pie del editor.
// Figma 18869:28288: chip lima con la chispa + input de una línea + botón de envío lima
// circular + botón "Abrir Chat". Al enviar, el mensaje entra en el hilo y el panel de
// chat se abre (Figma 18869:31823) para que la respuesta se vea llegar.
//
// Usa `<button>` planos, igual que `siku-chat-panel.tsx`: estos controles no pasan por el
// primitivo `Button` del design system (que exige `eventId` del catálogo tipado).

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { MessageSquare, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';

export function SikuPromptBar() {
  const sendUserMessage = useSessionEditorStore((s) => s.sendUserMessage);
  const isChatOpen = useSessionEditorStore((s) => s.isChatOpen);
  const toggleChat = useSessionEditorStore((s) => s.toggleChat);
  const [text, setText] = useState('');

  const canSend = text.trim().length > 0;

  function openChat() {
    if (!isChatOpen) toggleChat();
  }

  function submit() {
    const value = text.trim();
    if (!value) return;
    sendUserMessage(value);
    setText('');
    openChat();
  }

  return (
    // POR QUÉ ESTE TRATAMIENTO: la barra iba blanca con un borde de 1px DENTRO de una
    // tarjeta blanca, así que se desvanecía justo lo único que da entrada a SIKU. Ahora es
    // una banda con superficie propia (lima suave + borde lima) anclada al pie de la
    // tarjeta: al quedar fuera del área scrolleable no se va nunca de la vista, y el tinte
    // la separa del contenido sin robarle protagonismo a la sesión. El lima aquí es
    // superficie de marca permanente, no un efecto de hover.
    <div
      data-component-id="CMP-R012.C001-EDITOR-SikuPromptBar"
      className="flex shrink-0 items-center gap-2.5 rounded-[12px] border border-[color:var(--color-primary-deep)]/45 bg-[color:var(--color-primary-soft)] p-3"
    >
      <span
        className="flex size-[32px] shrink-0 items-center justify-center rounded-[10px] bg-[color:var(--color-primary)] shadow-2xs"
        aria-hidden
      >
        <Sparkles className="h-[18px] w-[18px] text-[color:var(--color-on-primary)]" />
      </span>

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-3xs font-black uppercase tracking-widest text-[color:var(--color-olive)]">
          SIKU
        </span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={'Pídele un cambio — "hazla más corta", "sube el ritmo"…'}
          aria-label="Pedir un cambio a SIKU"
          className="w-full min-w-0 bg-transparent text-sm font-medium text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-text-muted)]"
        />
      </div>

      <button
        type="button"
        onClick={openChat}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-xs font-extrabold text-[color:var(--color-text-strong)] transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)]"
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden />
        Abrir Chat
      </button>

      <button
        type="button"
        onClick={submit}
        disabled={!canSend}
        title="Enviar a SIKU"
        aria-label="Enviar a SIKU"
        className="flex size-[32px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] transition-opacity duration-150 hover:opacity-90 active:scale-[0.96] disabled:opacity-30"
      >
        <Send className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
