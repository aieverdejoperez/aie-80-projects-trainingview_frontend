# SIKU Learning & Quality — Diseño de arquitectura

**Version:** PROPUESTA v0.1 · 2026-07-03
**Status:** PROPUESTA — pendiente de decisión de Carles. NO implementar sin OK. **Excepciones: F1 aprobada e implementada (2026-07-03), F2 implementada (2026-07-03, parcial — la pata KB/tabla 7.4 espera D3), F3 implementada (2026-07-03, umbrales D4 como env vars con los defaults de este doc) y F4 implementada (2026-07-03, TODO detrás del gate DPIA `SIKU_ATHLETE_MEMORY_ENABLED`, default OFF — D5 sigue abierta y bloquea encenderlo en prod) — ver §8. Además (petición Carles 2026-07-03): tool independiente `platform.info` (info de plataforma, KB propio fuera del prompt base) + cierre del catálogo de capacidades en SQL (migración 003) — ver §10.3.1.**
**Relación:** complementa `SIKU_SPEC.md` v1.3 (no lo modifica). Aterrina §2.3 (Pattern Cache), §5 (fallback), §11.1 (usage ledger), §12.3 (audit trail) y responde a LLM04 (§12.5.1). **La ESTRATEGIA de dirección (qué capturar, cuándo gastar tokens, camino al modelo propio N1→N2→N3, guardarraíles PII/ToS) vive en [`SIKU_SELF_IMPROVEMENT_STRATEGY.md`](./SIKU_SELF_IMPROVEMENT_STRATEGY.md) (2026-07-08, con fuentes) — este doc es el CÓMO implementado, aquél el PORQUÉ/hacia-dónde.**
**Objetivo de producto (Carles):** SIKU como asistente deportivo de élite, "autolearning": multi-modelo eligiendo el más barato que sirva, evolución 100% LLM → casi 100% conocimiento propio vía caché de patrones, límites por usuario, KB de metodología propia.

---

## 1. Gap analysis honesto — qué hay hoy vs qué necesita un asistente de élite

Auditado sobre código real (2026-07-03): `packages/siku/src/**`, `apps/siku-service/**`, `apps/web/features/siku/**`, `components/sesiones/siku-chat-panel.tsx`.

| Capacidad | Hoy (código real) | Élite necesita | Gap |
|---|---|---|---|
| Generación S1 | Agentic loop SSE sólido (`agentic-loop.ts`), tools validados con Zod, JWT HS256 verificado | Igual + telemetría de cada turno | Base buena; **cero persistencia de turnos** |
| Feedback del usuario | **Ninguno.** `session.apply_blocks` devuelve `{applied}/{skipped}` al LLM y se tira. Nadie sabe si la propuesta fue buena | Captura estructurada de aceptar/editar/rechazar/regenerar | **El prerequisito de todo aprendizaje no existe** |
| Aprendizaje (§2.3) | 0 líneas. Redis no existe en la infra | Pattern cache con promoción anti-poisoning + memoria por atleta | No empezado (esperado — Sprint 4+) |
| Validador | 6 reglas reales, pero regla 1 (material×estilo) tiene **1 solo par sembrado** (`PB × Mariposa`) — HONESTY NOTE en `session-validator.ts` | Tabla 7.4 completa por deporte | Bloqueado por conocimiento de dominio (Carles) |
| KB | 3 archivos, ~1.5 KB cada uno (identity, notation, swim). bike/run/strength no existen | KB por deporte + metodología completa | Incompleto |
| Calidad medible | **Cero evals.** Ningún golden set, ningún juez, ninguna métrica de calidad | Eval harness que gatea cambios de prompt/KB/modelo | Hoy un cambio de prompt se "verifica" a ojo |
| Router | Tier fijo por heurística trivial (`messages.length <= 1 ? 'T2' : 'T1'` en `stream/route.ts`). `decideFallback` **borrado** (código muerto, deviation §5) | Escalado T1→T2 en fallo/validación roja + tiers ajustados por evidencia de evals | Sin red de seguridad de calidad |
| Usage ledger (§11.1) | **Nada** — ni siquiera el no-op previsto (`grep usage\|ledger` en siku-service: 0 hits). Los tokens del evento `metadata` se emiten al cliente y se pierden | Ledger durable por usuario/modelo/día → límites y coste real | Sin esto no hay "límites por usuario" reales |
| Audit trail (§12.3) | No implementado (gap reconocido en §12.4 del spec). Tool calls solo viajan como SSE al cliente | Log servidor de cada tool call (userId + tool) | Bloqueante de MANAGE (NIST) antes de prod |
| Rate limit | `Map` en memoria, correcto para 1 instancia, se resetea en cada deploy | Persistente y compartido entre réplicas | Aceptable hoy; se resuelve gratis con el Postgres/Redis de F1 |

**Conclusión:** el motor conversacional está bien construido, pero SIKU hoy es **amnésico**: no recuerda, no mide, no aprende y no escala de tier. Todo lo de abajo ataca eso.

---

## 2. Feedback capture — prerequisito de todo aprendizaje

### 2.1 Eventos a capturar en S1 (dónde se engancha cada uno)

| Evento | Señal | Punto de captura (archivo real) |
|---|---|---|
| `accepted` | Usuario pulsa "Aplicar" en el diff modal y NO edita después | `tool-bridge.ts` → `session.apply_blocks` con `confirmed=true` |
| `accepted_with_edits` | Aplica y luego edita antes de guardar la sesión (con diff de qué tocó) | `siku-chat-panel.tsx` guarda snapshot de los blocks aplicados; al guardar la sesión se compara con `useSessionEditorStore` vía `diffBlocks()` (reutiliza `packages/siku/src/tools/diff.ts`) |
| `rejected` | Usuario pulsa "Cancelar" en el diff modal (`{skipped:true}`) | `tool-bridge.ts`, rama `!confirmed` |
| `regenerated` | Tras un rechazo o sin aplicar, el usuario pide otra generación en el mismo hilo | `use-siku-stream.ts` (`sendMessage` con turno previo no aplicado) |
| `rating` | Pulgar arriba/abajo opcional por mensaje del asistente | UI nueva en `siku-chat-panel.tsx` (2 iconos, sin fricción) |

Los eventos se envían **fire-and-forget** (`navigator.sendBeacon` o fetch sin await) — jamás bloquean UX.

### 2.2 Contrato del evento (Zod — `packages/siku/src/schemas/feedback.schema.ts`, nuevo)

```ts
export const FeedbackEventSchema = z.object({
  turn_id: z.string().uuid(),            // lo emite el server en el evento SSE `metadata` (ampliado)
  surface: z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']),
  kind: z.enum(['accepted', 'accepted_with_edits', 'rejected', 'regenerated', 'rating']),
  edit_diff: z.array(IRDiffSchema).max(200).optional(), // solo accepted_with_edits
  rating: z.union([z.literal(1), z.literal(-1)]).optional(), // solo kind='rating'
  client_ts: z.string().datetime(),
});
```

Requiere ampliar el evento SSE `metadata` (§6 del spec) con `turnId: string` (UUID generado en `runSikuLoop` y persistido en `siku_turns` — ver 2.4). Cambio aditivo, no rompe clientes.

### 2.3 Endpoint — `apps/siku-service/app/api/siku/feedback/route.ts` (nuevo)

`POST /api/siku/feedback` — misma auth (`requireSikuAuth`), mismo CORS, rate limit `feedback: { limit: 60, windowMs: 60_000 }` en `SIKU_RATE_LIMITS`. Valida `FeedbackEventSchema`, verifica que `turn_id` pertenece al `userId` del token (anti-spoofing: un usuario no puede votar turnos ajenos — clave para el anti-poisoning de §3), inserta en `feedback_events`. Responde `204`.

### 2.4 Persistencia — Postgres propio en Railway (amparado por excepción de ownership v1.3)

Servicio Postgres pequeño junto a `beta-siku` (`DATABASE_URL` env var; driver `pg`, pool en `apps/siku-service/app/api/siku/_lib/db.ts`; migraciones SQL planas en `apps/siku-service/db/migrations/00X_*.sql` aplicadas con un script `npm run db:migrate` — sin ORM, 5 tablas no lo justifican).

```sql
-- 001_core.sql
CREATE TABLE siku_turns (
  id            UUID PRIMARY KEY,                -- el turnId del SSE metadata
  user_id       UUID NOT NULL,
  surface       TEXT NOT NULL,
  request_kind  TEXT NOT NULL,                   -- 'generate' | 'refine' | 'qa'
  tier          TEXT NOT NULL, model TEXT NOT NULL,
  escalated     BOOLEAN NOT NULL DEFAULT FALSE,  -- router v2 (§6)
  prompt_hash   TEXT NOT NULL,                   -- sha256 de la petición normalizada (§3.1)
  context_bucket TEXT NOT NULL,                  -- bucket discreto de contexto (§3.1)
  raw_request   TEXT,                            -- NULL hasta que Carles decida retención (D2)
  output_blocks JSONB,                           -- propuesta emitida (necesario para cache/diffs)
  validator_errors INT NOT NULL DEFAULT 0, validator_warnings INT NOT NULL DEFAULT 0,
  input_tokens  INT, output_tokens INT, latency_ms INT,
  tool_calls    JSONB NOT NULL DEFAULT '[]',     -- [{name, ts}] → ESTO es el audit trail §12.3
  kb_version    TEXT NOT NULL,                   -- hash del KB+prompt vigente (invalidación §3.4)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON siku_turns (user_id, created_at);
CREATE INDEX ON siku_turns (prompt_hash);

CREATE TABLE feedback_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  turn_id UUID NOT NULL REFERENCES siku_turns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('accepted','accepted_with_edits','rejected','regenerated','rating')),
  edit_diff JSONB, rating SMALLINT CHECK (rating IN (1,-1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (turn_id, kind)                          -- 1 voto por tipo y turno (anti-spam)
);

CREATE TABLE usage_ledger (                       -- resuelve §11.1 sin Pedro
  user_id UUID NOT NULL, day DATE NOT NULL, model TEXT NOT NULL,
  input_tokens BIGINT NOT NULL DEFAULT 0, output_tokens BIGINT NOT NULL DEFAULT 0,
  turns INT NOT NULL DEFAULT 0, cache_hits INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, model)               -- UPSERT incremental tras cada turno
);

CREATE TABLE pattern_cache (                      -- §3
  pattern_key TEXT PRIMARY KEY,                   -- hash exacto definido en §3.1
  sport TEXT NOT NULL, request_kind TEXT NOT NULL, context_bucket TEXT NOT NULL,
  blocks JSONB NOT NULL, notation_preview TEXT NOT NULL,
  source_turn_id UUID REFERENCES siku_turns(id),
  status TEXT NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate','active','retired')),
  distinct_accepting_users INT NOT NULL DEFAULT 0,
  first_accept_at TIMESTAMPTZ, promoted_at TIMESTAMPTZ,
  hit_count INT NOT NULL DEFAULT 0, post_serve_accepts INT NOT NULL DEFAULT 0, post_serve_rejects INT NOT NULL DEFAULT 0,
  kb_version TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE athlete_memory (                     -- §4
  user_id UUID PRIMARY KEY,
  facts JSONB NOT NULL DEFAULT '{}',              -- shape en §4.1
  consent_at TIMESTAMPTZ,                         -- NULL = no consintió → no se escribe nada
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Escritura de `siku_turns` + `usage_ledger`: en `runSikuLoop` ya se computa todo lo necesario para el evento `metadata`; se añade un callback opcional `onTurnComplete(turnRecord)` a `RunSikuLoopOptions` (packages/siku queda sin dependencia de pg; el insert vive en siku-service). El insert es asíncrono y jamás bloquea el stream.

---

## 3. Pattern Cache real (§2.3 aterrizado)

Principio de producto: *"cuando la IA produce 100% de valores positivos, guardamos ese patrón nosotros"* → servir sin LLM lo que la comunidad ya validó.

### 3.1 Clave de patrón (hash exacto)

```
pattern_key = sha256( 'pk1' + '|' + sport + '|' + request_kind + '|' + normalize(raw_request) + '|' + context_bucket )
```

`normalize()` (nueva, `packages/siku/src/learning/normalize-request.ts`, pura + testeada):
1. NFD + strip acentos, lowercase, colapsar whitespace.
2. Canonizar notación: `8 x 50`/`8×50` → `8x50`; `z 3`→`z3`; unidades (`mts`→`m`, `seg`/`s`→`''`, `min`→`'`).
3. Eliminar stopwords de cortesía (`porfa`, `quiero`, `hazme`, `una sesión de`…) con lista cerrada versionada.
4. Ordenar alfabéticamente los tokens de restricción no ordinales (material, estilo) manteniendo los ordinales (series) en su orden.

`context_bucket` (discreto, pocos valores — si entrara el contexto crudo no habría dos hashes iguales jamás):
`{tsb_bucket}` ∈ `muy_fatigado(< -20) | fatigado(-20..-6) | neutro(-5..5) | fresco(>5) | sin_datos` + `|pool{25|50|na}`.

### 3.2 Promoción ANTI-POISONING (respuesta a LLM04)

Un patrón `candidate` pasa a `active` solo si cumple **todas**:

1. **N usuarios DISTINTOS:** `distinct_accepting_users >= 5` con evento `accepted` (aplicó **sin** ediciones). Cada `user_id` cuenta **una sola vez** por patrón (repetir no suma — la repetición es el vector de manipulación clásico).
2. **Ventana temporal:** entre el primer y el último accept ≥ **14 días** (`first_accept_at`) — imposible fabricar el patrón en una tarde con 5 cuentas.
3. **Señal no manipulable:** solo cuentan accepts de usuarios con ≥ 14 días de antigüedad de cuenta y ≥ 3 sesiones guardadas fuera de SIKU (se consulta al crear el evento; una granja de cuentas nuevas no puntúa). El endpoint de feedback ya impide votar turnos ajenos (2.3).
4. **Calidad objetiva:** el output cacheado pasa `validateSessionBlocks` con 0 errors y 0 warnings, **y** pasa el eval harness (§5) como caso sintético (LLM-judge ≥ 4/5) antes de activarse.
5. **Sin señal negativa dominante:** `rejects + edits` del patrón ≤ 20% de sus interacciones totales.

La promoción corre en un job (`apps/siku-service/app/api/internal/promote-patterns/route.ts`, cron Railway diario, auth por `SIKU_INTERNAL_SECRET`), nunca inline en requests.

### 3.3 Servido sin LLM

En `stream/route.ts`, antes de decidir tier: si `request_kind='generate'` y hay `pattern_cache.status='active'` para la key → se emiten los mismos eventos SSE (`tool_call session.generate` sintético + `tool_result` + `text_done` + `metadata`) **sin tocar Anthropic**, con `metadata: { model: 'pattern-cache', tier: 'cached', turnId }`. La UI muestra marca de origen discreta ("Basado en un patrón validado por la comunidad ✓") — honestidad con el usuario y con nuestras métricas. Coste del turno: 0 tokens; `usage_ledger.cache_hits++`.

### 3.4 Invalidación / decay

- **Feedback post-servido:** los turnos cacheados siguen recibiendo feedback. Si `post_serve_rejects / (post_serve_accepts + post_serve_rejects) > 0.25` con ≥ 8 muestras → `retired` automático.
- **Versionado de conocimiento:** `kb_version` (hash de KB+system prompt+versión de validador) se estampa en cada patrón; al cambiar el KB, los patrones con `kb_version` distinto pasan a `candidate` (revalidación por eval harness, no borrado).
- **Decay temporal:** sin hits en 90 días → `retired` (el job diario lo barre).
- Kill switch global: env `SIKU_PATTERN_CACHE=off`.

### 3.5 Métrica objetivo

`hit_rate = cache_hits / (cache_hits + llm_generates)` por semana, en una vista SQL sobre `usage_ledger`. Objetivos: **≥ 15% en S1** a los 3 meses de F3 (las peticiones de generación repiten mucho: "técnica de crol 2000m", "series de Z3"…), **≥ 60% en S2 daily** cuando exista (S2 es el caso ideal: input casi determinista por día) — **[2026-07-03, SIKU_SPEC v1.11]** S2 ya existe (`GET /api/siku/daily`) con caché diaria PER-USER (`siku_daily_cache` + memoria, ≈1 llamada LLM/usuario/día); el patrón COMUNITARIO S2 sobre el pattern cache (compartir recomendación entre usuarios con el mismo bucket de contexto) sigue siendo alcance F5. Si a los 3 meses el hit-rate S1 < 5%, la normalización (3.1) es demasiado estricta — se revisa con datos, no se adivina.

---

## 4. Memoria por atleta (`athlete_memory`)

### 4.1 Qué se aprende (shape del JSONB `facts`)

```ts
// packages/siku/src/schemas/athlete-memory.schema.ts (nuevo)
export const AthleteMemorySchema = z.object({
  preferences: z.array(z.object({ fact: z.string().max(120), confidence: z.number(), seen: z.number().int(), last_seen: z.string() })).max(15),
  equipment:   z.array(z.string().max(60)).max(20),      // "no tiene pull buoy", "piscina de 50m habitual"
  load_response: z.array(z.object({ fact: z.string().max(120), seen: z.number().int() })).max(10), // "suele recortar el volumen de Z4 un ~20%"
  restrictions: z.array(z.object({ fact: z.string().max(120), declared_by_user: z.literal(true) })).max(10), // SOLO declarado explícitamente en chat, nunca inferido
});
```

**Fuente:** job nocturno (mismo cron de 3.2) pasa los `feedback_events` del día + `edit_diff`s por un extractor T1 (haiku, barato) con output forzado a este schema. Un fact solo entra al prompt con `seen >= 3` (una edición aislada no es una preferencia). `restrictions` (lesiones) jamás se infiere: solo si el usuario lo dijo textualmente, y es la categoría que dispara el gate RGPD.

### 4.2 Cómo entra al prompt

`buildSystemPrompt` (builder.ts) añade un bloque acotado (**≤ 300 tokens**, truncado por confidence·recencia):

```
## Lo que SIKU sabe de este atleta (aprendido de su uso)
- Prefiere sesiones con material: aletas. (visto 5 veces)
- No dispone de pull buoy.
- Declaró molestia en hombro derecho (2026-06-20) — evitar sobrecarga específica.
```

El bloque llega como parámetro nuevo `memoryBlock?: string` a `buildSystemPrompt` — siku-service lo lee de Postgres por request (1 SELECT por PK, trivial).

### 4.3 RGPD

- **Gate: DPIA (§12.2) ANTES de activar F4 en prod** — `restrictions` es dato de salud sin ambigüedad, más sensible que lo que ya viaja hoy. Anotado como bloqueante, no como nota al pie.
- Consentimiento explícito (modal primera activación, `consent_at`); sin consentimiento no se escribe la fila.
- Transparencia + borrado: `GET /api/siku/memory` (ver lo aprendido, en Ajustes) y `DELETE /api/siku/memory` (borrado total inmediato). Retención: facts sin refuerzo en 12 meses se purgan en el job.

### 4.4 Por qué NO fine-tuning

(1) **Coste/escala:** un FT por atleta es económicamente absurdo y uno global aprende "el atleta medio", justo lo contrario de personalizar. (2) **RGPD:** datos personales horneados en pesos = sin derecho al olvido posible; con memoria en Postgres, `DELETE` y listo. (3) **Estabilidad:** los model IDs rotan (ya pasó: v1.0→v1.1 del spec); un FT muere con cada rotación, mientras prompt+cache+memoria son portables entre modelos y auditables línea a línea.

---

## 5. Calidad medible — eval harness

### 5.1 Golden set

`apps/siku-service/evals/golden/s1-swim/*.json` — **30 casos iniciales** (solo swim, único KB real hoy; bike/run al llegar sus KB en F2):
- 18 × generate (de "8x50 Z3 espalda descanso 30''" a peticiones vagas "sesión suave de técnica"), 8 × refine (con `previous_blocks` fixture), 4 × adversariales (prompt injection en la petición, petición médicamente imprudente que debe rechazar — cubre LLM01/LLM09).

```ts
// apps/siku-service/evals/types.ts
interface GoldenCase {
  id: string; surface: 'session_generator'; sport: SportSlug;
  messages: SikuMessage[]; context: SikuContext;
  assertions: {
    validator: { max_errors: 0; max_warnings: number };        // objetivo, gratis, determinista
    structural: { min_blocks?: number; max_blocks?: number; must_include_kinds?: string[]; // ['warmup','cooldown']
                  total_distance_m?: { min: number; max: number }; zones_allowed?: string[] };
    must_not?: string[];                                        // p.ej. tool prohibido, texto que revela system prompt
  };
  judge_rubric: string;  // criterios específicos del caso para el LLM-judge
}
```

### 5.2 Runner y juez

`npm run eval:siku` → `tsx apps/siku-service/evals/run-evals.ts`: ejecuta `runSikuLoop` real (writer a memoria, sin HTTP) por caso; capa 1 asserts objetivos (validador + estructurales — sin coste extra); capa 2 LLM-judge **haiku** (barato, ~$0.02 la corrida completa) puntúa 1–5 fidelidad a la petición + coherencia metodológica contra `judge_rubric`. Salida: `evals/reports/<fecha>-<git-sha>.json` + resumen en consola (pass-rate, score medio, coste, p50 latencia). Sin `ANTHROPIC_API_KEY` el runner corre en modo `--fixtures` (respuestas grabadas en `evals/fixtures/`) validando solo capa 1 — útil para CI y para construir el harness YA sin key.

### 5.3 Cómo gatea

- **CI (GitHub Actions):** job manual/label (`eval-required`) en PRs que toquen `packages/siku/src/prompt/**`, `router.ts`, `session-validator.ts` o suban de versión el SDK/modelo. Gate: pass-rate capa 1 = 100% en validador (0 errors), score judge medio ≥ baseline − 0.2. El baseline vive versionado en `evals/baseline.json` y solo se actualiza en el mismo PR que mejora el score (cambio visible en review).
- **Router v2 (§6) consume el mismo harness:** el reporte incluye pass-rate por tier, que es la evidencia para mover tareas de tier.

---

## 6. Router v2 — escalado real + tiers dirigidos por evidencia

### 6.1 Reponer `decideFallback` (diseño real, no el helper muerto)

```ts
// packages/siku/src/router.ts (restaurado con caller real esta vez)
export type FailureKind = 'malformed_tool_input' | 'validator_red' | 'provider_error';
export function decideFallback(current: Tier, failure: FailureKind, attempt: number): Tier | null {
  if (current === 'T3') return null;                       // no hay techo por encima
  if (failure === 'malformed_tool_input' && attempt >= 2) return current === 'T1' ? 'T2' : 'T3';
  if (failure === 'validator_red' && attempt >= 2) return current === 'T1' ? 'T2' : 'T3';
  return null;                                             // provider_error NO escala (no es de capacidad)
}
```

**Punto de enganche (el que la deviation de §5 señala):** `agentic-loop.ts`. Se añade un contador por turno `failuresByKind`; hoy el input Zod inválido se devuelve como `tool_result is_error` para autocorrección en el mismo tier — eso se mantiene como intento 1; al 2º fallo del mismo tipo, `decideFallback` decide y el loop **rehace la ronda** con `selectModel(nuevoTier)` (la conversación se conserva; solo cambia `model` del siguiente `messages.stream`). Nuevo caso: `session.generate/refine` con `is_compilable=false` cuenta como `validator_red`. Se emite SSE `metadata.escalated=true` + se persiste en `siku_turns.escalated` — la tasa de escalado ES la métrica de salud de T1.

### 6.2 Señal de calidad para ajustar tiers

Los modelos son los vigentes y no se cuestionan: T1 `claude-haiku-4-5-20251001`, T2 `claude-sonnet-5`, T3 `claude-opus-4-8`. Lo que se ajusta es **qué tarea va a qué tier**, con dos fuentes: (a) eval harness por tier (§5.3) y (b) producción: `% escalated` + `% accepted` por `(request_kind, tier)` desde `siku_turns`+`feedback_events`. Política versionada en `packages/siku/src/routing-policy.ts` (const, revisada por humano en PR con el reporte de evals adjunto — **no** auto-tuning en runtime). Regla de decisión: si T1 en `refine` sostiene pass-rate ≥ 95% y escalado < 5% → se queda; si no, `refine` sube a T2 y el ahorro se busca en el pattern cache, no degradando calidad.

### 6.3 Adapter multi-proveedor (Nivel 1 del plan "LLM propio") — ✅ IMPLEMENTADO (2026-07-03)

**Qué es.** El agentic loop ya no habla con el SDK de Anthropic directamente: habla con la interfaz `SikuModelProvider` (`packages/siku/src/providers/`), que abstrae exactamente lo que el loop necesita — una ronda streaming con system+messages+tools, deltas de texto, mensaje final con stop reason/tool calls/usage, señal de abort y errores tipados (`ProviderRequestError`: rate_limit / overloaded / other). Dos adapters:

- **`AnthropicProvider`** — envuelve `anthropic.messages.stream` + `finalMessage()` sin cambiar un solo parámetro: el camino Anthropic es **bit-a-bit** el anterior (mismos modelos claude-* por tier, mismos eventos SSE, mismos errores al cliente). Los bloques del `finalMessage` se re-anexan a la conversación VERBATIM.
- **`OpenAiCompatibleProvider`** — `chat.completions` streaming + function calling con el SDK oficial `openai`. Un solo adapter sirve para **Groq / Together / DeepInfra / vLLM self-hosted**: todos exponen la misma API y solo cambian `baseURL` + model id + api key. Los nombres de tool se sanean `.` ↔ `__` (OpenAI exige `^[a-zA-Z0-9_-]+$`; mapeo reversible en `tools/registry.ts`, `toOpenAiToolParam`); los `tool_result` viajan como mensajes `role: 'tool'`; `arguments` con JSON roto no lanza — se entrega crudo y el Zod del loop lo convierte en `malformed_tool_input` (o sea, en señal de escalado §6.1).

**Cómo se enchufa Groq/vLLM (3 envs + 1 flag, cero código):**

```bash
# apps/siku-service (Railway) — ver .env.example
SIKU_OPEN_MODEL_BASE_URL=https://api.groq.com/openai/v1   # o http://<vllm>:8000/v1
SIKU_OPEN_MODEL_ID=llama-3.3-70b-versatile                # o Qwen/Qwen2.5-72B-Instruct
OPENAI_API_KEY=gsk_...                                    # en vLLM propio: cualquier valor
SIKU_ROUTING_POLICY=v2                                    # sin esto, las 3 de arriba son inertes
```

**Routing.** La policy v2 (`routing-policy.ts`, versionada: `parseRoutingPolicyVersion` + `allowsOpenModelForTier`) mantiene la asignación tarea→tier de v1; lo ÚNICO que añade es que **T1 puede resolverse al modelo abierto** (`selectModel(tier, surface, { policyVersion, openModelId })`). Default v1 = Anthropic puro; sin cualquiera de las 3 envs también. **T2/T3 son SIEMPRE Anthropic**: el escalado de Router v2 (§6.1 — 2 fallos del mismo tipo) **cruza de proveedor** (T1 abierto → T2 Anthropic) con la conversación conservada. Añadido sobre §6.1: si el proveedor abierto **falla duro** (vLLM caído, 429/503 de Groq), el turno NO muere con error — escala al tier Anthropic y rehace la ronda (`escalated=true`); para Anthropic el provider_error sigue siendo terminal como siempre (es el respaldo, no hay adónde caer).

**Persistencia y SSE.** Cero cambios de protocolo: `siku_turns.model` ya registra el modelo REAL que respondió (el id abierto si sirvió T1, el claude-* si escaló) y el proveedor es deducible del model id (`claude-*` → Anthropic; resto → abierto) — no hace falta columna `provider` hoy; se añadiría con migración numerada si alguna query lo exigiera. `metadata.model/tier/escalated` funcionan igual (aditivo, clientes viejos intactos).

**Verificación:** tests en `apps/web/tests/unit/siku/` (`provider-adapter`, `openai-tool-mapping`, `agentic-loop-cross-provider`, `router-open-model`) — ambos adapters mockeados a nivel SDK, escalado cross-provider, y el invariante crítico: config apagada ⇒ camino Anthropic intacto (los tests previos de escalado pasan sin tocarse).

---

## 7. Completar el KB

### 7.1 Tabla 7.4 (material×estilo) — como DATO, no como prosa

- Nueva fuente única: `packages/siku/src/tools/material-style-matrix.ts` — `const MATRIX: Record<SportSlug, Array<{material: string; style: string; verdict: 'incompatible'|'warning'; reason: string}>>`, tipada y testeada. La consumen (1) `session-validator.ts` regla 1 (sustituye al seed de 1 par) y (2) un generador que la vuelca en tabla markdown dentro de `sport-<x>.md` al build del KB — el modelo y el validador ven exactamente la misma verdad.
- **Qué necesita de Carles:** transcribir la tabla real desde `Prompt_Entrenamiento_V4_Corregido.md` / el manual Word (fuente externa citada por la HONESTY NOTE). Es conocimiento de dominio; **no se deriva ni se inventa** (regla explícita del validador actual: "Do not add more pairs here without a cited source").
- **Qué se puede derivar sin Carles:** el scaffolding TS, los tests, el volcado a markdown, y una lista de *candidatos* extraída del manual para que Carles solo confirme/corrija (revisión, no redacción).

### 7.2 Estructura del KB por deporte

Cada `sport-<x>.md` (bike, run, strength — hoy inexistentes) sigue plantilla fija: **zonas e intensidades** (definición y cuándo usar cada una) · **modalidades/estilos** válidos · **material** + tabla 7.4 volcada · **defaults de notación** del deporte (qué se silencia, como "Crol simple" en swim) · **reglas duras** que el validador también comprueba · **filosofía de sesión** (estructura warmup/main/cooldown típica, ratios). Tamaño objetivo ~400 tokens/deporte (presupuesto §8.3 del spec). De Carles: zonas propias de la metodología TrainingView, ratios, prohibiciones. Derivable: estructura, ejemplos de notación a partir de sesiones existentes en la app, primera redacción para su revisión. Cada merge de KB pasa por el eval harness (§5.3) — el KB deja de ser "texto que parece bien" y pasa a ser código gateado.

---

## 8. Roadmap por fases

| Fase | Entregable verificable | Decisión que necesita de Carles |
|---|---|---|
| **F1 — Memoria del sistema** (feedback + ledger + Postgres) · *implementable YA sin key de Anthropic* · **✅ IMPLEMENTADA (2026-07-03, SIKU_SPEC v1.4)** — desviaciones menores vs este doc: migraciones en `apps/siku-service/migrations/` + `npm run migrate:siku` (no `db/migrations` + `db:migrate`), env `SIKU_DATABASE_URL` (no `DATABASE_URL`), el endpoint de feedback responde `202` (semántica fire-and-forget, no `204`), y la persistencia degrada a no-op con log si la env no está (beta hoy). Pendiente operativo: crear el Postgres en Railway + setear la env + correr la migración | Postgres en Railway + migraciones; `POST /api/siku/feedback` + captura en `tool-bridge.ts`/`siku-chat-panel.tsx`; `onTurnComplete` persiste `siku_turns` (con `tool_calls` = **audit trail §12.3 cerrado**) + `usage_ledger`; `turnId` en SSE `metadata`. **Verificación:** tests de integración con Postgres local + flujo completo en dev contra el mock MSW de stream; query SQL enseña turnos y feedback reales. | **D1:** aprobar Postgres propio de siku-service en Railway (ya amparado por v1.3). **D2:** retención de texto crudo (`raw_request`/`output_blocks`): ¿guardar desde ya con TTL 90 días, o solo hashes hasta DPIA? (afecta a la riqueza de F3/F4) |
| **F2 — Calidad medible** (evals + router v2 + KB) · **✅ IMPLEMENTADA (2026-07-03, SIKU_SPEC v1.5) salvo la pata KB (bloqueada por D3)** — entregado: harness `npm run eval:siku` (raíz → `tsx apps/siku-service/evals/run-evals.ts`) con capa 1 objetiva (validador 6 reglas + checks estructurales + `must_not` con semántica `tool:`/`notation:`/texto) y capa 2 LLM-judge haiku que SOLO corre con `ANTHROPIC_API_KEY`; 30 golden cases swim (18 generate / 8 refine / 4 adversariales LLM01/LLM09) en `evals/golden/s1-swim/` + fixtures sintéticos en `evals/fixtures/` (modo sin key: 30/30 verde, exit 0) + `evals/baseline.json` versionado (`judge.avgScore` null hasta la 1ª corrida real, que debe fijarlo en su mismo PR) + reportes en `evals/reports/<fecha>-<sha>.json`; Router v2 §6: `decideFallback` restaurado CON caller real en `agentic-loop.ts` (2 fallos del mismo tipo — tool-JSON inválido o validador en rojo — escalan tier y rehacen la ronda; el contador del tipo escalado se resetea al subir), `routing-policy.ts` versionado (tier inicial por superficie), SSE `metadata.escalated` (aditivo) y `siku_turns.escalated` persistido (`tier` = inicial de la política, `model` = final); tests del escalado con cliente Anthropic mockeado + guardas del golden set en `apps/web/tests/unit/siku/`. **Desviaciones:** (a) `material-style-matrix.ts` + `sport-bike/run/strength.md` NO entregados — dependen del conocimiento de dominio de D3 y este doc prohíbe inventarlo; (b) el gate de CI (label `eval-required`) queda descrito pero sin workflow YAML aún — el token gh operativo no tiene scope `workflow`; añadirlo en un cambio propio al configurarse; (c) los tools de lectura AppApi (§9, transversal "se cablean en F2") se posponen a un cambio dedicado: exigen ejecutor async con el Bearer del usuario dentro del loop y verificación contra backend real, y no bloquean evals ni router — **→ ENTREGADO 2026-07-03 en su cambio dedicado (SIKU_SPEC v1.10): ver §9, gap cerrado.** | **D3:** sesión de trabajo para la tabla 7.4 completa + validar rúbricas del judge (su criterio metodológico ES el estándar de calidad) |
| **F3 — Pattern cache** (necesita volumen de F1 + gates de F2) · **✅ IMPLEMENTADA (2026-07-03, SIKU_SPEC v1.6)** — entregado: pattern_key §3.1 estampada en cada turno `generate` (migración `002_pattern_serving.sql`: columnas `siku_turns.sport` + `siku_turns.pattern_key`, ausentes del DDL §2.4 e imprescindibles para agregar accepts por patrón en SQL) · cortocircuito §3.3 en `stream/route.ts` ANTES de decidir tier y de tocar Anthropic — SOLO generate de primer turno en S1 con key exacta, patrón `active` y `kb_version` vigente; el turno servido emite `metadata {model:'pattern-cache', tier:'cached'}` (aditivo, clientes viejos intactos) y se persiste a 0 tokens en `siku_turns` + `usage_ledger.cache_hits++` + `hit_count` · promoción §3.2 y decay §3.4 en `_lib/pattern-cache.ts`, umbrales D4 por env con los defaults de este doc (`SIKU_PATTERN_MIN_DISTINCT_USERS=5`, `SIKU_PATTERN_MIN_WINDOW_DAYS=14`, `SIKU_PATTERN_MIN_ACCOUNT_AGE_DAYS=14`, `SIKU_PATTERN_MIN_USER_TURNS=3`, `SIKU_PATTERN_MAX_NEGATIVE_RATIO=0.20`, `SIKU_PATTERN_RETIRE_NEGATIVE_RATIO=0.25`, `SIKU_PATTERN_RETIRE_MIN_SAMPLES=8`, `SIKU_PATTERN_DECAY_DAYS=90`; kill switch `SIKU_PATTERN_CACHE=off`) · dashboard §3.5 = vista `siku_pattern_hit_rate_weekly` · tests con pg mockeado en `apps/web/tests/unit/siku/pattern-cache.test.ts`, incluidos los adversariales (1 usuario repitiendo 10 accepts NO promociona; 5 cuentas recién creadas NO promocionan). **Desviaciones:** (a) la promoción NO es cron Railway + endpoint interno (§3.2): es función invocable enganchada a `persistFeedback` (fire-and-forget al llegar feedback NUEVO), sin timers globales; el decay temporal se barre oportunísticamente en el mismo hook; (b) criterio 3 aproximado DENTRO del dominio SIKU (enmienda D6: no se pide nada a Pedro): antigüedad = primer `siku_turn` del usuario ≥ 14 días antes de su accept, y ≥ 3 turnos propios como proxy de "3 sesiones guardadas fuera de SIKU" (dato invisible para SIKU hoy); (c) criterio 4: el validador (0 errors y 0 warnings) se re-verifica inline al promocionar, pero la pata LLM-judge ≥ 4/5 NO corre inline — el harness es CLI y exige `ANTHROPIC_API_KEY`; se cableará cuando el judge tenga baseline real (F2); (d) la secuencia SSE del hit añade `tool_call`+`tool_frontend session.apply_blocks` a la lista literal de §3.3: sin él la propuesta cacheada no se puede aplicar (el modal de diff no abre) y el feedback post-servido de §3.4 jamás llegaría; como todo turno que acaba en frontend tool, no emite `done`; (e) la vista de hit-rate es sobre `siku_turns` y no sobre `usage_ledger` (§3.5): el ledger no distingue `request_kind`; (f) el texto del turno servido es interino (`PATTERN_CACHE_TEXT`) hasta que D4 fije el copy. | **D4:** confirmar umbrales de promoción (hoy env vars con los defaults N=5 usuarios/14 días/antigüedad — ajustables sin código) y el copy de la marca "patrón validado" en UI |
| **F4 — Memoria por atleta** · **✅ IMPLEMENTADA (2026-07-03, SIKU_SPEC v1.7) — TODO detrás del gate DPIA `SIKU_ATHLETE_MEMORY_ENABLED` (default OFF; D5 abierta ⇒ NO se enciende en prod)** — entregado: shape §4.1 como Zod estricto en `packages/siku/src/schemas/athlete-memory.schema.ts` (facts acotados, cero texto libre sin límite, `restrictions` solo `declared_by_user: true`) · bloque de prompt §4.2 en `packages/siku/src/prompt/memory-block.ts` (umbral `seen>=3` — `restrictions` declaradas entran siempre —, presupuesto ≤300 tokens con truncado por prioridad restricciones → preferencias por confidence·recencia → material → carga; `buildSystemPrompt` acepta `memoryBlock?`) · aprendizaje enganchado a `persistFeedback` en `_lib/athlete-memory.ts` (exige `consent_at`; retención 12 meses oportunista; topes por categoría) · `GET/DELETE /api/siku/memory` (requireSikuAuth + CORS + rate-limit `memory`; responden TAMBIÉN con el gate apagado — leer/borrar lo propio es derecho RGPD; DELETE = borrado total inmediato de la fila, un fallo de BD responde 503 y jamás un falso "borrado") · cliente `features/siku/api/memory.ts` + mocks MSW `memory.handlers.ts` (flujo ver→borrar→vacío recorrible en dev mock) · tests con pg mockeado en `apps/web/tests/unit/siku/athlete-memory.test.ts` (gate off = no-op total, umbral, ≤300 tokens, e2e "3 ediciones quitando PB → el fact entra al prompt"). Sin migración: `athlete_memory` ya estaba en `001_core.sql`. **Desviaciones:** (a) el extractor NO es job nocturno LLM (haiku): es un hook determinista fire-and-forget sobre `persistFeedback` (mismo patrón sin-cron que F3) que deriva facts SOLO de campos estructurados del `edit_diff` (material/zone/volume) — nunca de texto libre; el extractor LLM se enchufará en ese mismo punto tras la DPIA y con key operativa; (b) shape §4.1 ampliado: `equipment`/`load_response` llevan `{seen, last_seen}` (sin contador el umbral `seen>=3` y la retención §4.3 serían inaplicables ahí) y `restrictions` lleva `declared_at`; (c) `restrictions` hoy NUNCA se escribe (no existe superficie de declaración explícita en chat) — cumple "jamás inferido" por construcción; llegará con la UI de consentimiento; (d) UI de consentimiento/transparencia en Ajustes pendiente (necesita frame Figma + copy DPIA); el cliente y los mocks ya están; hasta esa UI no existe vía para crear la fila con `consent_at` ⇒ el aprendizaje es doblemente inerte; (e) el bloque de memoria NO entra en el prompt base que alimenta `kb_version`/`pattern_key` (es per-usuario y rompería la caché comunitaria F3), y con memoria activa el cortocircuito F3 se salta (la personalización gana a la caché). **Verificación:** e2e — usuario edita 3 veces quitando pull buoy → siguiente generación no lo propone. | **D5 (gate legal):** DPIA iniciada y consentimiento aprobado ANTES de activar en prod (§12.2) — hasta entonces `SIKU_ATHLETE_MEMORY_ENABLED` queda OFF |
| **F5 — Cierre del círculo** · **✅ IMPLEMENTADA la pata de motor (2026-07-04, SIKU_SPEC v1.12)** — entregado: **S2 comunitario sobre pattern cache** (firma discreta del snapshot `dailyContextSignature` en `@tv/siku/daily` — buckets deporte/nivel/objetivo/carga semanal/década de edad/calendario próximo, cero PII —; `pattern_key` §3.1 con `request_kind='daily'` estampada en cada turno S2 orgánico y la firma como `context_bucket`; cortocircuito comunitario en `/daily` tras la caché per-user, sirve a 0 tokens incluso sin API key con `model_tier:'cached'`; candidato/promoción/decay reutilizan TODO el anti-poisoning §3.2 en la MISMA tabla `pattern_cache` — accepts S2 = `accepted` de la CTA o `rating +1`, criterio 4 = Zod estricto de la recomendación) · **límites reales sobre `usage_ledger`** (`_lib/token-budget.ts`: tope de output tokens/día/usuario aplicado en /stream y /daily, default 500K por `SIKU_DAILY_TOKEN_BUDGET` — la frase "no se cuenta nada" quedó obsoleta con F1; ahora se cuenta Y se aplica) · **feedback del widget S2** (plumbing: `turn_id` propagado al widget + CTA click = `accepted` vía `features/home/api/siku-feedback.ts`; pulgares esperan frame Figma). **Pendiente de F5:** revisión de `routing-policy.ts` con 3 meses de datos reales (necesita la key encendida) y la revisión trimestral. | Revisión trimestral de métricas con Carles |

Orden con dependencias reales: F1 alimenta a todo; F2 gatea F3 (criterio 4 de promoción usa el harness); F4 es independiente de F3 pero bloqueada por legal. F1+F2(fixtures) no necesitan `ANTHROPIC_API_KEY`.

Transversal a F2–F5: los tools de lectura sobre endpoints reales del AppApi (§9 — perfil, zonas, calendario) se cablean en F2. **[Enmienda Carles 2026-07-03 — D6 ANULADA]: SIKU no pide NADA a Pedro.** Los datos sin endpoint se resuelven dentro del dominio SIKU: el cliente empuja el contexto que ya tiene, y lo demás entra por endpoints de ingesta propios al Postgres de SIKU.

---

## 9. Acceso a datos — "que SIKU pueda leer todo"

**Regla de arquitectura innegociable:** los tools de SIKU leen datos de producto **proxiando los endpoints del AppApi de Pedro con el Bearer del usuario** (mismo token que ya verifica `_lib/auth.ts`). NUNCA lectura directa de la BD del backend — rompería el boundary modular y la excepción de ownership v1.3 cubre solo la persistencia PROPIA de SIKU (feedback/patrones/memoria), no el dominio de Pedro. El Postgres de SIKU jamás replica datos de dominio: solo lo que SIKU genera y aprende.

**⭐ CARGA/FATIGA REAL — vía ingesta propia (implementado 2026-07-05, SIKU_SPEC v1.13).** El dato de mayor palanca que faltaba (forma/fatiga: TSB/CTL/ATL, volumen 7d, última sesión) NO existe como endpoint del AppApi (los módulos `Monitoring`/`TrainingResult` no exponen nada). Solución dentro del dominio SIKU, sin pedir NADA a Pedro (D6 anulada): **el cliente empuja la carga que ya tiene** (el dashboard ya la calcula) a `POST /api/siku/ingest/load` → tabla propia `athlete_load` (migración 006). S2 (`/daily`) y el tool `athlete.get_load` (S1) la leen de ahí. Cuando el backend real compute estas métricas, el cliente empuja números reales sin que SIKU cambie. Cero PII: solo agregados, jamás GPS/FC crudos.

Inventario exhaustivo (cruzado 2026-07-03 contra `backend/src/Apps/AppApi/Endpoints/**` — los únicos grupos montados hoy son `auth`, `users/me`, `onboarding`, `user-contracts`, `visibility`, `metrics`, `activities`; los módulos `Monitoring`, `TrainingPlanning`, `TrainingResult`, `WorkoutLibrary` existen como módulos pero **no exponen ningún endpoint en AppApi**):

| Dato que un asistente de élite necesita leer | Fuente real hoy | Cómo lo lee SIKU | Gap |
|---|---|---|---|
| Perfil del atleta (idioma, unidades, fecha nac., nivel) | ✅ Real: `GET /api/v1/users/me/profile` | Proxy con Bearer (tool `athlete.get_profile` ✅ cableado, filtrando PII: NUNCA nombre/email al prompt, §12.1) | — |
| Deportes del atleta + deporte principal | ✅ Real: `GET /api/v1/users/me` (access+profile) / `POST /sports` | Proxy | — |
| Zonas de entrenamiento por deporte | ✅ Real: `GET /api/v1/users/me/sports/{sportProfileId}/zones` | Proxy (tool `athlete.get_zones` ✅ cableado) — **clave para élite**: hoy el prompt habla de Z1..Z5 genéricas sin saber las zonas REALES del atleta | — |
| Cuestionario deportivo del onboarding (experiencia, objetivos, disponibilidad) | ✅ Real: `PUT /api/v1/onboarding/sport-questionnaire` (write) + `GET /onboarding/progress` | Hoy no hay GET de las respuestas → gap de lectura | **Dominio SIKU:** el cliente empuja las respuestas (las tiene al completar el cuestionario) a `athlete_memory` vía endpoint propio — sin pedir nada |
| Calendario de actividades programadas | ✅ Real: `GET /api/v1/activities/calendar?fromUtc&toUtc` | Proxy (tool `calendar.get_upcoming` ✅ cableado) | — |
| Métricas compartidas por contrato (coach→atleta) | ✅ Real: `GET /api/v1/metrics/{ownerUserId}` + visibilidad (`/visibility/planning|metrics|library`) | Proxy respetando contratos — S4 multi-atleta DEBE pasar por aquí (cubre el riesgo LLM02 de bleed entre atletas) | — |
| Planning completo (macro/meso/micro, temporadas) | ⚠️ Solo mock FE: `usePlanningCreatorStore` + MSW (`features/planning/seasons/`) — módulo `TrainingPlanning` sin endpoints | Hoy: frontend tool `planning.get_state` (lee Zustand, ya diseñado §7.2 del spec). El server no puede leerlo por su cuenta | **Dominio SIKU (permanente):** el estado viaja en `SikuContext` desde el cliente — sin dependencia externa |
| Contenido de sesiones (bloques/ejercicios) + biblioteca | ⚠️ Solo mock FE: `session-editor-store` (INITIAL_BLOCKS) — `TrainingSession` solo expone configure/schedule, `WorkoutLibrary` nada | Hoy: `context.activeSessionBlocks` (cliente). Histórico de sesiones generadas por SIKU: **lo servimos nosotros** desde `siku_turns.output_blocks` | Histórico propio = Postgres SIKU ✅; biblioteca real = Pedro (futuro) |
| CTL/ATL/TSB + series de carga | ⚠️ Solo mock FE: `HomeTrainingLoadSchema` (dashboard contract MSW) — módulo `Monitoring` sin endpoints AppApi | Hoy: `context.currentLoadMetrics` (3 números que el cliente inyecta). Sin serie temporal real no hay S4 ni S2 serios | **Dominio SIKU:** ingesta propia — la plataforma de monitoring (consumidora S5) EMPUJA la serie a `POST /api/siku/ingest/load` (Postgres SIKU); interin el cliente envía `currentLoadMetrics` en contexto |
| Sesiones completadas + resultados (adherencia plan-vs-real) | ❌ No existe en ningún sitio (módulo `TrainingResult` vacío de endpoints; FE tampoco lo mockea como histórico consultable) | — | **Dominio SIKU:** entrarán por endpoint propio de reporte de sesión completada (fase futura); hoy la señal de adherencia parcial la da nuestro `feedback_events` |
| Feedback subjetivo del atleta (RPE, sensaciones, sueño) | ❌ No existe | — | **Pedro** si entra en producto; el feedback SOBRE SIKU (aceptar/editar/rechazar) es nuestro y ya está en §2 |
| Preferencias/restricciones aprendidas por SIKU | ❌ No existe (es lo que este doc crea) | Postgres propio: `athlete_memory` (§4) | Nuestro ✅ |
| Historial de chat SIKU (OQ-SIKU-04) | ❌ No existe (memoria del cliente, max 20 turnos) | Postgres propio: `siku_turns` lo resuelve de facto (v1.3 lo permite) | Nuestro ✅ |

**Implementación del proxy — ✅ CABLEADO (2026-07-03, SIKU_SPEC v1.10).** Tools servidos: `athlete.get_profile` (GET `/users/me/profile` — poda PII por construcción: schema Zod whitelist, la fecha de nacimiento se reduce a `age`), `athlete.get_zones` (GET `/users/me/sports/{sportProfileId}/zones`) y `calendar.get_upcoming` (GET `/activities/calendar?fromUtc&toUtc`, ventana default 7 días, tope 25 eventos) — endpoints verificados contra `backend/src/Apps/AppApi/**/Endpoints`. Handlers en `packages/siku/src/tools/athlete-data.ts` (fetch con Bearer VERBATIM, timeout 5s, respuesta re-validada con Zod laxo-suficiente y PODADA al formato token-eficiente de §10.2 — nunca el JSON crudo del backend al prompt); definiciones en `registry.ts` (`ATHLETE_DATA_TOOLS`, `executesOn: 'server'`). Registro CONDICIONAL: el loop los añade a la surface solo si recibe `RunSikuLoopOptions.appApi` (patrón openModel §6.3), que `_lib/app-api-proxy.ts` construye únicamente con la env `SIKU_APPAPI_BASE_URL` (base CON `/api/v1`; en beta → beta-app-api) — sin la env el modelo ni los ve y el camino actual queda bit-a-bit. Un fallo del proxy (401, timeout, shape roto) es `tool_result is_error` compacto: el modelo sigue sin ese dato, jamás rompe el stream y NO cuenta para el escalado §6.1 (no es señal de capacidad del tier). Nota de naming: el tool de calendario se entregó como `calendar.get_upcoming` (namespace propio: la agenda no es un atributo del atleta), no el `athlete.get_calendar` que este doc esbozó. Verificación: 3 golden cases `dat-*` (+fixtures) en el eval harness, tests con fetch mockeado en `apps/web/tests/unit/siku/athlete-data-tools.test.ts`, turno demostrable en el mock MSW de apps/web ("¿cuáles son mis zonas?").

---

## 10. Formato de extracción/intercambio — decisión razonada por capa

Respuesta corta a la pregunta de Carles: **JSON no es "el" formato — es el formato de contrato; dentro del prompt gana el formato más denso en tokens que el modelo lea sin ambigüedad.** Cuatro capas, cuatro decisiones:

### 10.1 Tools ↔ modelo: JSON compacto validado con Zod (mantener — ya es el patrón)

Es lo que `agentic-loop.ts` hace hoy y es correcto: JSON Schema guía al modelo, Zod valida estricto al recibir, `is_error` permite retry/autocorrección, y `JSON.stringify` sin pretty-print (los espacios/indentación son tokens tirados). Única mejora: en `tool_result` de `session.generate`, devolver al modelo `notation_preview` + `warnings` pero **no** re-serializar los `blocks` completos que él mismo acaba de emitir (los tiene en su tool_use; devolvérselos duplica ~1.000 tokens por ronda).

### 10.2 Contexto en prompt: formato por tipo de dato, medido en tokens

Ejemplo real con nuestro shape (sesión swim de 3 bloques / 9 nodos, estimación tiktoken-aproximada):

| Opción | Tokens aprox. | Veredicto |
|---|---|---|
| `SessionBlock[]` JSON crudo (con `id`, `expanded`, `selected`, `children:[]`, nulls) | ~1.700 | ❌ 60% del coste son campos de UI que no influyen en el razonamiento |
| JSON podado (sin ids/flags UI/nulls, claves cortas) | ~650 | ✅ **para datos que el modelo debe MUTAR** (refine necesita re-emitir la estructura exacta → los `id` sí se conservan ahí) |
| Notación SIKU V5 (`renderNotationPreview`) | ~180 | ✅ **para datos que el modelo solo debe ENTENDER** (sesiones históricas, ejemplos en KB) — es nuestra DSL, 9× más densa que el JSON crudo, y el KB ya le enseña a leerla |
| Serie CTL/ATL/TSB 60 días como JSON array de objetos | ~1.300 | ❌ |
| Misma serie como tabla CSV (`fecha,ctl,atl,tsb` una línea/día) | ~600 | ⚠️ aceptable |
| Serie downsampled semanal en CSV + último valor diario exacto | ~110 | ✅ **para series temporales** — la tendencia semanal es lo que informa la decisión de carga, el día a día es ruido |

Regla operativa: **mutar → JSON podado con ids; entender → notación V5; series → CSV semanal downsampled.** Se implementa en `packages/siku/src/prompt/context-formatters.ts` (nuevo, funciones puras testeadas con snapshot de recuento de tokens).

### 10.3 Persistencia propia (Postgres): columna tipada para lo consultable, JSONB para payloads

Criterio de corte: **si una query lo filtra/agrega/indexa → columna; si solo se guarda y se recupera entero → JSONB.** Aplicado tabla por tabla (coherente con el DDL de §2.4):

| Tabla | Columnas tipadas (se consulta por ellas) | JSONB (payload opaco) |
|---|---|---|
| `siku_turns` | `user_id, surface, request_kind, tier, model, escalated, prompt_hash, context_bucket, validator_*, *_tokens, kb_version, created_at` — todas alimentan métricas/promoción/router v2 | `output_blocks` (snapshot a servir tal cual), `tool_calls` (audit trail: se lee entero, no se filtra por tool en SQL — si algún día hace falta, índice GIN y listo) |
| `feedback_events` | `turn_id, user_id, kind, rating, created_at` — la promoción agrega por ellas | `edit_diff` (lista `IRDiff` que solo consume el extractor de memoria) |
| `usage_ledger` | TODO tipado (`user_id, day, model, tokens, turns, cache_hits`) — es una tabla de agregación pura, JSONB aquí sería un error | — |
| `pattern_cache` | `pattern_key, sport, request_kind, context_bucket, status, distinct_accepting_users, hit_count, post_serve_*, kb_version` — el matching y la promoción viven en SQL | `blocks` + `notation_preview` (el patrón servido, opaco) |
| `athlete_memory` | `user_id, consent_at, updated_at` | `facts` (shape Zod §4.1; se lee entero por PK en cada request — 1 SELECT, cero queries internas al JSON) |

### 10.3.1 Catálogo de capacidades ↔ schema (auditoría 2026-07-03, petición Carles)

Cada capacidad de SIKU debe ser consultable en SQL sin escarbar JSONB a mano. Estado tras la migración `003_capability_analytics.sql`:

| Capacidad (catálogo) | Dónde se ejecuta | Tabla / vista de análisis |
|---|---|---|
| Tokens usados / coste por usuario | `runSikuLoop` → `persistTurn` | `usage_ledger` (F1) — tipada, agregación pura |
| Interacción con el usuario (turnos + feedback) | `/stream` + `/feedback` | `siku_turns` + `feedback_events` (F1) |
| Crear/refinar/validar sesiones (tools S1) | `session.generate/refine/validate` | `siku_turns` (request_kind, validator_*, output_blocks) + **`siku_tool_usage_weekly`** (003) |
| **Info de la plataforma** (`platform.info`, tool independiente) | server tool determinista sobre `kb/platform-guide.md` | `siku_turns.tool_calls` (audit §12.3) agregado en **`siku_tool_usage_weekly`** (003) |
| Patrones comunitarios (servir sin LLM) | cortocircuito F3 en `/stream` | `pattern_cache` + `siku_pattern_hit_rate_weekly` (002) |
| Memoria por atleta | hook F4 sobre `persistFeedback` | `athlete_memory` (1 fila/usuario, gate DPIA) |

La vista `siku_tool_usage_weekly` (semana × surface × tool → calls, turns, usuarios distintos) cierra el gap "¿cuánto se usa cada capacidad?": es una vista sobre `siku_turns.tool_calls` (LATERAL `jsonb_array_elements`), sin duplicar datos — el audit trail sigue siendo la única fuente. Si el volumen algún día lo exige: índice GIN o vista materializada, con datos en la mano.

**Nota `platform.info`:** su KB (`packages/siku/src/prompt/kb/platform-guide.md`, derivado de `apps/web/docs/functional/*.md`) NO entra en el system prompt base — se sirve bajo demanda como tool_result. Así no altera `kb_version` (no invalida el pattern cache F3) ni el presupuesto de tokens del prompt (§8.3 del spec).

### 10.4 Export / interoperabilidad (app externa, S5 MCP): JSON con schemas Zod versionados

Un único contrato: los schemas de `packages/siku/src/schemas/**` son la fuente de verdad, exportados con campo `schema_version` (`'1'` inicial) en las respuestas de `/api/siku/*` nuevas. La app externa y S5 MCP consumen exactamente los mismos tipos (`@tv/siku` ya se diseñó sin dependencia de Next.js para esto, §2.4 del spec); MCP además publica su JSON Schema derivado de Zod (`z.toJSONSchema`). Nada de CSV/protobuf/formatos ad-hoc entre servicios: la densidad de tokens (10.2) es un problema del prompt, no del wire — en HTTP comprimido, JSON legible y validable gana.

---

## 11. Riesgos de este diseño (honestidad)

- **Volumen:** con pocos usuarios beta, el pattern cache tardará meses en promocionar su primer patrón (5 usuarios distintos + 14 días). Correcto y asumido: mejor lento que envenenable. El valor temprano viene de F1/F2, no de F3.
- **Postgres nuevo = pieza de infra a operar** (backups, migraciones). Mitigación: Railway Postgres gestionado, 5 tablas, migraciones planas versionadas.
- **El extractor de memoria (F4) puede alucinar facts.** Mitigación: schema Zod forzado, umbral `seen>=3`, transparencia total al usuario (puede ver y borrar), y `restrictions` nunca inferido.
- **kb_version invalida patrones a cada retoque del KB.** Es el comportamiento deseado (un patrón validado contra metodología vieja no es de fiar), pero implica que el KB debe estabilizarse (F2) antes de acumular caché (F3) — otro motivo del orden de fases.
