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

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// 4. Telemetría y Logs (Guarda la conversación)
app.post('/api/siku/log', async (c) => {
  try {
    const body = await c.req.json();
    const { turnId, userPrompt, sikuResponse, modelUsed, surfaceContext } = body;

    if (!turnId) return c.json({ success: false, error: "Missing turnId" }, 400);

    await prisma.sikuProductionLog.create({
      data: {
        turnId,
        userPrompt: userPrompt || '',
        sikuResponse: sikuResponse || '',
        modelUsed: modelUsed || 'Unknown',
        surfaceContext: surfaceContext || 'chat'
      }
    });

    return c.json({ success: true });
  } catch (error) {
    console.error("Error saving log:", error);
    return c.json({ success: false, error: "Error saving log" }, 500);
  }
});

// 5. Feedback (LLM-as-a-Judge Loop)
app.post('/api/siku/feedback', async (c) => {
  try {
    const body = await c.req.json();
    const { turnId, feedbackValue } = body; // feedbackValue: 1 o -1

    if (!turnId || feedbackValue === undefined) {
      return c.json({ success: false, error: "Missing turnId or feedbackValue" }, 400);
    }

    // Actualizamos el log de producción con el pulgar arriba/abajo del usuario
    await prisma.sikuProductionLog.update({
      where: { turnId: turnId },
      data: { userFeedback: feedbackValue }
    });

    return c.json({ success: true, message: "Feedback registrado en BBDD" });
  } catch (error) {
    console.error("Error saving feedback:", error);
    return c.json({ success: false, error: "Error saving feedback" }, 500);
  }
});

// 6. Admin Settings (Kill Switch)
app.get('/api/siku/admin/settings', async (c) => {
  const row = await prisma.sikuAdminSetting.findUnique({ where: { key: 'kill_switch' } });
  const val = row?.value as { on: boolean } | undefined;
  return c.json({
    kill_switch: val?.on ?? false,
    updated_at: row?.updated_at || null,
    updated_reason: row?.updated_reason || null
  });
});

app.put('/api/siku/admin/settings', async (c) => {
  const body = await c.req.json();
  const on = body.kill_switch;
  const row = await prisma.sikuAdminSetting.upsert({
    where: { key: 'kill_switch' },
    update: { value: { on }, updated_reason: body.reason, updated_at: new Date() },
    create: { key: 'kill_switch', value: { on }, updated_reason: body.reason }
  });
  return c.json({ kill_switch: on, updated_at: row.updated_at, updated_reason: row.updated_reason });
});

// 7. Admin Agent Config (Models)
app.get('/api/siku/admin/agent-config', async (c) => {
  const row = await prisma.sikuAdminSetting.findUnique({ where: { key: 'agent_config' } });
  return c.json({
    config: row?.value || null,
    updated_at: row?.updated_at || null,
    updated_reason: row?.updated_reason || null
  });
});

app.put('/api/siku/admin/agent-config', async (c) => {
  const body = await c.req.json();
  const row = await prisma.sikuAdminSetting.upsert({
    where: { key: 'agent_config' },
    update: { value: body.config, updated_reason: body.reason, updated_at: new Date() },
    create: { key: 'agent_config', value: body.config, updated_reason: body.reason }
  });
  return c.json({ config: body.config, updated_at: row.updated_at, updated_reason: row.updated_reason });
});

// 8. Admin Overview (Mocked to prevent UI crash)
app.get('/api/siku/admin/overview', async (c) => {
  return c.json({
    today: { turns: 0, input_tokens: 0, output_tokens: 0, cache_hits: 0, active_users: 0 },
    budgets: { per_user_limit: 1000, global_limit: null, global_spent_today: 0 },
    kill_switch: false,
    patterns: { active: 0, candidate: 0, retired: 0 },
    memory: { enabled: true, athletes: 0 }
  });
});

// 9. Admin Turns (Mocked)
app.get('/api/siku/admin/turns', async (c) => {
  return c.json({ total: 0, items: [] });
});

const port = 3005;
console.log(`🧠 Motor Siku (Node.js) ejecutándose en http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port
});
