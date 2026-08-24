import { generateText, streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { getLlama, LlamaChatSession } from 'node-llama-cpp';
import { PrismaClient } from '@prisma/client';
import { sessionTools } from './tools/session-tools.js';

const prisma = new PrismaClient();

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

/**
 * Función legacy (síncrona / simulada). Se mantiene para endpoints antiguos como /daily.
 */
export async function askSikuWithFallback(messages: any[], systemPrompt?: string): Promise<{ text: string, usage: any, modelUsed: string }> {
  let primaryModelName = 'siku-model-v1';
  let primaryProviderType = 'openai-compatible';
  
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
    const { text, usage } = await generateText({
      model: primaryGpuProvider(primaryModelName) as any,
      system: systemPrompt,
      messages: messages as any,
      maxTokens: 500,
    });
    return { text, usage, modelUsed: primaryModelName };
  } catch (error) {
    console.error("❌ Fallo en GPU principal detectado:", error);
    
    const localContext = await getFallbackModel();
    if (!localContext) {
      return { text: "Lo siento, Siku no está disponible.", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, modelUsed: 'system' };
    }
    const session = new LlamaChatSession({ contextSequence: localContext.getSequence() });
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    const promptText = lastUserMsg ? (typeof lastUserMsg.content === 'string' ? lastUserMsg.content : JSON.stringify(lastUserMsg.content)) : 'Hola';
    const response = await session.prompt(promptText);
    return { text: response, usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }, modelUsed: 'node-llama-cpp' };
  }
}

/**
 * Motor Agéntico de SIKU (Streaming + Tools).
 * Usa streamText del Vercel AI SDK para emitir una respuesta fluida 
 * y permite llamadas a herramientas (session_blocks, medical_escalation).
 */
export async function streamSikuAgent(messages: any[], systemPrompt: string) {
  // Comprobación de Kill Switch
  const ksRow = await prisma.sikuAdminSetting.findUnique({ where: { key: 'kill_switch' } });
  const ksVal = ksRow?.value as { on: boolean } | undefined;
  if (ksVal?.on) {
    throw new Error("SIKU_DISABLED_BY_ADMIN");
  }

  // Configuración del Proveedor (en un entorno real leería de agent_config)
  const apiKey = process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || 'fake-key';
  
  // Asumimos un modelo capaz de usar herramientas (tool calling).
  // Si no hay key, esto fallará y el catch del router lo manejará.
  const provider = createOpenAI({ 
    apiKey,
    // Ejemplo: baseURL para Gemini OpenAI-compatible
    baseURL: process.env.GEMINI_API_KEY ? 'https://generativelanguage.googleapis.com/v1beta/openai/' : undefined
  });

  const modelName = process.env.GEMINI_API_KEY ? 'gemini-1.5-pro' : 'gpt-4o'; // Tier 2+ model for agentic workflow

  return streamText({
    model: provider(modelName) as any,
    system: systemPrompt,
    messages: messages as any,
    tools: sessionTools,
    maxSteps: 3, // Permite que el LLM llame a un tool y luego responda al usuario
    onStepFinish({ toolCalls }) {
      if (toolCalls && toolCalls.length > 0) {
        console.log(`[SIKU Agent] Tools ejecutados:`, toolCalls.map(t => t.toolName));
      }
    }
  });
}
