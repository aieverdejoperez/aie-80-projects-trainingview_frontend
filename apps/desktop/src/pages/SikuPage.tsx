import { invoke } from '@tauri-apps/api/core';
import { useState } from 'react';

interface SikuChatResponse {
  reply: string;
  conversationId: string;
  messageId: string;
}

export function SikuPage() {
  const [input, setInput] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();

  const send = async () => {
    if (!input.trim()) return;
    setLoading(true);
    try {
      const result = await invoke<SikuChatResponse>('siku_chat', {
        message: input,
        conversationId: conversationId ?? null,
      });
      setResponse(result.reply);
      setConversationId(result.conversationId);
      setInput('');
    } catch (e) {
      setResponse(`Error: ${e}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send();
  };

  return (
    <div>
      <h1>SIKU — Asistente offline</h1>
      <div
        style={{
          marginBottom: 16,
          padding: 16,
          background: '#f8f9fa',
          borderRadius: 8,
          minHeight: 80,
        }}
      >
        {response || 'Haz una pregunta sobre tu entrenamiento…'}
      </div>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={3}
        style={{ width: '100%', padding: 8, marginBottom: 8 }}
        placeholder="¿Cómo debería estructurar mi semana de entrenamiento? (Ctrl+Enter para enviar)"
      />
      <button type="button" onClick={send} disabled={loading}>
        {loading ? 'Pensando…' : 'Enviar'}
      </button>
    </div>
  );
}
