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
  const { text: recomendacion, modelUsed } = await askSikuWithFallback([{ role: 'user', content: prompt }], systemPrompt);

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

import { buildSystemPrompt } from './prompt/builder.js';
import { streamSikuAgent } from './ai/fallback-engine.js';

// 3. Asistente (Chat)
app.post('/api/siku/stream', async (c) => {
  const body = await c.req.json();
  const messages = body.messages || [];
  const context = body.context || {};
  
  // 1. Ensamblar System Prompt dinámicamente con Base de Conocimiento y Contexto
  let systemPrompt = buildSystemPrompt(context);
  
  // 2. Obtenemos los perfiles configurados en admin (adicionales)
  try {
    const profilesRow = await prisma.sikuAdminSetting.findUnique({ where: { key: 'chat_profiles' } });
    if (profilesRow?.value && Array.isArray(profilesRow.value)) {
      const activeProfile = profilesRow.value.find((p: any) => p.id === context.surface);
      if (activeProfile?.system_prompt) {
        systemPrompt += `\n[Instrucciones del Perfil de Chat: ${activeProfile.name}]\n${activeProfile.system_prompt}\n`;
      }
    }
  } catch (e) {
    console.error("No se pudo cargar el perfil de chat", e);
  }
  
  return stream(c, async (streamWriter) => {
    c.header('Content-Type', 'text/event-stream');
    c.header('Cache-Control', 'no-cache');
    c.header('Connection', 'keep-alive');

    try {
      // 3. Llamada al motor agéntico real (streaming nativo + tools)
      const result = await streamSikuAgent(messages, systemPrompt);
      
      let fullText = "";
      
      // 4. Consumir el stream nativo de vercel AI SDK
      for await (const chunk of result.fullStream) {
        if (chunk.type === 'text-delta') {
          fullText += chunk.textDelta;
          await streamWriter.write(`data: ${JSON.stringify({ type: 'text_delta', delta: chunk.textDelta })}\n\n`);
        } else if (chunk.type === 'tool-call') {
          // Avisar al frontend de que se está llamando a una herramienta (opcional para UX)
          await streamWriter.write(`data: ${JSON.stringify({ type: 'tool_call', name: chunk.toolName, args: chunk.args })}\n\n`);
        }
      }
      
      await streamWriter.write(`data: ${JSON.stringify({ type: 'text_done', text: fullText })}\n\n`);
      
      const turnId = crypto.randomUUID();
      
      // Nota: usage y modelId están disponibles en result tras finalizar el stream
      // await result.usage... (lo simplificamos aquí)
      await streamWriter.write(`data: ${JSON.stringify({
        type: 'metadata',
        model: 'agentic-model',
        tier: 'T2',
        inputTokens: 0, // Placeholder
        outputTokens: 0,
        turnId,
        conversationId: body.conversationId
      })}\n\n`);
    } catch (e: any) {
      console.error(e);
      const code = e.message === 'SIKU_DISABLED_BY_ADMIN' ? 'DISABLED' : 'INTERNAL';
      await streamWriter.write(`data: ${JSON.stringify({ type: 'error', message: 'Error en el motor SIKU', code })}\n\n`);
    }
  });
});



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

// 7.5 Admin Chat Profiles
app.get('/api/siku/admin/profiles', async (c) => {
  const row = await prisma.sikuAdminSetting.findUnique({ where: { key: 'chat_profiles' } });
  const profiles = Array.isArray(row?.value) ? row.value : [];
  return c.json(profiles);
});

app.post('/api/siku/admin/profiles', async (c) => {
  const body = await c.req.json();
  const row = await prisma.sikuAdminSetting.findUnique({ where: { key: 'chat_profiles' } });
  let profiles: any[] = Array.isArray(row?.value) ? row.value : [];
  
  const existingIdx = profiles.findIndex(p => p.id === body.id);
  if (existingIdx >= 0) {
    profiles[existingIdx] = body;
  } else {
    profiles.push(body);
  }
  
  await prisma.sikuAdminSetting.upsert({
    where: { key: 'chat_profiles' },
    update: { value: profiles as any, updated_at: new Date() },
    create: { key: 'chat_profiles', value: profiles as any }
  });
  
  return c.json(body);
});

app.delete('/api/siku/admin/profiles/:id', async (c) => {
  const id = c.req.param('id');
  const row = await prisma.sikuAdminSetting.findUnique({ where: { key: 'chat_profiles' } });
  let profiles: any[] = Array.isArray(row?.value) ? row.value : [];
  
  profiles = profiles.filter(p => p.id !== id);
  
  await prisma.sikuAdminSetting.update({
    where: { key: 'chat_profiles' },
    data: { value: profiles as any, updated_at: new Date() }
  });
  
  return c.json({ success: true });
});

// 8. Admin Overview
app.get('/api/siku/admin/overview', async (c) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [todayLogs, allRules, ksRow] = await Promise.all([
    prisma.sikuProductionLog.findMany({ where: { createdAt: { gte: startOfToday } } }),
    prisma.sikuRoutingRule.findMany({ where: { isActive: true } }),
    prisma.sikuAdminSetting.findUnique({ where: { key: 'kill_switch' } })
  ]);

  const activeUsers = new Set(todayLogs.map((l: any) => l.userId).filter(Boolean)).size;

  return c.json({
    today: { 
      turns: todayLogs.length, 
      input_tokens: 0, 
      output_tokens: 0, 
      cache_hits: 0, 
      active_users: activeUsers 
    },
    budgets: { per_user_limit: 1000, global_limit: null, global_spent_today: 0 },
    kill_switch: ksRow?.value ? (ksRow.value as any).on : false,
    patterns: { active: allRules.length, candidate: 0, retired: 0 },
    memory: { enabled: true, athletes: 0 }
  });
});

// 9. Admin Turns
app.get('/api/siku/admin/turns', async (c) => {
  const logs = await prisma.sikuProductionLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  const total = await prisma.sikuProductionLog.count();
  
  return c.json({
    total,
    items: logs.map((l: any) => ({
      id: l.id,
      turnId: l.turnId,
      userId: l.userId,
      surfaceContext: l.surfaceContext,
      modelUsed: l.modelUsed,
      userPrompt: l.userPrompt,
      sikuResponse: l.sikuResponse,
      ttftMs: l.ttftMs,
      totalLatencyMs: l.totalLatencyMs,
      userFeedback: l.userFeedback,
      createdAt: l.createdAt
    }))
  });
});

const port = 3005;
console.log(`🧠 Motor Siku (Node.js) ejecutándose en http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port
});
