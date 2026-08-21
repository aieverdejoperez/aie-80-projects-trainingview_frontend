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
  stop: () => void;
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
    const active = true;
    const initEngine = async () => {
      if (!enabled || engineRef.current || isModelLoading) return;
      setIsModelLoading(true);
      setError(null);

      try {
        const { CreateMLCEngine } = await import('@mlc-ai/web-llm');

        const isWebGPUSupported = !!(navigator as unknown as { gpu?: unknown }).gpu;
        if (!isWebGPUSupported) {
          setError(
            'Tu navegador no soporta WebGPU o está deshabilitado. Si usas Brave, asegúrate de desactivar los escudos (Shields) o bajar la protección de huella digital (fingerprinting).',
          );
          setIsModelLoading(false);
          return;
        }

        const maxBufferSize =
          ((navigator as any).gpu &&
            (await (navigator as any).gpu.requestAdapter())?.limits?.maxBufferSize) ||
          0;

        let modelId = 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
        let contextWindow = 2048;
        let prefillChunk = 2048;

        // Si es un dispositivo con buffer limitado (menos de 1GB), usamos Tier 2
        if (maxBufferSize > 0 && maxBufferSize < 1073741824) {
          modelId = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
          contextWindow = 1024;
          prefillChunk = 512; // Evita picos de RAM al iniciar
        } else {
        }

        const engine = await CreateMLCEngine(
          modelId,
          {
            initProgressCallback: (progress) => {
              if (active) setModelLoadingProgress(progress.text);
            },
          },
          {
            context_window_size: contextWindow,
            // @ts-expect-error - prefill_chunk_size is supported by WebLLM at runtime but missing from type defs
            prefill_chunk_size: prefillChunk,
            sliding_window_size: -1,
          },
        );

        if (active) {
          engineRef.current = engine;
          setIsModelLoading(false);
        } else {
          // Si el componente se desmontó por completo antes de terminar
          engine.unload().catch(console.error);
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
      // NOTA: NO hacemos engine.unload() aquí.
      // Queremos que el motor sobreviva en VRAM si el usuario alterna temporalmente a Modo En Línea.
    };
  }, [enabled]);

  // Limpieza global al desmontar el componente por completo
  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.unload().catch(console.error);
        engineRef.current = null;
      }
    };
  }, []);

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
              .filter((c: any) => c.type === 'text')
              .map((c: any) => (c as { text: string }).text)
              .join('\n');
          }
          return {
            role: m.role as 'user' | 'assistant' | 'system',
            content: text,
          };
        });

        // Add system prompt
        // SDD Protocol: Simplificar al máximo la carga cognitiva para modelos <= 1B
        const systemPrompt = `Eres Siku. Eres un asistente de entrenamiento. Responde de forma muy breve, directa y SIEMPRE en español. Contexto: ${surface}`;
        openaiMessages.unshift({ role: 'system', content: systemPrompt });

        // Kill Switch check
        const SIKU_SERVICE_URL =
          process.env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          try {
            const statusRes = await fetch(`${SIKU_SERVICE_URL}/api/siku/status`);
            const statusData = await statusRes.json();
            if (!statusData.enabled) {
              throw new Error(statusData.message || 'SIKU desactivado');
            }
          } catch (e: any) {
            if (e.message && e.message.includes('desactivado')) throw e;
            // Si hay error de red ignoramos el check (fallback de verdad)
          }
        }

        const chunks = await engineRef.current.chat.completions.create({
          messages: openaiMessages,
          stream: true,
          // SDD Protocol: Bajar temperatura a 0.2 para evitar alucinaciones en modelos cuantizados
          temperature: 0.2,
        });

        let assistantText = '';
        let inputTokens = 0;
        let outputTokens = 0;
        for await (const chunk of chunks) {
          const delta = chunk.choices[0]?.delta.content || '';
          if (chunk.usage) {
            inputTokens = chunk.usage.prompt_tokens;
            outputTokens = chunk.usage.completion_tokens;
          }
          if (delta) {
            assistantText += delta;
            setStreamingText((prev) => prev + delta);
          }
        }

        setStreamingText('');

        if (assistantText && isStreamingRef.current) {
          const turnId = crypto.randomUUID();
          const assistantMessage: SikuMessage = {
            id: turnId,
            role: 'assistant',
            content: [{ type: 'text', text: assistantText }],
          };
          setMessages([...history, assistantMessage]);

          // Enviar telemetría al backend
          const userPrompt = openaiMessages[openaiMessages.length - 1]?.content || '';
          if (typeof navigator !== 'undefined' && navigator.onLine) {
            fetch(`${SIKU_SERVICE_URL}/api/siku/log`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                turnId,
                userPrompt,
                sikuResponse: assistantText,
                modelUsed: 'WebGPU-Local',
                surfaceContext: surface,
                inputTokens,
                outputTokens,
              }),
            }).catch(console.error);
          }
        }
      } catch (err) {
        if (!isStreamingRef.current) {
          return;
        }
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

  const stop = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.interruptGenerate();
    }

    setStreamingText((currentStreamingText) => {
      if (currentStreamingText) {
        const partialMessage: SikuMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: currentStreamingText + ' [Detenido por el usuario]',
        };
        setMessages((prev) => [...prev, partialMessage]);
      }
      return '';
    });

    setIsStreaming(false);
    isStreamingRef.current = false;
  }, []);

  return {
    messages,
    streamingText,
    isStreaming,
    error,
    sendMessage,
    stop,
    getLastTurnId,
    isModelLoading,
    modelLoadingProgress,
  };
}
