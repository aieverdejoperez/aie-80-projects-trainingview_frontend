import { generateText, streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { getLlama, LlamaChatSession } from 'node-llama-cpp';

// Simulamos que la GPU principal se accede a través de una API (tipo OpenAI, vLLM, Ollama remoto)
const primaryGpuProvider = createOpenAI({
  apiKey: process.env.GPU_API_KEY || 'fake-key',
  baseURL: process.env.GPU_BASE_URL || 'http://localhost:8000/v1' // IP de la GPU principal
});

// Variable global para cargar el modelo local (fallback) de forma perezosa
let llamaInstance: any = null;
let fallbackModel: any = null;
let context: any = null;

async function getFallbackModel() {
  if (!fallbackModel) {
    console.log("⚠️ Inicializando node-llama-cpp (Fallback de CPU)...");
    llamaInstance = await getLlama();
    // En producción esto debería apuntar a un modelo GGUF descargado (ej. Llama-3-8B-Q4_K_M.gguf)
    // Usamos un throw catch dummy si no existe el archivo.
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

export async function askSikuWithFallback(prompt: string): Promise<string> {
  try {
    // 1. Intento principal con la GPU
    console.log("Intentando inferencia en GPU principal...");
    const { text } = await generateText({
      model: primaryGpuProvider('siku-model-v1'),
      prompt,
      maxTokens: 500,
      abortSignal: AbortSignal.timeout(5000), // Si la GPU tarda más de 5s, asumimos caída
    });
    return text;
  } catch (error) {
    console.error("❌ Fallo en GPU principal detectado:", error);
    console.log("🔄 Activando Fallback Engine (node-llama-cpp)...");
    
    // 2. Fallback a node-llama-cpp (CPU / Gráfica local del servidor)
    const localContext = await getFallbackModel();
    if (!localContext) {
      return "Lo siento, Siku no está disponible en este momento. La GPU principal falló y el modelo de contingencia no está instalado.";
    }

    const session = new LlamaChatSession({
      contextSequence: localContext.getSequence()
    });

    const response = await session.prompt(prompt);
    return response;
  }
}
