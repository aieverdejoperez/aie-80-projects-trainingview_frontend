import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { askSikuWithFallback } from './ai/fallback-engine.js';

const app = new Hono();

// Middleware básico de log
app.use('*', async (c, next) => {
  console.log(`[${c.req.method}] ${c.req.url}`);
  await next();
});

// 1. Recomendación Diaria (Daily)
app.get('/api/siku/daily', async (c) => {
  // Aquí iría la lógica para leer la fatiga (TSB) del usuario y generar el prompt.
  const prompt = "El atleta tiene un TSB de -13 y ha entrenado 3 veces esta semana. Dame su directriz diaria.";
  
  // Usamos el motor principal con fallback automático
  const recomendacion = await askSikuWithFallback(prompt);

  return c.json({
    message: recomendacion,
    basis: "TSB -13 (fatiga moderada) – 3 sesiones en 7 días",
    ctaApply: "Añadir sesión Z2 de 45min",
    ctaWhy: "Tu TSB está en -13, zona de fatiga moderada...",
    generated_at: new Date().toISOString(),
    model_tier: "T1",
    turn_id: crypto.randomUUID()
  });
});

// 2. Memoria a largo plazo (Memory)
app.get('/api/siku/memory', (c) => {
  return c.json({
    memories: [
      {
        id: "mem-1",
        category: "health",
        fact: "Molestia en rodilla al pasar de 90 min",
        learned_at: "2026-06-15T10:00:00Z"
      }
    ]
  });
});

app.delete('/api/siku/memory', (c) => {
  return c.json({ success: true, message: "Memoria eliminada" });
});

// 3. Asistente (Chat)
app.post('/api/siku/stream', async (c) => {
  const body = await c.req.json();
  const userMessage = body.message || "Hola Siku";
  
  // Para simplificar, respondemos de una vez. 
  // En producción se cambiaría a text-event-stream con node-llama-cpp stream callback y Vercel AI SDK.
  const response = await askSikuWithFallback(userMessage);
  
  return c.json({ response });
});

// 4. Feedback
app.post('/api/siku/feedback', (c) => {
  return c.json({ success: true, message: "Feedback registrado" });
});

const port = 3005;
console.log(`🧠 Motor Siku (Node.js) ejecutándose en http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port
});
