'use client';

import type { MLCEngineInterface } from '@mlc-ai/web-llm';
import type { SikuMessage } from '@tv/siku-contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { UseSikuStreamOptions } from './use-siku-stream';

export interface UseLocalSikuStreamResult {
  messages: SikuMessage[];
  streamingText: string;
  isStreaming: boolean;
  error: string | null;
  sendMessage: (text: string) => void;
  getLastTurnId: () => string | null;
  isModelLoading: boolean;
  modelLoadingProgress: string;
}

export interface UseLocalSikuStreamOptions extends UseSikuStreamOptions {
  enabled?: boolean;
}

export function useLocalSikuStream({
  surface,
  activeConversationId,
  initialMessages = [],
  buildContext,
  enabled = false,
}: UseLocalSikuStreamOptions): UseLocalSikuStreamResult {
  const [messages, setMessages] = useState<SikuMessage[]>(initialMessages);
  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // WebLLM State
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [modelLoadingProgress, setModelLoadingProgress] = useState('');
  const engineRef = useRef<MLCEngineInterface | null>(null);

  const messagesRef = useRef<SikuMessage[]>([]);
  messagesRef.current = messages;

  const isStreamingRef = useRef(false);

  // Sync messages
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setMessages(initialMessages);
  }, [activeConversationId]);

  // Init Engine
  useEffect(() => {
    let active = true;
    const initEngine = async () => {
      if (!enabled || engineRef.current || isModelLoading) return;
      setIsModelLoading(true);
      setError(null);

      try {
        const { CreateWebWorkerMLCEngine, hasWebGPU } = await import('@mlc-ai/web-llm');

        const isWebGPUSupported = await hasWebGPU();
        if (!isWebGPUSupported) {
          setError(
            'Tu navegador no soporta WebGPU o está deshabilitado. Si usas Brave, asegúrate de desactivar los escudos (Shields) o bajar la protección de huella digital (fingerprinting).',
          );
          setIsModelLoading(false);
          return;
        }

        const worker = new Worker(new URL('../web-llm/worker.ts', import.meta.url), {
          type: 'module',
        });

        const engine = await CreateWebWorkerMLCEngine(
          worker,
          'Llama-3.2-1B-Instruct-q4f16_1-MLC', // q4f16_1 usa ~600MB en vez de 800MB
          {
            initProgressCallback: (progress) => {
              if (active) setModelLoadingProgress(progress.text);
            },
          },
          {
            // Optimizaciones de RAM (KV Cache) limitando la ventana de contexto
            context_window_size: 2048,
            sliding_window_size: 1024,
          },
        );

        if (active) {
          engineRef.current = engine;
          setIsModelLoading(false);
        }
      } catch (err) {
        if (active) {
          console.error('WebLLM init error:', err);
          const errorMessage = err instanceof Error ? err.message : String(err);
          setError(
            `Error WebGPU: ${errorMessage}. En navegadores como Brave, desactiva la protección estricta (Shields).`,
          );
          setIsModelLoading(false);
        }
      }
    };

    void initEngine();

    return () => {
      active = false;
      // Optionally destroy engine
      if (engineRef.current) {
        engineRef.current.unload().catch(console.error);
        engineRef.current = null;
      }
    };
  }, [enabled]);

  const runTurn = useCallback(
    async (history: SikuMessage[]): Promise<void> => {
      if (!engineRef.current) {
        setError('El modelo aún no está cargado.');
        return;
      }

      setIsStreaming(true);
      isStreamingRef.current = true;
      setStreamingText('');
      setError(null);

      try {
        // Map Siku messages to OpenAI format required by WebLLM
        const openaiMessages = history.map((m) => {
          // Flatten text content for simplicity in local mode
          let text = '';
          if (typeof m.content === 'string') {
            text = m.content;
          } else if (Array.isArray(m.content)) {
            text = m.content
              .filter((c) => c.type === 'text')
              .map((c) => (c as { text: string }).text)
              .join('\n');
          }
          return {
            role: m.role as 'user' | 'assistant' | 'system',
            content: text,
          };
        });

        // Add system prompt
        const systemPrompt = `Eres SIKU, un asistente de entrenamiento impulsado localmente. Responde siempre en español. Contexto: ${surface}`;
        openaiMessages.unshift({ role: 'system', content: systemPrompt });

        const chunks = await engineRef.current.chat.completions.create({
          messages: openaiMessages,
          stream: true,
          temperature: 0.7,
        });

        let assistantText = '';
        for await (const chunk of chunks) {
          const delta = chunk.choices[0]?.delta.content || '';
          if (delta) {
            assistantText += delta;
            setStreamingText((prev) => prev + delta);
          }
        }

        setStreamingText('');

        if (assistantText) {
          const assistantMessage: SikuMessage = {
            role: 'assistant',
            content: [{ type: 'text', text: assistantText }],
          };
          setMessages([...history, assistantMessage]);
        }
      } catch (err) {
        console.error(err);
        setError('Hubo un error al generar la respuesta en local.');
      } finally {
        setIsStreaming(false);
        isStreamingRef.current = false;
      }
    },
    [surface],
  );

  const sendMessage = useCallback(
    (text: string) => {
      if (isStreamingRef.current) return;
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMessage: SikuMessage = { role: 'user', content: trimmed };
      const history = [...messagesRef.current, userMessage];
      setMessages(history);
      void runTurn(history);
    },
    [runTurn],
  );

  const getLastTurnId = useCallback(() => null, []);

  return {
    messages,
    streamingText,
    isStreaming,
    error,
    sendMessage,
    getLastTurnId,
    isModelLoading,
    modelLoadingProgress,
  };
}
