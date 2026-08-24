import { generateText, streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { getLlama, LlamaChatSession } from 'node-llama-cpp';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Variable global para cargar el modelo local (fallback) de forma perezosa
let llamaInstance: any = null;
let fallbackModel: any = null;
let context: any = null;

async function getFallbackModel() {
  if (!fallbackModel) {
    console.log("⚠️ Inicializando node-llama-cpp (Fallback de CPU)...");
    llamaInstance = await getLlama();
    try {
      fallbackModel = await llamaInstance.loadModel({
        modelPath: process.env.FALLBACK_MODEL_PATH || "./models/llama-fallback.gguf"
      });
      context = await fallbackModel.createContext();
    } catch (e) {
      console.warn("⚠️ No se encontró el archivo del modelo local. El fallback fallará si se invoca.");
    }
  }
  return context;
}

export async function askSikuWithFallback(messages: any[], systemPrompt?: string): Promise<{ text: string, usage: any, modelUsed: string }> {
  // --- A. Kill Switch Check ---
  try {
    const ksRow = await prisma.sikuAdminSetting.findUnique({ where: { key: 'kill_switch' } });
    const ksVal = ksRow?.value as { on: boolean } | undefined;
    if (ksVal?.on) {
      console.log("🛑 SIKU está desactivado globalmente (Kill Switch ON)");
      return { text: "Siku está desactivado temporalmente por mantenimiento.", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, modelUsed: 'system' };
    }
  } catch (e) {
    console.warn("⚠️ Error verificando Kill Switch, continuando (fail-open)", e);
  }

  // --- B. Agent Config Fetch ---
  let primaryModelName = 'siku-model-v1';
  let primaryProviderType = 'openai-compatible';
  
  try {
    const cfgRow = await prisma.sikuAdminSetting.findUnique({ where: { key: 'agent_config' } });
    const cfgVal = cfgRow?.value as any;
    
    // Si la cascada (waterfall) está definida, usamos el primer paso
    if (cfgVal?.models_pipeline && cfgVal.models_pipeline.length > 0) {
      primaryModelName = cfgVal.models_pipeline[0].model;
      primaryProviderType = cfgVal.models_pipeline[0].provider || 'openai-compatible';
    } else if (cfgVal?.llm_primary?.model) {
      // Configuración plana antigua de admin
      primaryModelName = cfgVal.llm_primary.model;
      primaryProviderType = cfgVal.llm_primary.provider || 'openai-compatible';
    }
  } catch (e) {
    console.warn("⚠️ Error leyendo Agent Config, usando fallbacks de entorno", e);
  }

  // --- C. Proveedor GPU Dinámico ---
  let apiKey = process.env.GPU_API_KEY || 'fake-key';
  let baseURL = process.env.GPU_BASE_URL || 'http://localhost:8000/v1';

  if (primaryProviderType === 'nvidia') {
    baseURL = 'https://integrate.api.nvidia.com/v1';
    apiKey = process.env.NVIDIA_API_KEY || apiKey;
  } else if (primaryProviderType === 'gemini') {
    baseURL = 'https://generativelanguage.googleapis.com/v1beta/openai/';
    apiKey = process.env.GEMINI_API_KEY || apiKey;
  }

  const primaryGpuProvider = createOpenAI({ apiKey, baseURL });

  try {
    // 1. Intento principal con la GPU
    console.log(`Intentando inferencia en GPU principal (${primaryProviderType} -> ${primaryModelName})...`);
    const { text, usage } = await generateText({
      model: primaryGpuProvider(primaryModelName) as any,
      system: systemPrompt,
      messages: messages as any,
      maxTokens: 500,
      abortSignal: AbortSignal.timeout(5000), // Si la GPU tarda más de 5s, asumimos caída
    });
    return { text, usage, modelUsed: primaryModelName };
  } catch (error) {
    console.error("❌ Fallo en GPU principal detectado:", error);
    console.log("🔄 Activando Fallback Engine (node-llama-cpp)...");
    
    // 2. Fallback a node-llama-cpp (CPU / Gráfica local del servidor)
    const localContext = await getFallbackModel();
    if (!localContext) {
      return { text: "Lo siento, Siku no está disponible en este momento. La GPU principal falló y el modelo de contingencia no está instalado.", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, modelUsed: 'system' };
    }

    const session = new LlamaChatSession({
      contextSequence: localContext.getSequence()
    });

    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    const promptText = lastUserMsg ? (typeof lastUserMsg.content === 'string' ? lastUserMsg.content : JSON.stringify(lastUserMsg.content)) : 'Hola';

    const response = await session.prompt(promptText);
    return { text: response, usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, modelUsed: 'node-llama-cpp' };
  }
}
