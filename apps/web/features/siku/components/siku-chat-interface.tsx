'use client';

import { Icon } from '@/components/ui/icon';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { BrandLogo } from '@/shared/ui/primitives/brand-logo';
import { Text } from '@/shared/ui/primitives/text';
import type {
  SikuContext as SikuEngineContext,
  SikuMessage,
  SikuSurface,
} from '@tv/siku-contracts';
import { Send, StopCircle } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useLocalSikuStream } from '../api/queries/use-local-siku-stream';
import { useSikuConversationMessagesQuery } from '../api/queries/use-siku-conversations';
import { useSikuStream } from '../api/queries/use-siku-stream';
import { type SikuContext, useSikuStore } from '../store';
import { executeFrontendTool } from '../tool-bridge';

interface SikuChatInterfaceProps {
  context: SikuContext;
  mode: 'global' | 'inline';
}

/**
 * El contenido de un turno: texto plano, o la lista de bloques que devuelve el modelo
 * (texto y llamadas a herramienta). Se tipa con el vocabulario de `@tv/siku` en lugar de
 * con `any` porque de aquí sale lo que se PINTA: un bloque cuya forma cambie tiene que
 * romper al compilar, no en pantalla con un `undefined`.
 */
const renderContent = (content: SikuMessage['content']) => {
  if (typeof content === 'string') {
    return (
      <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 last:[&>p]:mb-0 [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mb-2 [&>ol]:list-decimal [&>ol]:ml-4 [&>ol]:mb-2 [&_strong]:font-bold [&_a]:text-blue-500 [&_a]:underline [&_h1]:font-bold [&_h1]:text-lg [&_h1]:mb-2 [&_h2]:font-bold [&_h2]:text-base [&_h2]:mb-2 [&_h3]:font-bold [&_h3]:text-sm [&_h3]:mb-1 [&_code]:bg-[color:var(--color-surface)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md [&_pre]:bg-[color:var(--color-surface)] [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    );
  }
  if (Array.isArray(content)) {
    return content.map((c, i) => {
      if (c.type === 'text')
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: los bloques del stream vienen sin id propio
            key={i}
            className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 last:[&>p]:mb-0 [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mb-2 [&>ol]:list-decimal [&>ol]:ml-4 [&>ol]:mb-2 [&_strong]:font-bold [&_a]:text-blue-500 [&_a]:underline [&_h1]:font-bold [&_h1]:text-lg [&_h1]:mb-2 [&_h2]:font-bold [&_h2]:text-base [&_h2]:mb-2 [&_h3]:font-bold [&_h3]:text-sm [&_h3]:mb-1 [&_code]:bg-[color:var(--color-surface)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md [&_pre]:bg-[color:var(--color-surface)] [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto"
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{c.text || ''}</ReactMarkdown>
          </div>
        );
      if (c.type === 'tool_use')
        return (
          <div key={i} className="italic text-xs opacity-50 mt-1">
            [Ejecutando: {c.name}...]
          </div>
        );
      return null;
    });
  }
  return null;
};

const ChatMessageItem = memo(
  ({ message }: { message: SikuMessage }) => (
    <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`rounded-2xl px-3 md:px-4 py-2 md:py-2.5 max-w-[90%] md:max-w-[85%] text-[13px] md:text-sm relative group ${
          message.role === 'user'
            ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] rounded-tr-sm'
            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] rounded-tl-sm shadow-sm'
        }`}
      >
        {renderContent(message.content)}
        {message.role === 'assistant' && (
          <div className="absolute -bottom-6 left-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <button
              title="Buena respuesta"
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.onLine) {
                  const serviceUrl = '';
                  fetch(`${serviceUrl}/api/siku/feedback`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      turnId: message.id || 'unknown',
                      feedbackValue: 1,
                    }),
                  }).catch(console.error);
                }
              }}
              className="text-[color:var(--color-text-faint)] hover:text-green-500 bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)] rounded px-1.5 py-0.5 text-[10px]"
            >
              <Icon name="check" size={13} />
            </button>
            <button
              title="Mala respuesta o alucinación"
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.onLine) {
                  const serviceUrl = '';
                  fetch(`${serviceUrl}/api/siku/feedback`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      turnId: message.id || 'unknown',
                      feedbackValue: -1,
                    }),
                  }).catch(console.error);
                }
              }}
              className="text-[color:var(--color-text-faint)] hover:text-red-500 bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)] rounded px-1.5 py-0.5 text-[10px]"
            >
              <Icon name="x" size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  ),
  (prev, next) => prev.message === next.message,
);

export function SikuChatInterface({ context, mode }: SikuChatInterfaceProps) {
  const router = useLocalizedRouter();
  const [input, setInput] = useState('');
  const { activeConversationId, setActiveConversationId } = useSikuStore();

  const [isLocalMode, setIsLocalMode] = useState(false);
  const [isWebGPUSupported, setIsWebGPUSupported] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkGPU() {
      const nav = navigator as unknown as {
        gpu?: { requestAdapter: () => Promise<unknown> };
      };
      if (!nav.gpu) {
        setIsWebGPUSupported(false);
        return;
      }
      try {
        const adapter = await nav.gpu.requestAdapter();
        setIsWebGPUSupported(!!adapter);
        // Si estábamos en local mode pero no hay soporte, volvemos a cloud
        if (!adapter) {
          setIsLocalMode(false);
        }
      } catch {
        setIsWebGPUSupported(false);
        setIsLocalMode(false);
      }
    }
    void checkGPU();
  }, []);

  // El store guarda la superficie como texto libre («coach_assistant», «global_assistant»…).
  // A partir de ahora, el backend acepta perfiles de chat dinámicos, por lo que enviamos
  // la superficie tal cual para que resuelva su System Prompt y Skills desde BD.
  const resolvedSurface: SikuSurface = context.surface as SikuSurface;

  const {
    data: initialMessagesData,
    isLoading: isLoadingMessages,
    isPaused,
  } = useSikuConversationMessagesQuery(activeConversationId);

  const [localGpuFailed, setLocalGpuFailed] = useState(false);

  // Efecto para escuchar desconexiones de red
  useEffect(() => {
    const handleOffline = () => {
      console.log('App is offline. Auto-enabling Local WebGPU mode.');
      if (isWebGPUSupported !== false) {
        setIsLocalMode(true);
      }
    };

    window.addEventListener('offline', handleOffline);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      handleOffline();
    }

    return () => {
      window.removeEventListener('offline', handleOffline);
    };
  }, [isWebGPUSupported]);

  // Efecto para priorizar GPU local si está disponible y es rápida
  useEffect(() => {
    const checkLocalGPU = async () => {
      if (typeof navigator !== 'undefined' && (navigator as unknown as { gpu: any }).gpu) {
        try {
          // 1. ¿Ya tiene algún modelo descargado en caché?
          const { hasModelInCache } = await import('@mlc-ai/web-llm');
          const isLlamaCached = await hasModelInCache('Llama-3.2-1B-Instruct-q4f16_1-MLC');
          const isQwenCached = await hasModelInCache('Qwen2.5-0.5B-Instruct-q4f16_1-MLC');

          if (isLlamaCached || isQwenCached) {
            console.log(
              '📦 Modelo ya instalado en caché detectado. Auto-activando WebGPU sin evaluar hardware.',
            );
            setIsLocalMode(true);
            return; // Nos saltamos el resto de comprobaciones
          }

          // Si estamos offline, no intentamos bajarlo
          if (!navigator.onLine) return;

          // 2. Si no lo tiene instalado, revisamos si el dispositivo es suficientemente potente para auto-descargarlo
          const adapter = await (navigator as unknown as { gpu: any }).gpu.requestAdapter({
            powerPreference: 'high-performance',
          });

          if (adapter && !adapter.isFallbackAdapter) {
            // Evaluamos si es móvil
            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
            let isPowerfulEnough = true;

            if (isMobile) {
              const maxBufferSize = adapter.limits.maxBufferSize || 0;
              if (maxBufferSize <= 256 * 1024 * 1024) {
                isPowerfulEnough = false;
                console.log('📱 Móvil estándar sin caché. Evitando descarga automática de WebLLM.');
              }
            }

            if (isPowerfulEnough) {
              console.log(
                '🚀 Hardware potente detectado. Priorizando descarga WebLLM (Siku Local).',
              );
              setIsLocalMode(true);
            }
          }
        } catch (e) {
          console.warn('GPU check failed', e);
        }
      }
    };
    checkLocalGPU();
  }, []);

  const buildContext = () => {
    const token = getAccessToken();
    const authUserId = (token && getAccessTokenUserId(token)) || null;
    const resolvedUserId = (context.userId as string) || authUserId || 'unknown';
    return {
      surface: resolvedSurface,
      userId: resolvedUserId,
      sport: (context.sport as string) || 'running',
      currentRoute: (context.currentRoute as string) || '',
      // Campos opcionales que pasan si existen en el contexto del store
      ...(context.activePlanningId ? { activePlanningId: context.activePlanningId as string } : {}),
    } as SikuEngineContext;
  };

  const cloudStream = useSikuStream({
    surface: resolvedSurface,
    activeConversationId,
    initialMessages: initialMessagesData || [],
    onConversationIdReceived: setActiveConversationId,
    buildContext,
    onFrontendTool: async (event) => {
      // Esta es la superficie de chat GENERAL: no hay un editor de sesión abierto
      // detrás, así que no hay nodo que seleccionar ni bloques donde escribir. No es un
      // hueco: la superficie que SÍ los cablea es `components/sesiones/siku-chat-panel.tsx`,
      // que pasa el `applyGeneratedBlocks` del store del editor. Y `requestApplyConfirmation`
      // devuelve `false` justo por esto — sin sitio donde aplicar, no se pide confirmar.
      return executeFrontendTool(event, {
        setSelectedNode: () => {
          /* sin editor abierto no hay nodo que seleccionar */
        },
        applyGeneratedBlocks: () => {
          /* sin editor abierto no hay dónde escribirlos */
        },
        requestApplyConfirmation: async () => false,
        navigate: (path) => router.push(path),
        openInfoModal: async () => {
          return true;
        },
      });
    },
  });

  const localStream = useLocalSikuStream({
    surface: resolvedSurface,
    activeConversationId,
    initialMessages: initialMessagesData || [],
    buildContext,
    enabled: isLocalMode,
    onFrontendTool: async () => ({ applied: false }),
  });

  // Efecto para Auto-Fallback a la NUBE: Si la GPU local del usuario falla (ej. bloqueado por Brave Shields)
  useEffect(() => {
    if (localStream.error && isLocalMode && !localGpuFailed) {
      console.warn(
        'SIKU WebLLM Local falló (probablemente bloqueado por el navegador o sin VRAM). Reactivando Cloud API...',
      );
      setLocalGpuFailed(true);
      setIsLocalMode(false);
    }
  }, [localStream.error, isLocalMode, localGpuFailed]);

  const currentStream = isLocalMode ? localStream : cloudStream;
  const { messages, streamingText, isStreaming, error, sendMessage, stop } = currentStream;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming || (isLocalMode && localStream.isModelLoading)) return;

    // Si estamos en la nube pero ya hubo un error previo crítico,
    // y el usuario insiste, forzamos el modo local preventivamente
    if (!isLocalMode && cloudStream.error) {
      setIsLocalMode(true);
      setTimeout(() => {
        localStream.sendMessage(input);
      }, 100);
    } else {
      sendMessage(input);
    }

    setInput('');
  };

  // Efecto para Auto-Fallback: Si la nube falla, cambiamos a local
  // y WebLLM empezará a cargar en background.
  useEffect(() => {
    if (cloudStream.error && !isLocalMode) {
      console.warn('SIKU API Cloud falló. Activando fallback WebGPU local automáticamente...');
      setIsLocalMode(true);
    }
  }, [cloudStream.error, isLocalMode]);

  const displayMessages =
    messages.length > 0
      ? messages
      : [
          {
            role: 'assistant',
            content: `Hola, soy SIKU. ¿En qué te ayudo hoy? (Contexto: ${context.surface})`,
          } as SikuMessage,
        ];

  return (
    <div
      className={`flex flex-col h-full bg-[color:var(--color-surface)] overflow-hidden ${
        mode === 'global' ? '' : 'rounded-2xl border border-[color:var(--color-border-soft)]'
      }`}
    >
      {mode === 'inline' && (
        <div className="flex items-center justify-between p-4 border-b border-[color:var(--color-border-soft)]">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
              <BrandLogo className="h-6 w-6" />
            </div>
            <h3 className="font-extrabold text-[color:var(--color-text-strong)]">SIKU Assistant</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!localGpuFailed) setIsLocalMode(!isLocalMode);
            }}
            disabled={localGpuFailed}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
              localGpuFailed
                ? 'bg-red-500/10 text-red-500 border-red-500/20 cursor-not-allowed opacity-50'
                : isLocalMode
                  ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)] border-[color:var(--color-border-soft)] hover:text-[color:var(--color-text-strong)]'
            }`}
          >
            {localGpuFailed
              ? 'Modo Sin Conexión No Disponible'
              : isLocalMode
                ? 'Modo Sin Conexión'
                : 'Modo En Línea'}
          </button>
        </div>
      )}

      {mode === 'global' && (
        <div className="flex justify-end p-1.5 md:p-2 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
          <button
            type="button"
            onClick={() => setIsLocalMode(!isLocalMode)}
            disabled={isWebGPUSupported === false}
            title={
              isWebGPUSupported === false ? 'Tu navegador no soporta WebGPU o está bloqueado' : ''
            }
            className={`text-[10px] md:text-xs px-2 md:px-2.5 py-0.5 md:py-1 rounded-full border transition-colors ${
              isLocalMode
                ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)] border-[color:var(--color-border-soft)] hover:text-[color:var(--color-text-strong)]'
            } ${isWebGPUSupported === false ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isLocalMode ? 'Modo Sin Conexión' : 'Modo En Línea'}
          </button>
        </div>
      )}

      {isLocalMode && localStream.isModelLoading && (
        <div className="bg-blue-500/10 p-2 border-b border-blue-500/20">
          <div className="text-xs text-blue-500 text-center animate-pulse">
            {localStream.modelLoadingProgress || 'Cargando modelo local en WebGPU...'}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4">
        {isLocalMode && !localStream.isModelLoading && (
          <div className="flex justify-center mb-1">
            <div className="bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)] text-[color:var(--color-text-faint)] text-[10px] md:text-[11px] px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-center max-w-[95%] md:max-w-[90%] shadow-sm leading-tight">
              Siku está operando mediante procesamiento local. Las respuestas pueden presentar una
              menor precisión.
            </div>
          </div>
        )}

        {isLoadingMessages && !isPaused ? (
          <div className="flex items-center justify-center h-full">
            <Text size="sm" className="text-[color:var(--color-text-faint)]">
              Cargando mensajes...
            </Text>
          </div>
        ) : (
          displayMessages
            .filter((m) => m.role !== 'tool')
            // biome-ignore lint/suspicious/noArrayIndexKey: fallback
            .map((m, i) => <ChatMessageItem key={m.id || i} message={m} />)
        )}

        {isStreaming && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-sm px-3 md:px-4 py-2 md:py-3 bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] text-[13px] md:text-sm shadow-sm flex flex-col gap-2 min-w-[3rem]">
              {streamingText ? (
                <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 last:[&>p]:mb-0 [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mb-2 [&>ol]:list-decimal [&>ol]:ml-4 [&>ol]:mb-2 [&_strong]:font-bold [&_a]:text-blue-500 [&_a]:underline [&_h1]:font-bold [&_h1]:text-lg [&_h1]:mb-2 [&_h2]:font-bold [&_h2]:text-base [&_h2]:mb-2 [&_h3]:font-bold [&_h3]:text-sm [&_h3]:mb-1 [&_code]:bg-[color:var(--color-surface)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md [&_pre]:bg-[color:var(--color-surface)] [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingText}</ReactMarkdown>
                </div>
              ) : (
                <span className="flex gap-1 items-center h-4 md:h-5">
                  <span className="h-1.5 w-1.5 bg-[color:var(--color-text-faint)] rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 bg-[color:var(--color-text-faint)] rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 bg-[color:var(--color-text-faint)] rounded-full animate-bounce" />
                </span>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center my-1 md:my-2">
            <div className="text-xs text-red-500 bg-red-500/10 px-3 py-1.5 rounded-md border border-red-500/20">
              {error}
            </div>
          </div>
        )}
      </div>

      <div className="p-3 md:p-4 pt-2 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
        <form onSubmit={handleSend} className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregúntale a SIKU..."
            className="w-full rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 md:px-4 py-2 md:py-3 pr-10 md:pr-12 text-[13px] md:text-sm text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none focus:border-[color:var(--color-label)] shadow-inner transition-colors"
            disabled={isStreaming}
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              className="absolute right-1.5 p-1.5 md:p-2 bg-red-500 text-white rounded-full hover:brightness-95 transition-all"
              title="Detener generación"
            >
              <StopCircle size={14} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="absolute right-1.5 p-1.5 md:p-2 bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] rounded-full hover:brightness-95 disabled:opacity-50 transition-all"
            >
              <Send size={14} />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
