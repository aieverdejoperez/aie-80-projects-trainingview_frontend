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

// Singleton global para evitar recargar el modelo desde 0 cada vez que se abre la pestaña
let globalEngine: MLCEngineInterface | null = null;
let isInitializingGlobal = false;

// Gestión de inactividad (TTL) para liberar VRAM tras 5 minutos sin uso
let lastActivityTimestamp = Date.now();
let inactivityTimer: ReturnType<typeof setInterval> | null = null;
const INACTIVITY_LIMIT_MS = 5 * 60 * 1000;

function resetInactivityTimer() {
  lastActivityTimestamp = Date.now();
  if (typeof window === 'undefined') return;
  if (!inactivityTimer) {
    inactivityTimer = setInterval(() => {
      if (Date.now() - lastActivityTimestamp > INACTIVITY_LIMIT_MS) {
        if (globalEngine) {
          globalEngine.unload().catch(console.error);
          globalEngine = null;
        }
        if (inactivityTimer) {
          clearInterval(inactivityTimer);
          inactivityTimer = null;
        }
      }
    }, 60000);
  }
}

const ALLOWED_MODELS = ['Llama-3.2-1B-Instruct-q4f16_1-MLC', 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC'];

async function cleanupOldModels() {
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    for (const key of keys) {
      if (key.startsWith('webllm/model/')) {
        const isAllowed = ALLOWED_MODELS.some((m) => key.includes(m));
        if (!isAllowed) {
          await caches.delete(key);
        }
      }
    }
  } catch (err) {
    console.error('Error limpiando cachés antiguas de WebLLM:', err);
  }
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

  const messagesRef = useRef<SikuMessage[]>([]);
  messagesRef.current = messages;

  const isStreamingRef = useRef(false);

  // Sync messages
  // Load from localStorage on mount/conversation change (prioritizes local state)
  useEffect(() => {
    if (!activeConversationId || typeof window === 'undefined') {
      setMessages(initialMessages);
      return;
    }
    const key = `siku_local_msg_${activeConversationId}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        // If there's local history, we use it
        setMessages(JSON.parse(stored));
      } else {
        setMessages(initialMessages);
      }
    } catch (e) {
      console.error('Failed to parse local chat history', e);
      setMessages(initialMessages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversationId]);

  useEffect(() => {
    messagesRef.current = messages;
    if (activeConversationId && typeof window !== 'undefined') {
      const key = `siku_local_msg_${activeConversationId}`;
      if (messages.length > 0) {
        localStorage.setItem(key, JSON.stringify(messages));
      }
    }
  }, [messages, activeConversationId]);

  // Init Engine
  useEffect(() => {
    let active = true;

    const initEngine = async () => {
      if (!enabled) return;
      resetInactivityTimer();

      if (globalEngine) {
        setIsModelLoading(false);
        return;
      }
      if (isInitializingGlobal) {
        setIsModelLoading(true);
        return;
      }

      setIsModelLoading(true);
      isInitializingGlobal = true;

      // GC en background
      void cleanupOldModels();

      try {
        const { CreateMLCEngine } = await import('@mlc-ai/web-llm');

        const isWebGPUSupported =
          typeof navigator !== 'undefined' && (navigator as any).gpu !== undefined;

        if (!isWebGPUSupported) {
          setError(
            'Tu navegador no soporta WebGPU o está deshabilitado. Si usas Brave, asegúrate de desactivar los escudos (Shields) o bajar la protección de huella digital (fingerprinting).',
          );
          setIsModelLoading(false);
          isInitializingGlobal = false;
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
        }

        const engine = await CreateMLCEngine(
          modelId,
          {
            initProgressCallback: (progress) => {
              if (active) {
                let text = progress.text;
                if (text.includes('Loading model from cache')) {
                  text = text.replace(
                    /Loading model from cache/g,
                    'Cargando modelo desde caché local',
                  );
                }
                if (text.includes('Fetching param')) {
                  text = text.replace(/Fetching param/g, 'Descargando modelo de internet');
                }
                if (text.includes('Finish loading')) {
                  text = 'Modelo cargado en memoria.';
                }
                setModelLoadingProgress(text);
              }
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
          globalEngine = engine;
          setIsModelLoading(false);
        } else {
          globalEngine = engine;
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
      } finally {
        isInitializingGlobal = false;
      }
    };

    void initEngine();

    return () => {
      active = false;
    };
  }, [enabled]);

  const runTurn = useCallback(
    async (history: SikuMessage[]): Promise<void> => {
      resetInactivityTimer();

      if (!globalEngine) {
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

        const chunks = await globalEngine.chat.completions.create({
          messages: openaiMessages,
          stream: true,
          // SDD Protocol: Bajar temperatura a 0.2 para evitar alucinaciones en modelos cuantizados
          temperature: 0.2,
        });

        let assistantText = '';
        let inputTokens = 0;
        let outputTokens = 0;
        let lastUpdateTime = Date.now();

        for await (const chunk of chunks) {
          const delta = chunk.choices[0]?.delta.content || '';
          if (chunk.usage) {
            inputTokens = chunk.usage.prompt_tokens;
            outputTokens = chunk.usage.completion_tokens;
          }
          if (delta) {
            assistantText += delta;
            
            // Throttle UI updates to ~50ms (20fps) to avoid React Virtual DOM blocking
            const now = Date.now();
            if (now - lastUpdateTime > 50) {
              setStreamingText(assistantText);
              lastUpdateTime = now;
            }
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
    if (globalEngine) {
      globalEngine.interruptGenerate();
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
