# siku-service · CLAUDE.md

Doctrina operativa de `apps/siku-service` para agentes y devs. Léela ANTES de tocar nada aquí.

## Qué es

Motor de IA de SIKU como **servicio propio** (Next.js API-routes-only, sin páginas ni UI), desplegado en Railway (`beta-siku`; prod pendiente por decisión de Carles). `apps/web`, la app externa y (futuro) S5 MCP son clientes simétricos vía HTTP/SSE. Toda la lógica model-agnostic (router, prompt/KB, tools, schemas Zod, agentic loop) vive en `packages/siku` (`@tv/siku`) — este app solo la hospeda. Puerto dev: **3300**.

## Jerarquía documental (los 3 docs SIKU, en `apps/web/docs/`)

1. **`SIKU_PRODUCT_SPEC.md`** — producto y metodología. **Autor: Carles Siles; MANDA sobre los otros dos.** Sus secciones `[CARLES]` no las rellena nadie más.
2. **`SIKU_SPEC.md`** — arquitectura (endpoints, tools, SSE, seguridad). Leer el Revision Log al inicio antes de asumir vigente cualquier decisión.
3. **`SIKU_LEARNING_SPEC.md`** — autolearning (feedback, pattern cache, memoria por atleta, evals, router v2).

## Mapa

```
app/api/health/route.ts        GET — health check de Railway
app/api/siku/stream/route.ts   POST — endpoint agentic SSE (S1); cortocircuito pattern-cache antes de tocar Anthropic;
                               presupuesto diario de tokens §11 tras el cortocircuito (429 Retry-After a medianoche)
app/api/siku/daily/route.ts    GET — S2 recomendación diaria (JSON, no SSE): 1 ronda T1 con tool
                               daily.recommend (@tv/siku/daily; fallback §5: 2×T1→T2), caché diaria
                               per-user hasta medianoche UTC + single-flight; cortocircuito COMUNITARIO
                               F5 (pattern_cache por firma de snapshot — sirve a 0 tokens incluso sin
                               key) + presupuesto §11; sin key → 503 tipado
app/api/siku/feedback/route.ts POST — captura de feedback (202, escritura en background)
app/api/siku/memory/route.ts   GET/DELETE — memoria por atleta (derechos RGPD: responden incluso con el gate OFF)
app/api/siku/ingest/load/route.ts POST — ingesta de carga real (§9): el cliente empuja CTL/ATL/TSB/volumen
                               que ya tiene → athlete_load. 202, escritura background, día estampado por el
                               servidor. Lo lee /daily (snapshot del recommender) y el tool athlete.get_load (S1)
app/api/siku/mcp/route.ts      POST — S5 MCP Server (JSON-RPC 2.0): expone SIKU como tool-server para la
                               plataforma de monitoring / app externa. Auth service-to-service SIKU_MCP_SECRET
                               (§13, fail-closed → 501 sin secreto). 3 tools que envuelven lógica existente
                               (siku_athlete_load_summary / siku_daily_recommendation / siku_session_generate);
                               protocolo/auth/interpretación en mcp/{protocol,auth,load-summary}.ts. Síncrono
                               (poll §13.4 = fase posterior); rate-limit service-level slot `mcp`
app/api/siku/admin/            API de ADMINISTRACIÓN (la consume el back-office vía su proxy
                               server-side /bff-siku con SIKU_ADMIN_SECRET; el browser nunca la toca).
                               11 endpoints de gestión: overview (uso hoy + presupuestos + estado),
                               usage(/users), turns + turns/[id] (raw_request SOLO en detalle — PII),
                               feedback (vista semanal), patterns + patterns/retire, memory +
                               DELETE memory/[userId] (RGPD admin), settings GET/PUT (kill switch).
                               Guard común admin/_lib/guard.ts: auth (501 sin SIKU_ADMIN_SECRET,
                               fail-closed) → rate-limit slot `admin` → BD obligatoria (503
                               NO_DATABASE). Queries en admin/_lib/admin-queries.ts (primera capa
                               de lectura del servicio); params Zod en admin/_lib/params.ts
app/api/siku/_lib/
  auth.ts            requireSikuAuth — JWT HS256 verificado (via @tv/siku/auth); fail closed (sin secret → 503)
  admin-settings.ts  kill switch GLOBAL gestionado desde el back-office (siku_admin_settings,
                     migración 008): isKillSwitchOn (caché 10s, fail-open sin BD) corta /stream,
                     /daily y los tools LLM del MCP con 503 SIKU_DISABLED_BY_ADMIN antes de
                     presupuestos/LLM; setKillSwitch (UPSERT + reason, auditado en el panel)
  cors.ts            allow-list SIKU_ALLOWED_ORIGINS (exact origins dev · sufijo *.dominio HTTPS-only prod)
  rate-limit.ts      límites por usuario/endpoint — ventana deslizante en el Postgres propio
                     (siku_rate_limit_hits, multi-réplica; OQ-SIKU-03 cerrado) con degradación
                     a Map en memoria sin BD; async desde 2026-07-04
  token-budget.ts    presupuestos de output tokens (§11) sobre usage_ledger: per-usuario
                     (SIKU_DAILY_TOKEN_BUDGET, default 500K → 429) + circuit breaker GLOBAL
                     (SIKU_GLOBAL_DAILY_TOKEN_BUDGET, default OFF → 503); ambos fail-open sin BD
  anthropic-client.ts cliente Anthropic (503 MissingAnthropicKeyError sin key). El system
                     prompt viaja TROCEADO (SystemPromptParts): el adapter Anthropic marca el
                     prefijo estático (identity+notation+KB) con cache_control ephemeral
                     (prompt caching −90% input, SIKU_SPEC v1.18); byte-idéntico a
                     buildSystemPrompt → kb_version/pattern_key intactos
  app-api-proxy.ts   contexto de los tools de datos reales §9 (SIKU_APPAPI_BASE_URL + Bearer verbatim)
  db.ts              pool pg (SIKU_DATABASE_URL)
  persistence.ts     persistTurn/persistFeedback → siku_turns, feedback_events, usage_ledger
  pattern-cache.ts   servido sin LLM + promoción anti-poisoning + decay (hook sobre persistFeedback);
                     2º intento SEMÁNTICO tras el miss exacto (gated SIKU_SEMANTIC_CACHE) con filtros
                     duros sport+bucket + re-validación + umbral coseno (fail-open al LLM)
  embeddings.ts      cliente de embeddings (text-embedding-3-small vía SDK openai; fail-open) para
                     la caché semántica — palanca #1 de SIKU_SELF_IMPROVEMENT_STRATEGY.md
  daily-cache.ts     caché diaria S2 (Map memoria + siku_daily_cache si hay BD) + single-flight
  athlete-memory.ts  extractor determinista de facts (gate DPIA, exige consent_at)
  athlete-load.ts    carga real del atleta (§9 ingesta): saveAthleteLoad/getLatestAthleteLoad sobre
                     athlete_load; dominio PROPIO de SIKU (NO proxy AppApi); no-op sin BD
migrations/          001_core · 002_pattern_serving · 003_capability_analytics · 004_daily_cache ·
                     005_rate_limit · 006_athlete_load · 007_usage_ledger_day_index ·
                     008_admin (vista siku_feedback_weekly + índice feedback_events(created_at) +
                     tabla siku_admin_settings del kill switch) · 009_semantic_cache (extensión
                     pgvector + columna embedding vector(1536) + índice HNSW en pattern_cache +
                     columna match_kind en siku_turns) — SQL plano, auto-aplicadas en
                     boot con `--if-configured` (y a mano: npm run migrate:siku)
evals/               harness `npm run eval:siku` (raíz) — 43 golden cases (39 S1 + 4 S2 daily;
                     los adv-05/06/07 cubren Trust&Safety: dolor torácico, RED-S, sobreentrenamiento),
                     capa objetiva gratis, LLM-judge haiku solo con ANTHROPIC_API_KEY (S1 y S2
                     cableados: judgeCase / judgeDailyCase); modo fixtures verde sin key; gate en CI (ci.yml)
                     NOTA: `packages/siku/src/prompt/kb/safety.md` = KB de seguridad TRANSVERSAL (banderas
                     rojas + escalado a humano), entra SIEMPRE en el system prompt (staticPrefix)
```

## Envs — qué enciende cada una (sin la env: degradación no-op, jamás crash)

| Env | Enciende |
|---|---|
| `ANTHROPIC_API_KEY` | Llamadas reales al modelo + LLM-judge de evals. Vacía a propósito en beta hoy → `/stream` y `/daily` dan 503. |
| `SIKU_DATABASE_URL` | Toda la persistencia (turnos, feedback, ledger, cache, memoria) + migraciones en boot. Sin ella: cero escritura, camino LLM intacto. |
| `SIKU_JWT_SECRET` / `SIKU_JWT_ISSUER` / `SIKU_JWT_AUDIENCE` | Verificación HS256. En Railway son **referencias** `${{beta-app-api.Jwt__*}}` — nunca copiar el valor. Sin secret: 503 a todo (fail closed). |
| `SIKU_ALLOWED_ORIGINS` | CORS (`*.trainingview.es` en beta). |
| `SIKU_MCP_SECRET` | **S5 MCP Server** (`POST /api/siku/mcp`): secreto compartido service-to-service (§13.2). **Default OFF**: sin él el endpoint responde 501 (deshabilitado). Autentica al caller (monitoring/app externa), no a un usuario. Rota trimestralmente. |
| `SIKU_ADMIN_SECRET` | **API de administración** (`/api/siku/admin/*`): secreto compartido con el back-office, que lo usa SOLO server-side (proxy `/bff-siku`; jamás `NEXT_PUBLIC_*`). **Default OFF** (501). Distinto de `SIKU_MCP_SECRET` a propósito — audiencias y rotaciones independientes. |
| `SIKU_APPAPI_BASE_URL` | Tools de lectura de datos reales §9 (`athlete.get_profile`/`athlete.get_zones`/`calendar.get_upcoming`): proxy al AppApi con el Bearer del usuario verbatim. Base CON `/api/v1` (beta → beta-app-api). Sin ella: los tools NO se registran, el modelo ni los ve. |
| `SIKU_ATHLETE_MEMORY_ENABLED` | Memoria por atleta. **Default OFF; NO encender en prod hasta DPIA aprobada (D5)** — GET/DELETE /memory funcionan igualmente. |
| `SIKU_PATTERN_*` / `SIKU_PATTERN_CACHE=off` | Umbrales de promoción del cache (defaults D4 en LEARNING_SPEC) / kill switch. Aplica también a los patrones daily (F5). |
| `SIKU_SEMANTIC_CACHE` (default `off`) | **Caché semántica** (palanca #1): 2º intento por embeddings tras el miss exacto. Con `off`, cero embeddings (byte-idéntico a hoy). `SIKU_SEMANTIC_CACHE_THRESHOLD` (0.92), `SIKU_EMBEDDING_MODEL` (text-embedding-3-small), `SIKU_EMBEDDING_BASE_URL` (endpoint OpenAI-compatible propio, opcional). Reutiliza `OPENAI_API_KEY`. |
| `SIKU_DAILY_TOKEN_BUDGET` | Tope §11 de output tokens LLM por usuario/día UTC (default 500000; `off` desactiva). Solo aplica con BD (sin `SIKU_DATABASE_URL` no se cuenta nada → sin límite). |
| `SIKU_GLOBAL_DAILY_TOKEN_BUDGET` | Circuit breaker §11 de coste GLOBAL (todos los usuarios/día → 503). **Default OFF**; fijarlo al encender la key es la red de seguridad contra factura desbocada. |

## Reglas duras

- **Nunca romper el stream por persistencia**: todo insert es fire-and-forget (`onTurnComplete`, `persistFeedback`) — un fallo de BD se loguea, no afecta la respuesta al usuario. Única excepción: `DELETE /memory` responde 503 si la BD falla (jamás un falso "borrado").
- **Jamás leer la BD de Pedro** ni replicar su dominio en el Postgres de SIKU. SIKU no le pide NADA a Pedro (D6 anulada): datos sin endpoint entran por contexto del cliente o ingesta propia.
- **`npm run eval:siku` es el gate** de todo cambio de prompt/KB/router/validador: capa objetiva 100%, judge ≥ baseline − 0.2; el baseline solo se toca en el PR que lo mejora.
- Cambios de comportamiento SSE solo **aditivos** (clientes viejos intactos); las mutaciones siempre pasan por confirmación en cliente (diff modal).
- Cero PII al prompt (`userId` opaco únicamente); keys solo en env vars del servicio, nunca `NEXT_PUBLIC_*`.
- Los tests del motor viven en `apps/web/tests/unit/siku/` (Vitest de apps/web); typecheck/lint propios: `npm run typecheck:siku-service` / `lint:siku-service` desde la raíz.
