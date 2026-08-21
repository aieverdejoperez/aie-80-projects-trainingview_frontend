import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import { askSikuWithFallback } from './ai/fallback-engine.js';

import { cors } from 'hono/cors';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const app = new Hono();

app.use('*', cors({
  origin: (origin) => origin || '*',
  allowHeaders: ['Content-Type', 'Authorization', 'x-custom-header'],
  allowMethods: ['POST', 'GET', 'OPTIONS', 'DELETE', 'PUT'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
  credentials: true,
}));

// Middleware básico de log
app.use('*', async (c, next) => {
  console.log(`[${c.req.method}] ${c.req.url}`);
  await next();
});

// 1. Recomendación Diaria (Daily)
app.get('/api/siku/daily', async (c) => {
  // Aquí iría la lógica para leer la fatiga (TSB) del usuario y generar el prompt.
  const prompt = "El atleta tiene un TSB de -13 y ha entrenado 3 veces esta semana. Dame su directriz diaria.";
  
  // Regla de vocabulario empático para SIKU
  const systemPrompt = "Cuando hables con el usuario (rol athlete), NUNCA uses los términos macrociclo, mesociclo, microciclo o planificación. Tradúcelos al vuelo como: Tu plan principal, Tu bloque de entrenamiento, Tu semana, Tu plan. Cuando hables con un coach, mantén la jerga académica.";
  
  // Usamos el motor principal con fallback automático
  const { text: recomendacion, modelUsed } = await askSikuWithFallback(prompt, systemPrompt);

  return c.json({
    message: recomendacion,
    basis: "TSB -13 (fatiga moderada) – 3 sesiones en 7 días",
    ctaApply: "Añadir sesión Z2 de 45min",
    ctaWhy: "Tu TSB está en -13, zona de fatiga moderada...",
    generated_at: new Date().toISOString(),
    model_tier: modelUsed,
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

});

// Telemetría de WebGPU (Token counting para Local Mode)
app.post('/api/siku/log', async (c) => {
  try {
    const body = await c.req.json();
    console.log(`[WebGPU Log] Tokens: Input=${body.inputTokens || 0} Output=${body.outputTokens || 0} (Turn: ${body.turnId})`);
    
    // Aquí registraríamos en DB el uso de tokens aunque sea coste 0, por analytics.
    return c.json({ success: true });
  } catch (e) {
    return c.json({ success: false }, 400);
  }
});

// Comprobación de estado para WebGPU (Kill Switch)
app.get('/api/siku/status', async (c) => {
  const ksRow = await prisma.sikuAdminSetting.findUnique({ where: { key: 'kill_switch' } });
  const ksVal = ksRow?.value as { on: boolean } | undefined;
  
  return c.json({
    enabled: !ksVal?.on,
    message: ksVal?.on ? 'Siku está desactivado temporalmente por mantenimiento.' : 'OK'
  });
});

// 3. Asistente (Chat)
app.post('/api/siku/stream', async (c) => {
  const body = await c.req.json();
  const messages = body.messages || [];
  
  // Extraemos el prompt real del usuario de la lista de mensajes
  let userMessage = "Hola Siku";
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') {
      const content = messages[i].content;
      if (typeof content === 'string') {
        userMessage = content;
      } else if (Array.isArray(content)) {
        userMessage = content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');
      }
      break;
    }
  }
    
    // Regla de vocabulario empático para SIKU
    const systemPrompt = "Cuando hables con el usuario (rol athlete), NUNCA uses los términos macrociclo, mesociclo, microciclo o planificación. Tradúcelos al vuelo como: Tu plan principal, Tu bloque de entrenamiento, Tu semana, Tu plan. Cuando hables con un coach, mantén la jerga académica.";
    
    return stream(c, async (streamWriter) => {
      // Marcamos la respuesta como SSE
      c.header('Content-Type', 'text/event-stream');
      c.header('Cache-Control', 'no-cache');
      c.header('Connection', 'keep-alive');
  
      try {
        const { text, usage, modelUsed } = await askSikuWithFallback(userMessage, systemPrompt);
      
      // Simulamos streaming chunk by chunk para compatibilidad con el UI
      const chunks = text.split(' ');
      for (const chunk of chunks) {
        await streamWriter.write(`data: ${JSON.stringify({ type: 'text_delta', delta: chunk + ' ' })}\n\n`);
        await streamWriter.sleep(20);
      }
      
      await streamWriter.write(`data: ${JSON.stringify({ type: 'text_done', text })}\n\n`);
      
      const turnId = crypto.randomUUID();
      await streamWriter.write(`data: ${JSON.stringify({
        type: 'metadata',
        model: modelUsed,
        tier: 'T1',
        inputTokens: usage?.promptTokens || 0,
        outputTokens: usage?.completionTokens || 0,
        turnId,
        conversationId: body.conversationId
      })}\n\n`);
    } catch (e) {
      console.error(e);
      await streamWriter.write(`data: ${JSON.stringify({ type: 'error', message: 'Error interno del motor', code: 'INTERNAL' })}\n\n`);
    }
  });
});

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

app.get('/api/siku/conversations', async (c) => {
  try {
    const conversations = await prisma.sikuConversation.findMany({
      orderBy: { updated_at: 'desc' }
    });
    return c.json({ conversations });
  } catch (error) {
    console.error("Error fetching conversations:", error);
    return c.json({ error: "Failed to fetch conversations" }, 500);
  }
});

app.post('/api/siku/conversations', async (c) => {
  try {
    const body = await c.req.json();
    const { id, surface, title, messages } = body;
    
    // Create or update conversation
    const conversation = await prisma.sikuConversation.upsert({
      where: { id: id || '00000000-0000-0000-0000-000000000000' }, // Fallback to random if no ID is passed, wait, upsert needs a valid UUID
      update: {
        title: title || undefined,
        updated_at: new Date(),
        message_count: messages ? messages.length : undefined
      },
      create: {
        id: id || undefined,
        surface: surface || 'chat',
        title: title || 'Nueva conversación',
        message_count: messages ? messages.length : 0,
      }
    });

    if (messages && messages.length > 0) {
      // Very naive approach: delete all and recreate for this mock-driven flow
      await prisma.sikuMessage.deleteMany({ where: { conversationId: conversation.id } });
      await prisma.sikuMessage.createMany({
        data: messages.map((m: any) => ({
          conversationId: conversation.id,
          role: m.role,
          content: m.content
        }))
      });
    }

    return c.json({ conversation });
  } catch (error) {
    console.error("Error saving conversation:", error);
    return c.json({ error: "Failed to save conversation" }, 500);
  }
});

app.get('/api/siku/conversations/:id', async (c) => {
  try {
    const { id } = c.req.param();
    const messages = await prisma.sikuMessage.findMany({
      where: { conversationId: id },
      orderBy: { created_at: 'asc' }
    });
    return c.json({ messages });
  } catch (error) {
    console.error("Error fetching messages:", error);
    return c.json({ error: "Failed to fetch messages" }, 500);
  }
});

app.delete('/api/siku/conversations/:id', async (c) => {
  try {
    const { id } = c.req.param();
    await prisma.sikuConversation.delete({ where: { id } });
    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting conversation:", error);
    return c.json({ error: "Failed to delete conversation" }, 500);
  }
});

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
