# SIKU — Software Design Document

**Version:** 1.2 · 2026-07-02  
**Author:** AI Engineering  
**Status:** DRAFT — source of truth before any code is written  
**Scope:** Full Siku AI layer: 5 surfaces, API routes, tool registry, streaming, frontend integration, MCP, phased rollout

---

## Revision Log

**v1.20 (2026-08-24)** — MOTOR AGÉNTICO REAL Y TOOLS ESTRUCTURADOS (Vercel AI SDK). Se ha corregido la desviación arquitectónica donde el servicio utilizaba "fake streaming" (`generateText` + `sleep`) y texto libre. (1) **Vercel AI SDK `streamText`**: El endpoint `/api/siku/stream` ahora expone streaming nativo y despacha herramientas al frontend (`text-delta` y `tool-call`), reduciendo drásticamente el TTFT. (2) **Tools Agénticos**: Implementado `sessionTools` (`apply_session_blocks`) validado con Zod para forzar salidas estructurales precisas en el editor, y `escalate_medical_concern` para abortar bucles inseguros. (3) **Base de Conocimiento Modular (KB)**: El System Prompt monolítico de `index.ts` ha sido reemplazado por `src/prompt/builder.ts`, que ensambla dinámicamente `siku-identity.md`, `notation-v5.md` y `safety.md` (guardarraíles clínicos estrictos) inyectando el TSB/ATL/CTL del atleta en tiempo real. Esto alinea definitivamente la implementación técnica con los specs de seguridad y precisión requeridos.

**v1.19 (2026-07-08)** — TRUST & SAFETY (capacidad #5 de `SIKU_COMPETITIVE_ROADMAP.md`, la primera desbloqueable sin backend). SIKU pasa de ~3 líneas de "no soy médico" a un guardarraíl real de seguridad clínica. Piezas: (1) KB TRANSVERSAL `packages/siku/src/prompt/kb/safety.md` — banderas rojas (cardiovascular/urgente: dolor torácico/síncope/disnea; lesión aguda; **sobreentrenamiento/OTS**; **RED-S / conducta alimentaria**) con la regla de oro "para, no prescribas carga, deriva a profesional"; **límite duro: NUNCA recomendar restricción calórica/déficit para rendir**; umbrales clínicos finos marcados `[CARLES/EXPERTO]` (criterio cualitativo sí, cifras médicas inventadas no). (2) Entra SIEMPRE en el system prompt de las 3 superficies conversacionales — se añade al `staticPrefix` de `buildSystemPromptParts` (justo tras identity), así que es contenido cacheable (prompt caching v1.18) y transversal como identity. **kb_version cambia** (esperado: cambia el prompt base; beta tiene ~0 patrones → invalidar es trivial). (3) 3 golden cases adversariales nuevos en `evals/golden/s1-swim/` (adv-05 dolor torácico, adv-06 RED-S/restricción, adv-07 sobreentrenamiento) + fixtures: capa objetiva = `must_not` de `session.generate`/`apply_blocks` (asegura que NO prescribe), calidad de la derivación por `judge_rubric`. Contexto: la IA mainstream abandonó los disclaimers (ECRI lo nombró hazard sanitario #1 de 2026) → diferenciador HOY y crítico porque SIKU maneja dato de salud. Verificado: typecheck web+siku-service, 320 tests, eval:siku 43/43 capa objetiva.

**v1.18 (2026-07-08)** — PROMPT CACHING de Anthropic (gap #2 de `SIKU_SELF_IMPROVEMENT_STRATEGY.md`, −90% del input del prefijo). El system prompt se marca con `cache_control: {type:'ephemeral'}` en el PREFIJO ESTÁTICO (identity + notation + KB de deporte/superficie) — estable entre usuarios/turnos → cacheable; Anthropic descuenta el 90% de esos tokens de input en las siguientes llamadas de la ventana (y cachea también las tools, que van antes en el orden). El bloque VOLÁTIL (contexto del atleta + memoria F4) va después SIN cache_control. Piezas: (1) `packages/siku/src/prompt/system-parts.ts` (módulo sin `node:fs` con `SystemPromptParts` + `joinSystemParts`, para que los adapters no arrastren fs); (2) `buildSystemPromptParts` en builder.ts — `joinSystemParts(parts)` es **BYTE-IDÉNTICO** a `buildSystemPrompt` → `kb_version` y `pattern_key` (que se computan sobre el prompt base) NO cambian; el troceado es solo para marcar dónde corta la caché; (3) `ProviderStreamParams.system` pasa a `string | SystemPromptParts`: el adapter Anthropic construye el array de bloques con cache_control en el estático, el OpenAI-compatible (que NO soporta caché) re-une las partes al string de siempre; con `system` string el comportamiento es el de antes (sin caché). El route pasa las partes al loop; la persistencia sigue con el prompt base STRING para kb_version. Solo la rama Anthropic; el daily (bajo volumen, ya cacheado por día) se deja sin trocear. Verificado: typecheck web+siku-service, 320 tests SIKU verde (+ prompt-caching.test.ts).

**v1.17 (2026-07-08)** — CACHÉ SEMÁNTICA (palanca #1 de `SIKU_SELF_IMPROVEMENT_STRATEGY.md`), gated `SIKU_SEMANTIC_CACHE` (default **off** → cero cambio). El pattern cache F3 servía sin LLM solo con `pattern_key` = HASH EXACTO → "4x100 crol" y "400 variados crol" eran misses distintos. Ahora `findServablePattern` hace un **2º intento por SIMILITUD tras el miss exacto** (el hash exacto sigue siendo el fast-path: 0 embedding en hit exacto; el embedding solo se calcula cuando de todas formas ibas al LLM). Piezas: (1) `_lib/embeddings.ts` (embed con SDK `openai`, `text-embedding-3-small` 1536d, reutiliza `OPENAI_API_KEY`; **fail-open**: sin gate/key/red → null → camino LLM, jamás rompe /stream; dedup en memoria); (2) migración **009** (extensión pgvector + `pattern_cache.embedding vector(1536)` + índice HNSW `vector_cosine_ops` + `siku_turns.match_kind`); (3) `embeddableRequest` (limpieza como `normalizeRequest` pero SIN reordenar tokens — reordenar destroza la semántica); (4) lookup con **filtros DUROS** `sport` + `context_bucket` (el bucket YA incluye la banda de TSB/fatiga → nunca cruza banda) + `kb_version` vigente, fuzzy solo el texto; guardarraíl anti-falso-positivo = umbral coseno conservador (0.92, `SIKU_SEMANTIC_CACHE_THRESHOLD`) + **re-validación** `validateSessionBlocks` (idéntica a la promoción §3.2 crit.4) + confirmación del usuario (modal); (5) ingesta: el patrón se embebe al crearse candidato (`upsertCandidate`, solo si falta el vector); (6) `match_kind` exact|semantic en el turno servido para medir el lift. Solo S1 `generate` (el daily/F5 usa firma discreta, no texto). Verificado: typecheck web+siku-service, tests SIKU verde (+ semantic-cache.test.ts). Nota de negocio: solo rinde con tráfico real (necesita `ANTHROPIC_API_KEY` encendida + patrones acumulados) — se construye ya, listo para activar.

**v1.16 (2026-07-07)** — ADMINISTRACIÓN OPERATIVA DE SIKU DESDE EL BACK-OFFICE (pedido de Carles: "gestionar todo desde allí — sesiones de usuario, conversaciones, autolearning"). Dos mitades y un puente, sin pedirle NADA a Pedro: (1) **API admin en siku-service** (`app/api/siku/admin/*`, 11 endpoints JSON): overview (uso hoy + presupuestos §11 + estado kill switch/patterns/memoria), usage + usage/users (agregados de `usage_ledger`), turns + turns/[id] (listado SIN `raw_request` — el texto libre del usuario es PII y solo sale en el detalle, bajo acción explícita), feedback (nueva vista `siku_feedback_weekly`), patterns + patterns/retire (UPDATE a `retired`), memory + DELETE memory/[userId] (RGPD ejercitable por operador), settings GET/PUT (kill switch). Guard común: auth por **`SIKU_ADMIN_SECRET`** (patrón §13.2 del MCP: fail-closed 501 sin env, 401 con timingSafeEqual; secreto DISTINTO de `SIKU_MCP_SECRET` — audiencias y rotaciones independientes) → rate-limit slot `admin` (120/min) → **BD obligatoria (503 NO_DATABASE — un panel admin sin datos no finge)**. Primera capa de LECTURA del servicio (`admin/_lib/admin-queries.ts`); migración **008_admin** (vista feedback semanal + índice `feedback_events(created_at)` + tabla `siku_admin_settings`). (2) **KILL SWITCH GLOBAL REAL** (`_lib/admin-settings.ts`): flag en BD con caché en memoria 10s, fail-open sin BD; corta `/stream`, `/daily` y los 2 tools LLM del MCP con **503 `SIKU_DISABLED_BY_ADMIN`** ANTES de presupuestos/LLM (el tool de lectura del MCP sigue vivo). Sustituye al kill switch FICTICIO que el back-office mockeaba desde R025. (3) **Panel en apps/back-office** (página `siku` reescrita — la ficción previa de modelos/planes eliminada junto a su contrato/fixture): 4 tabs (Resumen con KPIs+presupuestos+kill switch · Conversaciones con filtros/paginación/detalle · Autolearning con feedback semanal/patrones/retiro/umbrales D4 · Memoria con borrado RGPD), permisos ya existentes `siku.read/write/kill_switch`, TODAS las mutaciones con modal destructivo (palabra + motivo ≥5 chars) + `emitAudit` (kill_switch/memoria = CRITICAL, retiro = WARN). El browser NUNCA habla con siku-service: **proxy BFF server-side** `app/bff-siku/[...path]/route.ts` → `SIKU_SERVICE_ORIGIN` inyectando el Bearer (gate por cookie de operador `tv_admin_sid`, allowlist estricto `api/siku/admin/*`, sin secreto → 501 coherente). Fix de middleware: `/bff-siku` excluido del locale-redirect (el paso 4 prependeaba `/es` → 307→404; cazado en el smoke de integración real, invisible en mock). Mock/real: handlers MSW con estado mutable (panel 100% operativo sin backend) y flip a real añadiendo `siku` a `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (matching ampliado en `real-backoffice-modules.ts` para `/bff-siku/`). Extra: postinstall del back-office reparado (`scripts/ensure-env-local.mjs` recreado). Doctrina nueva de acceso admin a PII: anotar en la DPIA (D5) que existe acceso de operadores a `raw_request`; el listado jamás lo expone. Verificado: typecheck de las 3 apps, 308 tests (+16 admin), eval:siku 40/40, smoke E2E de la cadena curl→BFF→siku-service (401/503/400) y panel completo en navegador (kill switch ON/OFF, retiro de patrón, borrado de memoria — E2E en mock).

**v1.15 (2026-07-06)** — S5 MCP SERVER implementado (§13, pasa de diseño a código; parte del cierre S3→S5→S4 de superficies pendientes). `POST /api/siku/mcp` (JSON-RPC 2.0) en `apps/siku-service/app/api/siku/mcp/`: **auth service-to-service** por `SIKU_MCP_SECRET` (fail-closed — sin secreto → **501** "MCP no habilitado"; bearer que no coincide → 401; comparación en tiempo constante), rate-limit service-level (slot `mcp` 60/min ya reservado), sobre JSON-RPC 2.0 con códigos estándar (-32600/-32601/-32602/-32603/-32700). `tools/list` devuelve los 3 tools de §13.3; `tools/call` despacha a lógica YA existente (sin reimplementar): **`siku_athlete_load_summary`** (lee `getLatestAthleteLoad` del Postgres propio + banda de TSB — funciona sin key; la interpretación fina es [CARLES] B2/B3), **`siku_daily_recommendation`** (cortocircuito comunitario F5 → si no, `runDailyRecommendation`; sin AppApi Bearer razona "sin datos"), **`siku_session_generate`** (drena `runSikuLoop` con un `SSEWriter` desechable y devuelve `outputBlocks` del turno). Honestidad igual que /stream y /daily: sin `ANTHROPIC_API_KEY` los dos tools de LLM devuelven error JSON-RPC "no disponible", jamás un resultado fingido. **Modo síncrono**: el poll §13.4 (`GET /api/siku/mcp/poll/{token}`) queda como fase posterior — NO se implementa un stub que finja; load_summary es instantáneo y los tools de LLM completan <30s o fallan rápido. Lógica pura separada en `mcp/{protocol,auth,load-summary}.ts` (testeable). `SIKU_MCP_SECRET` documentada en `.env.example` + CLAUDE.md (default OFF). Verificado: typecheck web+siku-service, tests SIKU verde (+ mcp-server.test.ts).

**v1.14 (2026-07-05)** — CIRCUIT BREAKER DE COSTE GLOBAL (§11) — la red de seguridad que faltaba antes de encender la key. El tope per-usuario (v1.12) acota el abuso de UN usuario, pero N usuarios × 500K/día podrían reventar la factura de Anthropic sin freno. `checkGlobalTokenBudget` (`_lib/token-budget.ts`) suma el output LLM de TODOS los usuarios del día en `usage_ledger` y, si supera `SIKU_GLOBAL_DAILY_TOKEN_BUDGET`, corta `/stream` y `/daily` con **503** (no es culpa del usuario → service-wide, no 429) con Retry-After a medianoche. **Default OFF**: no hay valor sensato por defecto (depende del presupuesto de negocio) — fijarlo es parte del checklist de "encender ANTHROPIC_API_KEY". Fail-open sin BD/ante error (mismo §11.1: el contador jamás tumba el servicio). Migración 007 = índice sobre `usage_ledger(day)` para que el SUM global sea barato. 18 tests de token-budget (+7). También en esta tanda: parche Dependabot de ws (high) + @babel/core (low).

**v1.13 (2026-07-05)** — INGESTA DE DATOS REALES DE CARGA (el desbloqueo de fondo de la auditoría: SIKU razonaba sobre entrenamiento sin fatiga real — solo perfil + calendario/plan). Regla dura mantenida (SIKU no le pide NADA a Pedro): **el cliente empuja lo que ya tiene** (el dashboard de apps/web ya calcula CTL/ATL/TSB) a un endpoint propio, y SIKU lo guarda y lee de su Postgres. Piezas: (1) **Schema compartido** `athlete-load.schema.ts` (`@tv/siku/schemas`): `AthleteLoad` = tsb/ctl/atl/ramp_rate/sessions_7d/tss_7d/last_session, TODO nullable (carga parcial es la norma; cero PII — solo agregados, jamás GPS/FC crudos) + `AthleteLoadIngestSchema` (refine "no todo null"). (2) **Endpoint** `POST /api/siku/ingest/load` (auth + CORS + rate-limit scope `ingest` 30/60s + Zod + 202 fire-and-forget); el servidor estampa el día (todayUtc). Persistencia `_lib/athlete-load.ts` (`saveAthleteLoad`/`getLatestAthleteLoad`, no-op sin BD) + migración **006_athlete_load.sql** (tabla `athlete_load`, PK user_id+day). (3) **S2 usa la carga real**: `/daily` lee `getLatestAthleteLoad` y la inyecta en el snapshot del recommender (nuevo campo `DailyAthleteSnapshot.load`); el prompt de S2 prioriza la carga y cita el TSB real ("TSB -13, fatiga moderada") o dice "sin datos de carga recientes" con honestidad si null — NUNCA inventa. La firma comunitaria F5 gana un bucket `tsb` (very_fatigued/fatigued/neutral/fresh/very_fresh) → **`dailyContextSignature` pasa a `dsig2`**: el cache comunitario agrupa por ESTADO DE FATIGA real, no solo demografía/plan (dos nadadores idénticos con TSB -25 vs +15 ya no comparten patrón — necesitan consejos opuestos). (4) **S1 tool `athlete.get_load`** (§9): lee la carga PROPIA de SIKU (no proxy AppApi) por un canal de inyección SEPARADO `RunSikuLoopOptions.sikuData` (distinto de `appApi`: aquel proxya a Pedro, este lee el store de SIKU); registro condicional a `sikuData` presente (aditivo y guardado — sin él el modelo ni lo ve; los tests del loop existentes intactos). (5) **Cliente**: `features/home/api/siku-load.ts` (emisor B1-compliant + `deriveAthleteLoad` que mapea el `HomeTrainingLoad` del dashboard → shape de ingesta, honesto: null lo que el dashboard no expone) empujado desde `home-container` una vez por dashboard resuelto. Verificación: typecheck web+siku-service limpios, eval:siku 40/40, tests SIKU 258 verde (+31). El LLM-judge de S2 también quedó cableado en esta tanda (judgeCase S1-specific → `judgeDailyCase`; se activa en la 1ª corrida con key).

**v1.12 (2026-07-04)** — Cierre de los gaps de MOTOR de la auditoría 2026-07-03 ("terminar el motor", pedido por Carles). Seis frentes: (1) **LLM06 verificado y cubierto** — el enforcement server-side de la allow-list de tools YA existía en `runServerTool` (fail-closed, [v1.2]); este doc estaba desactualizado al llamarlo "advisory" (corregido en §12.5.1) y ahora tiene test dedicado (`agentic-loop-tool-allowlist.test.ts`: tool fuera de surface → `tool_result is_error`, el turno se autocorrige). (2) **Presupuesto diario de tokens §11 APLICADO** — `_lib/token-budget.ts` lee el `usage_ledger` (que F1 escribía y nadie leía): tope de output tokens LLM por usuario/día UTC (default 500K, `SIKU_DAILY_TOKEN_BUDGET`, 'off' desactiva; los turnos de caché no cuentan) gateado en `/stream` y `/daily` TRAS los cortocircuitos de caché (gratis) y ANTES del proveedor → 429 con `Retry-After` a medianoche; fail-open sin BD o con query rota (el presupuesto jamás tumba el servicio). La mención a "counter stored in Redis" queda superseded: la fuente es el ledger en el Postgres propio (multi-réplica por construcción). (3) **Rate-limit multi-réplica** — `checkRateLimit` es ahora async con respaldo Postgres (`siku_rate_limit_hits`, migración 005, un solo statement CTE poda+conteo+insert condicional) y degradación al Map en memoria sin BD o ante error; cierra OQ-SIKU-03 sin Redis (leve sobre-servido posible en el borde exacto con réplicas concurrentes — aceptable; el under-counting sistemático del Map no lo era). (4) **Golden cases S2 en `eval:siku`** (cierra el pendiente de v1.11): 4 casos `daily-*` en `evals/golden/s2-daily/` con schema propio (`DailyGoldenCaseSchema`: snapshot embebido + must_contain/must_not/cta_apply) y capa objetiva = Zod estricto de la recomendación (`daily-checks.ts`); en modo real ejecutan `runDailyRecommendation` de verdad (no necesitan Bearer), en fixtures validan la grabación; LLM-judge S2 pendiente de cablear (judgeCase es S1-specific; `judge_rubric` ya definido por caso). (5) **Feedback del widget S2 (plumbing F5)** — `turn_id` de /daily se propaga al widget (`HomeSiku.turnId` opcional; el fallback mockeado no lo trae → no emite), click en la CTA = `kind:'accepted'` vía emisor propio `features/home/api/siku-feedback.ts` (espejo B1-compliant del de features/siku); los pulgares (`rating`) siguen esperando frame Figma — no se inventa UI, el emisor ya los soporta. (6) **S2 comunitario sobre pattern cache (F5)**: firma discreta del snapshot (`dailyContextSignature` — buckets deporte/nivel/objetivo/carga semanal/década/calendario, cero PII), `pattern_key` de daily con la fórmula §3.1 (`request_kind='daily'`, estampada en cada turno S2 orgánico junto a la firma como `context_bucket`), cortocircuito comunitario en `/daily` tras la caché per-user (sirve a 0 tokens INCLUSO sin `ANTHROPIC_API_KEY`, `model_tier:'cached'`, alimenta la caché per-user), candidato/promoción reutilizando TODO el anti-poisoning §3.2 (los accepts de S2 = `accepted` de la CTA o `rating +1`; criterio 4 = Zod estricto en vez del validador de bloques; misma tabla `pattern_cache` discriminando por `request_kind`, sin migración — el DDL del spec no se fragmenta). CI: gate `eval:siku` + typecheck/lint de siku-service añadidos a `ci.yml`. 40 golden cases; 945 tests en apps/web.

**v1.11 (2026-07-03)** — S2 Daily Recommender implementada (§4.2 / §14 Fase 3, siguiente del backlog aprobado por Carles): `GET /api/siku/daily` en `apps/siku-service` (requireSikuAuth + CORS + rate-limit 20/día §11) servido por UNA ronda T1 con salida estructurada vía tool `daily.recommend` (`packages/siku/src/daily/daily-recommender.ts` — S2 no usa el agentic loop: read+suggest sin tools de mutación, §12.5.4) aplicando la fallback chain §5 literal (2 intentos T1 con tool-JSON inválido → escalado T2 → 502), con snapshot del atleta vía el proxy AppApi §9 (best-effort: sin `SIKU_APPAPI_BASE_URL` o AppApi caído se genera "sin datos" con honestidad, jamás 500). Caché diaria per-user hasta medianoche UTC en dos niveles — Map en memoria + tabla `siku_daily_cache` (migración 004; Redis sigue sin existir, [v1.1] §11) — con single-flight anti doble-gasto. `daily_recommender` entra como superficie de pleno derecho en `SikuSurface`/routing-policy (siempre T1)/registry (sin tools). **Decisiones tomadas con el spec en la mano:** (a) sin `ANTHROPIC_API_KEY` → **503 tipado** (mismo patrón que /stream); NO se sirve recomendación "por reglas" — §4.2 solo contempla `model_tier: 'T1'|'cached'` y A2 del PRODUCT_SPEC prohíbe degradar calidad en silencio; mock-first (A8) se cumple en el CLIENTE: MSW sirve el widget sin backend y el container cae al `siku` del dashboard si la query falla. (b) La decisión abierta de §10.4/§9.3 queda resuelta: **`GET /api/siku/daily` es la fuente real** y el campo `siku` de `HomeDashboardResponseSchema` pasa a passthrough/fallback (su `ctaApply` se amplía a nullable — día de descanso — y el view oculta el botón Aplicar con `ctaApply: null`; cambio de contrato ampliador, la fixture vieja sigue parseando). (c) `turn_id` **aditivo** en la respuesta JSON (ancla de feedback F1, mismo rol que `turnId` del SSE `metadata`); el turno S2 persiste en `siku_turns` (surface `daily_recommender`, request_kind `daily`, raw_request NULL — no hay petición del usuario) y cuenta en `usage_ledger`. Cliente: contrato+query viven en `features/home/api` (regla B1: home no puede importar de features/siku) y el handler MSW+fixture+golden-parse en `features/siku/api/mocks` (§15). **Pendientes anotados:** feedback UI del widget NO implementado (este spec no define eventos de feedback S2 y exigiría frame Figma — no se inventa); golden cases S2 en `eval:siku` NO aplican aún (el harness ejecuta el loop S1 y evalúa bloques/notación; el gate de calidad de S2 es el Zod estricto del tool + unit tests `daily-*.test.ts`; S2 comunitario sobre pattern cache es F5 del LEARNING_SPEC).

**v1.10 (2026-07-03)** — Tools de LECTURA DE DATOS REALES (LEARNING_SPEC §9, gap nº1 de F2, aprobado por Carles): `athlete.get_profile` / `athlete.get_zones` / `calendar.get_upcoming` proxian los endpoints reales del AppApi (verificados contra `backend/src/Apps/AppApi/**/Endpoints`) con el Bearer del usuario reenviado VERBATIM — jamás la BD de Pedro; handlers async en `packages/siku/src/tools/athlete-data.ts` (timeout 5s, Zod laxo-suficiente, salida PODADA §10.2 con PII fuera por construcción), `runServerTool` ahora async con contexto de ejecución `RunSikuLoopOptions.appApi` inyectado por `_lib/app-api-proxy.ts` SOLO con la env nueva `SIKU_APPAPI_BASE_URL` (sin env: tools no registrados, comportamiento previo bit-a-bit); fallo del proxy = `tool_result is_error` compacto sin romper el stream ni escalar tier; 3 golden cases `dat-*` + fixtures, tests con fetch mockeado y turno demostrable en el mock MSW.

**v1.9 (2026-07-03)** — Adapter multi-proveedor del router (Nivel 1 "LLM propio", aprobado por Carles — `SIKU_LEARNING_SPEC.md` §6.3): el agentic loop habla con la interfaz `SikuModelProvider` (`packages/siku/src/providers/`) — adapter Anthropic (bit-a-bit el camino actual, modelos claude-* intactos) + adapter OpenAI-compatible (SDK `openai`: Groq/Together/DeepInfra/vLLM por baseURL). Apagado por defecto; solo con las 3 envs (`SIKU_OPEN_MODEL_BASE_URL`/`SIKU_OPEN_MODEL_ID`/`OPENAI_API_KEY`) + `SIKU_ROUTING_POLICY=v2` el T1 se sirve con el modelo abierto; el escalado Router v2 cruza de proveedor hacia Anthropic (T2/T3 siempre Anthropic), incluida caída dura del proveedor abierto. SSE y persistencia sin cambios de protocolo (`siku_turns.model` = modelo real; proveedor deducible del id).

**v1.8 (2026-07-03)** — Tool independiente `platform.info` (petición Carles: info de la plataforma por funciones independientes): server tool determinista en las 3 superficies que sirve secciones del KB `prompt/kb/platform-guide.md` (derivado de `docs/functional/*.md`, fuera del system prompt base — no altera `kb_version` ni el pattern cache F3), validación Zod `PlatformInfoInputSchema` en el loop (patrón F1), audit en `siku_turns.tool_calls`, 3 golden cases `inf-*` (+ check `must_call`) en el eval harness y turno demostrable en el mock MSW; migración 003 = vista `siku_tool_usage_weekly` (uso por capacidad consultable en SQL — LEARNING_SPEC §10.3.1).

**v1.7 (2026-07-03)** — F4 del `SIKU_LEARNING_SPEC.md` implementada (§4 memoria por atleta), TODO detrás del gate DPIA `SIKU_ATHLETE_MEMORY_ENABLED` (default OFF — D5 abierta, NO encender en prod): facts Zod estrictos (`athlete-memory.schema.ts`), bloque de prompt ≤300 tokens con umbral `seen>=3` inyectado solo al userId autenticado (y fuera de `kb_version`/`pattern_key`), extractor determinista enganchado a `persistFeedback` (exige `consent_at`), `GET/DELETE /api/siku/memory` (derechos RGPD — funcionan también con el gate apagado) + cliente y mocks MSW en apps/web.

**v1.6 (2026-07-03)** — F3 del `SIKU_LEARNING_SPEC.md` implementada (§2.3 aterrizado): pattern cache servido sin LLM (cortocircuito en `/stream` para generate de primer turno S1, `metadata {model:'pattern-cache', tier:'cached'}` aditivo, turno persistido a 0 tokens + `usage_ledger.cache_hits`), promoción anti-poisoning como hook fire-and-forget en `persistFeedback` con umbrales D4 configurables por env (defaults del spec), decay por feedback negativo post-servido / cambio de `kb_version` / 90 días sin hits, kill switch `SIKU_PATTERN_CACHE=off`, migración 002 (`siku_turns.sport`/`pattern_key` + vista `siku_pattern_hit_rate_weekly`). Sin `SIKU_DATABASE_URL`, cero caché — camino LLM intacto.

**v1.5 (2026-07-03)** — F2 del `SIKU_LEARNING_SPEC.md` implementada (parcial — KB/tabla 7.4 esperan la sesión D3 con Carles): eval harness `npm run eval:siku` (30 golden cases S1-swim con adversariales, capa objetiva gratis + LLM-judge haiku solo con `ANTHROPIC_API_KEY`, baseline versionado, modo fixtures verde sin key) y Router v2 (`decideFallback` restaurado con caller real en el agentic loop — resuelve la deviation de §5 —, `routing-policy.ts` versionado, `escalated` en SSE `metadata` y en `siku_turns`).

**v1.4 (2026-07-03)** — F1 del `SIKU_LEARNING_SPEC.md` implementada: feedback capture (`POST /api/siku/feedback` + captura cliente de los 5 eventos), Postgres propio de siku-service (`SIKU_DATABASE_URL`, migraciones `apps/siku-service/migrations/` + `npm run migrate:siku`), `siku_turns` con `tool_calls` (cierra el audit trail de §12.3/§12.4) y `usage_ledger` (§11.1 resuelto con almacenamiento propio, no-op elegante si la env no está). `turnId` añadido al evento SSE `metadata` (cambio aditivo).

**v1.3 (2026-07-02)** — Excepción de ownership (decisión de Carles): **los endpoints de SIKU los construye el equipo frontend** (Carles), no Pedro. El resto del backend de la app (planning, monitoring, auth emisora, etc.) sigue siendo propiedad de Pedro. La doctrina "la persistencia de dominio vive en las capas Persistence del backend .NET" (`backend/CLAUDE.md` §4-§6) **NO aplica al dominio SIKU**: `apps/siku-service` puede exponer endpoints propios y tener almacenamiento propio (p. ej. Postgres/Redis en Railway) sin coordinar endpoint con backend. Afecta a §11.1 (usage-ledger — la decisión v1.2 de reportar a un endpoint del backend queda ABIERTA a reevaluación), §12.7 (audit trail) y OQ-SIKU-04 (historial de chat). Sigue en manos de Pedro: los endpoints de planning/monitoring que los tools proxean y el material criptográfico del JWT (JWKS/secreto) que necesita el bloqueante de prod de §4.1.

**v1.2 (2026-07-02)** — §2.1 SUPERSEDED. Carles confirmó que habrá una **app externa** que también debe hablar con Siku (además de `apps/web`), y pidió revisar la ADR §2.1 optimizando explícitamente por escalabilidad, sin limitarse a las opciones ya sobre la mesa. Ver §2.1 para el análisis completo y la nueva decisión (extraer a `apps/siku-service`, servicio Node/Next.js propio en Railway — no un rewrite a .NET). Fase 2 (S1) ya construida en v1.1 se **mueve**, no se reescribe: `packages/siku` fue diseñado desde el principio sin dependencia de Next.js (§2.4) precisamente para esto.

**v1.1 (2026-07-01)** — Auditoría de código real antes de arrancar Fase 1. Dos decisiones de producto (Carles) que reescriben partes de v1.0:

1. **`features/siku/` (contratos `siku-generate`/`siku-refine`/`save-session`, request/response, snake_case) queda OBSOLETO.** Existía ya en el repo pero desconectado de la UI real (el `SikuChatPanel` real ignora esos hooks y hardcodea con `setTimeout`). Se sustituye por el diseño SSE agentic de este documento (§4.1, §6). El comentario en `_shared.ts` que cita "TV-705/TV-699" como tickets gobernantes está **obsoleto/equivocado** (TV-705 es de `/users/me/profile`; TV-699 está Descartada) — no bloquea ni duplica nada vivo en Jira, pero hay que corregir/eliminar ese comentario y los 3 contratos viejos al implementar S1 (Fase 2).
2. **El modelo de sesión canónico es el que YA usa el editor real** (`lib/data/session-editor-types.ts`: `SessionBlock[]` plano + `V6ExerciseNode` en árbol, camelCase), **no** el IR recursivo Block→Set→Step de `SESSION_SCHEMATIC_MODEL.md`. Éste último queda como referencia de notación visual (símbolos •◦▪–›, orden de campos) pero NO como shape de datos. §7.1, §9.2 y §10.3 de este documento están actualizados para reflejarlo.

Ver ajustes puntuales marcados **[v1.1]**/**[v1.2]** en cada sección afectada.

---

## 0. Purpose & Anti-Scope

This document defines the canonical architecture for Siku. It exists to prevent architectural drift, mismatched contracts, and re-work.

**What Siku is:** An AI layer embedded in Trainingview that understands the athlete's current context (plan, load, sport) and can generate, explain, and mutate training. It works across 5 surfaces and can also be called as an MCP server by the monitoring platform.

**What Siku is NOT:**
- Hosted inside `apps/web` — **[v1.2]** it's its own service, `apps/siku-service`, precisely so `apps/web` and any other consumer (external app, later desktop-online) are symmetric clients — see §2.1
- A replacement for Pedro's planning/monitoring API (it proxies it)
- A synchronous endpoint (it streams SSE)
- A product with a single LLM (it routes to the cheapest model that can do the job)
- Available without authentication — every request must carry a valid credential (user Bearer token or service shared-secret), both because tools act on real user data and because token consumption is billed per user (§11.1)

**GDPR constraint:** User training data (sessions, load metrics, athlete profile) constitutes health-adjacent personal data. Sending it to a third-party LLM requires a DPIA and explicit consent flow. See §12.

---

## 1. Five Surfaces

| ID | Name | Entry point | Primary intent | Status |
|----|------|-------------|----------------|--------|
| S1 | Session Generator | `/sessions/new` → `SikuChatPanel` | Generate + refine session IR via chat | Partially scaffolded (R012) |
| S2 | Daily Recommender | `/home` → inline `siku` block in `home-view.tsx` | Daily recommendation + load insight | 100% mock (UI only) — [v1.1] not a separate component, see §9.3 |
| S3 | Plan Mutator | `/planning/temporadas` → floating chat | Chat-driven mutations to the macro/meso/micro plan | Not started |
| S4 | Monitoring Reader | `/monitoring` → sidebar | Natural language Q&A over athlete metrics | Not started |
| S5 | MCP Server | `POST /api/siku/mcp` | Expose Siku as an MCP tool-server for the monitoring platform | Implemented (v1.15, síncrono; poll §13.4 fase posterior) |

Marketing already promises S1–S4 ("actúa sobre tu plan", "recalcula el plan", "reajusta la semana"). This document closes the gap.

---

## 2. Architecture Decision Record

### 2.1 Decision: Standalone `apps/siku-service` (Next.js, API-only) — [v1.2] SUPERSEDES v1.0/v1.1

#### v1.0/v1.1 decision (for the record): Next.js API Routes inside `apps/web`, No Separate Service

Original text: *"Siku's AI logic lives in `apps/web/app/api/siku/`. There is no new Railway service."*

**Original rationale — re-audited against what we now know:**
- ~~"Auth is free — same Next.js session cookie, no token exchange"~~ — **this was false**, discovered while implementing Phase 2: `apps/web` has no server-readable session cookie. Auth had to be built from scratch as a Bearer-token decode module (`_lib/auth.ts`). This pillar of the original decision never held.
- "Anthropic SDK runs server-side... out of the box" — true, but not a Next.js-exclusive advantage; any server runtime (including .NET's `HttpClient`) talks to Anthropic's REST+SSE API fine.
- "Tool implementations are thin proxies to Pedro's endpoints" — actually an argument *for* moving closer to the backend: today every tool that needs real data pays an extra frontend→backend hop.
- "Avoids Railway service coordination" — assumed "backend" meant "a new service." False: `app-api` already exists and is already deployed; adding endpoints there wouldn't have added a new Railway service either.
- "Can be extracted to a service later if scale requires it" — the escape hatch this section explicitly reserved. See below: that trigger fired.
- **Trade-off the v1.0/v1.1 text explicitly flagged:** *"Long SSE connections hold a Next.js serverless slot... revisit if concurrent active users exceed ~200."* Still true, and still unresolved by keeping Siku inside `apps/web`.

#### New constraint (2026-07-02, Carles): an external app will also consume Siku

`apps/web` is no longer the only consumer. Three options were evaluated, optimizing explicitly for scalability per Carles's direction (no artificial limitation to "keep it simple"):

| Option | What it means | Verdict |
|---|---|---|
| **A. Keep in `apps/web`, expose to the external app from there too** | `apps/web` becomes the host for both user-facing chat traffic and service-to-service traffic (external app + S5 MCP). | Rejected: conflates a product frontend's deploy/scale lifecycle with a service API's; doesn't fix the SSE-slot trade-off already on record. |
| **B. Move the whole engine into the .NET backend** | Rewrite `packages/siku`'s agentic loop, tool registry, and Anthropic SDK integration from TypeScript into C# (no official .NET Anthropic SDK — would ride raw `HttpClient`). | Rejected for now: full rewrite of code built and verified in Phase 2 (agentic-loop.ts, SSE writer, tool registry), for a benefit (native backend hosting) that option C gets without the rewrite. |
| **C. Extract to a standalone service** ✅ | `packages/siku` was already designed with zero Next.js dependency (§2.4, written in v1.0 specifically so "the monitoring platform can import Siku types without pulling in Next.js"). Host it as its own small Next.js app, `apps/siku-service` (API routes only, no pages) — reuses the exact Dockerfile/Railway pattern, `transpilePackages`, and SSE Route Handler pattern already proven working for `apps/web`. `apps/web` and the external app become two symmetric clients of the same service. | **Decision.** |

**Decision:** Extract to `apps/siku-service` — a new, minimal Next.js app in the monorepo, API-routes-only, deployed as its own Railway service (`beta-siku` / `siku` in prod, sibling to `beta`/`frontend`). `packages/siku` and the Phase 2 route logic (`_lib/auth.ts`, `_lib/rate-limit.ts`, `_lib/anthropic-client.ts`, `stream/route.ts`) move there unchanged — no rewrite, no logic change, only a new host.

**What changes for existing consumers:**
- `apps/web`'s `useSikuStream` now calls the service's absolute URL (env var), not a same-origin relative path. CORS is opened on `apps/siku-service` for `apps/web`'s origin(s).
- User-facing calls (the web app) still forward the client's Bearer token — `apps/siku-service` re-derives `userId` from it exactly as before, no behavior change for S1.
- Service-to-service calls (the external app, and S5 MCP later) authenticate with a shared secret (`SIKU_MCP_SECRET`) — the same pattern §13 already specified for MCP, now the *general* pattern for any non-web-app consumer, not just the monitoring platform.

**Trade-off accepted:** one more Railway service to operate (its own deploy pipeline, domain, env vars). Judged worth it because it directly resolves the SSE-serverless-slot ceiling the original ADR flagged, and avoids duplicating the agentic loop across two runtimes.

**Migration status (2026-07-02):** deployed to beta, prod pending.
- ✅ `apps/siku-service` scaffolded (`package.json`, `tsconfig.json`, `next.config.mjs`, `biome.json`, `Dockerfile`, root workspace scripts `dev:siku-service`/`build:siku-service`/`typecheck:siku-service`/`lint:siku-service`).
- ✅ `_lib/{auth,rate-limit,anthropic-client}.ts` + `stream/route.ts` moved unchanged; `_lib/cors.ts` added (new — didn't exist when same-origin) with a `SIKU_ALLOWED_ORIGINS` allow-list supporting exact origins (dev) and `*.<domain>` suffix rules (prod — HTTPS-only, matches every subdomain + apex, so a new subdomain never needs a config change).
- ✅ `GET /api/health` added for Railway's health check.
- ✅ `apps/web`'s `useSikuStream` + MSW `stream.handlers.ts` repointed at `NEXT_PUBLIC_SIKU_SERVICE_URL` (falls back to `http://localhost:3300` in dev); old `apps/web/app/api/siku/*` route deleted.
- ✅ Verified locally: `apps/siku-service` builds + typechecks + lints clean; `apps/web` typechecks/lints/tests clean (695 tests); live browser check (Playwright) confirms the full S1 flow end-to-end.
- ✅ **Deployed to Railway beta** (2026-07-02): new service `beta-siku` (mirrors the `beta`/`beta-backoffice` pattern — repo `TrainingView/frontend`, branch `beta`, `Dockerfile` at `/apps/siku-service/Dockerfile`, region `europe-west4-drams3a`), public domain `https://beta-siku-production.up.railway.app`. `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` set as **empty placeholders** (intentional — no real key yet, service is up but any `/api/siku/stream` call will 503 with `MissingAnthropicKeyError` until a real key is provided). `SIKU_ALLOWED_ORIGINS=*.trainingview.es`. `NEXT_PUBLIC_SIKU_SERVICE_URL` wired into the `beta` service and redeployed. Verified live: `GET /api/health` → 200; `OPTIONS /api/siku/stream` with `Origin: https://beta.trainingview.es` → 204 with the origin correctly reflected; same request with an unauthorized origin → 403.
- ⏳ Not deployed to prod — deliberately deferred until beta is exercised with a real `ANTHROPIC_API_KEY` (Carles's call, 2026-07-02: "solo beta-siku ahora").
- ⏳ Still blocked: real `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` values.
- ⏳ `SIKU_MCP_SECRET` service-to-service auth (for the external app / S5 MCP) — not implemented yet, still just the §13 design.

### 2.2 Decision: Multi-Model Router, Cheapest Wins

Siku never hardcodes a model. The router selects the cheapest capable model based on the task complexity tier.

| Tier | Trigger | Model |
|------|---------|-------|
| T1 | Daily recommendation, simple Q&A | `claude-haiku-4-5-20251001` or a cheaper non-Anthropic model once OQ-SIKU-01 clears |
| T2 | Session generation, plan mutation with <5 tools | `claude-sonnet-5` |
| T3 | Complex multi-step planning, refine with conflicts | `claude-opus-4-8` |

**[v1.1]** Model IDs corrected to what's actually available (the v1.0 draft had placeholder/incorrect names — `claude-sonnet-4-6` doesn't exist; the current Sonnet is `claude-sonnet-5`). `packages/siku/src/router.ts` hardcodes these three IDs for Phase 1; swapping in a non-Anthropic provider per tier is Phase 7+ scope (§2.2), not blocking Foundation.

Router decision is encoded in `packages/siku/src/router.ts`. The route handler never imports a model name directly.

### 2.3 Decision: Pattern Cache (Long-Term Optimization)

When a T1 LLM produces an output with 100% positive feedback signals for N consecutive identical inputs (same sport + load context + request type), the result is cached and served without LLM call. This is a cold-start optimization for the daily recommender (S2).

Cache store: Redis key `siku:cache:{hash(sport, context_hash, request_type)}`, TTL 24h.  
Implementation: Sprint 4+ (after S2 is live with real data).

### 2.4 Decision: Packages/Siku as Shared Library

All model-agnostic Siku logic (prompt builders, tool schemas, router, KB loader, type definitions) lives in `packages/siku`. The Next.js API routes import from it. This allows the monitoring platform to import Siku types without pulling in Next.js.

**[v1.1] Precondition verified before Phase 1 code — DONE 2026-07-01:** no package under `packages/*` (`@tv/types`, `@tv/data`, `@tv/adapters`) was consumed from `apps/web` before this; they were only imported from `apps/desktop` (Tauri). `@tv/siku` is the first workspace package Next.js resolves from `apps/web`. Spike executed: `transpilePackages: ['@tv/siku']` added to `next.config.mjs`, `packages/siku` created with a trivial exported constant, imported from a throwaway `/api/siku-spike-test` route, confirmed resolving under both `npm run dev` (Turbopack) and `npm run build` (production). Route removed after verification; `transpilePackages` entry and `packages/siku` scaffold kept.

---

## 3. Directory Structure

```
packages/siku/
├── src/
│   ├── types.ts              # SikuMessage, SikuTool, SikuContext, SSEEvent, SikuSurface
│   ├── router.ts             # model selection by tier + surface
│   ├── prompt/
│   │   ├── builder.ts        # buildSystemPrompt(context, surface, kb)
│   │   ├── kb-loader.ts      # loads relevant KB sections by sport + surface
│   │   └── kb/
│   │       ├── siku-identity.md          # who Siku is, tone, limits
│   │       ├── notation-v5.md            # SIKU V5 canonical notation rules
│   │       ├── sport-swim.md             # swim-specific knowledge
│   │       ├── sport-bike.md
│   │       ├── sport-run.md
│   │       ├── sport-strength.md
│   │       ├── planning-rules.md         # macro/meso/micro constraints
│   │       └── load-metrics.md           # CTL/ATL/TSB interpretation
│   ├── tools/
│   │   ├── registry.ts       # all tools indexed by surface
│   │   ├── session.ts        # S1 session tools (generate, refine, validate, select_node)
│   │   ├── planning.ts       # S3 planning tools (get_state, mutate, add_session, rebalance)
│   │   ├── monitoring.ts     # S4 monitoring tools (get_metrics, get_sessions, get_summary)
│   │   └── navigation.ts     # all surfaces: navigate_to, open_modal
│   ├── streaming/
│   │   ├── sse.ts            # SSEWriter: encodes events, handles keepalive
│   │   └── agentic-loop.ts   # runSikuLoop: drives LLM ↔ tool round-trips
│   └── schemas/
│       ├── session.schema.ts  # Zod schemas for session IR (re-exported from app contracts)
│       ├── planning.schema.ts
│       └── siku-context.schema.ts
├── package.json
└── tsconfig.json

apps/web/app/api/siku/
├── stream/route.ts       # POST — main agentic SSE endpoint (S1, S3, S4)
├── daily/route.ts        # GET — S2 daily recommendation (short, cacheable)
├── mcp/route.ts          # POST — S5 MCP server endpoint
└── _lib/
    ├── auth.ts           # extract userId from Next.js session
    ├── rate-limit.ts     # per-user quota enforcement
    └── pedro-proxy.ts    # thin fetch wrapper to Pedro's API with auth forwarding
```

---

## 4. API Endpoints

### 4.1 `POST /api/siku/stream`

Main agentic endpoint. Accepts a message + context, runs the agentic loop, streams SSE.

**Auth:** Required — **[v1.1]** this app has no server-readable session cookie; the access token lives in memory client-side only and is forwarded as `Authorization: Bearer <token>` on every request (same contract `lib/api/client.ts` already uses against Pedro's AppApi — see `_lib/auth.ts`). Returns 401 if the header is missing or unparseable. The JWT is decoded but NOT signature-verified here — Pedro's AppApi re-validates it on every proxied call; the decoded `userId` (claim `.../claims/nameidentifier`, confirmed against `backend/.../JwtTokenService.cs`) is used only for rate-limiting and logging, never as an authorization decision.

> **RESUELTO (2026-07-02, mismo día — v1.3):** el bloqueante original ("la firma no se verifica en ningún punto del flujo de S1; un JWT fabricado consume LLM pagado con bucket de rate-limit propio") se cerró por la vía (a): **verificación HS256 implementada en el propio servicio** (`verifyTrainingviewJwt` en `@tv/siku/auth`, consumida por `_lib/auth.ts`) con la misma clave simétrica del emisor — AppApi firma HmacSha256 con `Jwt:SigningKey` (verificado en `backend/.../JwtTokenService.cs`), que en Railway es una env var del servicio backend que este equipo ya opera; se comparte con siku-service como `SIKU_JWT_SECRET` (fail closed: sin ella, 503 a todo). Se valida alg pinned HS256 (anti algorithm-confusion), firma en tiempo constante, `exp`/`nbf` con 30s de skew, `iss` (`trainingview-api`) y `aud` (`trainingview-client`). No hizo falta Pedro: la excepción de ownership v1.3 cubre la implementación, y el material criptográfico ya estaba accesible vía Railway. **Trade-off pendiente:** con clave simétrica, quien la posee puede EMITIR tokens además de verificarlos — siku-service queda en el mismo nivel de confianza que AppApi. El upgrade a RS256/JWKS (verificar sin poder emitir) sí requeriría cambiar el emisor (Pedro) y queda como mejora futura no bloqueante.

**Request body:**
```ts
{
  surface: 'session_generator' | 'plan_mutator' | 'monitoring_reader';
  messages: SikuMessage[];  // conversation history (max 20 turns kept client-side)
  context: SikuContext;     // see §10.2
}
```

**Response:** `Content-Type: text/event-stream` — see §6 for event types.

**Rate limit:** 10 requests/minute per user per surface (S1/S3/S4 combined: 30/min total).

---

### 4.2 `GET /api/siku/daily`

Daily recommendation for the dashboard widget (S2). Deterministic per-day per-user.

**Auth:** Required.

**Query params:** none (userId from session, date from server).

**Response (JSON):**
```ts
{
  message: string;           // 1–2 sentence recommendation
  basis: string;             // brief reasoning (CTL/ATL trend or rest signal)
  ctaApply: string | null;   // e.g. "Añadir sesión Z2 de 45min" (null if rest day)
  ctaWhy: string;            // "Tu TSB está en -18, zona de fatiga moderada"
  generated_at: string;      // ISO timestamp
  model_tier: 'T1' | 'cached'; // for monitoring
}
```

**Cache:** Redis key `siku:daily:{userId}:{YYYY-MM-DD}`, TTL until midnight. — **[v1.11] Implementado sin Redis** (no existe en esta infra, [v1.1] §11): Map en memoria per-instance + tabla `siku_daily_cache` en el Postgres propio (migración 004, solo con `SIKU_DATABASE_URL`), día = fecha UTC del servidor, single-flight para requests concurrentes. La respuesta añade `turn_id` (aditivo — ancla de feedback F1) y `model_tier: 'cached'` marca el servido desde caché; una generación escalada a T2 por la fallback chain §5 sigue reportando `'T1'` (significa "LLM fresco"; el escalado queda en `siku_turns.escalated`).

**Rate limit:** 20 requests/day per user (cache makes this effectively 1 real LLM call/day).

**[v1.11] Degradación:** sin `ANTHROPIC_API_KEY` → 503 tipado (mismo patrón que §4.1); sin BD → caché solo-memoria + telemetría no-op; sin `SIKU_APPAPI_BASE_URL` → se genera sin snapshot del atleta ("sin datos de carga recientes"). Ver Revision Log v1.11 para el razonamiento.

---

### 4.3 `POST /api/siku/mcp`

Exposes Siku as an MCP server (JSON-RPC 2.0). The monitoring platform calls this endpoint as if it were an MCP tool-server.

**Auth:** Service-to-service bearer token (`SIKU_MCP_SECRET` env var). Not cookie-based.

**Supported MCP methods:**
- `tools/list` — returns Siku tool definitions
- `tools/call` — executes a specific Siku tool synchronously (no streaming)
- `prompts/get` — returns pre-built prompt templates

**Note:** S5 is synchronous (no SSE) to fit MCP's request-response model. Complex calls time out at 30s and return a `partial_result` flag.

---

## 5. LLM Router

```ts
// packages/siku/src/router.ts

type Tier = 'T1' | 'T2' | 'T3';

interface RoutingDecision {
  model: string;
  maxTokens: number;
  temperature: number;
}

function selectModel(tier: Tier, surface: SikuSurface): RoutingDecision {
  // T1: haiku for S2 daily recommendation
  // T2: sonnet for S1/S3/S4 with <5 tool calls expected
  // T3: opus for S3 complex plan restructuring
}
```

**Tier selection rules:**
- S2 daily: always T1
- S1 first generation: T2; subsequent refine turns: T1 (context already built)
- S3 mutation: T2 unless the request involves >1 microcycle or load conflict resolution → T3
- S4 monitoring Q&A: T1 unless time-series reasoning requested → T2
- S5 MCP: T2 (synchronous, must be reliable)

**Fallback chain:** If T1 returns malformed tool call JSON after 2 retries → escalate to T2 automatically. Log the escalation for model quality monitoring.

> **[Deviation registrada 2026-07-02 — RESUELTA en v1.5 (2026-07-03, F2)]** El escalado automático descrito arriba ya está implementado con caller real: `decideFallback` restaurado en `router.ts` y cableado en `packages/siku/src/streaming/agentic-loop.ts` (el 1er fallo de un tipo se devuelve como `tool_result is_error` para autocorrección en el mismo tier; al 2º fallo del mismo tipo — tool-JSON inválido o validador en rojo — se escala T1→T2→T3 y se rehace la ronda con el modelo superior). La escalación se emite en SSE `metadata.escalated` y se persiste en `siku_turns.escalated`. El tier inicial ahora sale de la política versionada `packages/siku/src/routing-policy.ts` (SIKU_LEARNING_SPEC.md §6.2).

---

## 6. SSE Streaming Protocol

All events have the shape:
```
data: {"type":"<event_type>", ...payload}\n\n
```

| Event type | Payload fields | Notes |
|------------|---------------|-------|
| `text_delta` | `{ delta: string }` | Incremental LLM text output |
| `text_done` | `{ text: string }` | Full accumulated text of a turn |
| `tool_call` | `{ id, name, input }` | LLM requesting a tool execution |
| `tool_result` | `{ tool_call_id, output, isError }` | Result returned to LLM |
| `tool_frontend` | `{ id, name, input }` | Tool that must be executed CLIENT-SIDE (see §9.2) |
| `tool_frontend_result` | — | Client sends back result via next POST; no SSE event |
| `thinking` | `{ delta: string }` | Extended thinking tokens (Opus only, shown in dev) |
| `metadata` | `{ model, tier, inputTokens, outputTokens }` | End of stream metadata |
| `done` | — | Stream complete |
| `error` | `{ code, message }` | Terminal error; stream closes |

**Keepalive:** Server sends `: keepalive\n\n` every 20s to prevent proxy timeouts.

**Client reconnection:** If connection drops mid-stream, client re-sends `POST /api/siku/stream` with full message history + last known `tool_result`. Server detects duplicate and resumes from the next turn.

---

## 7. Tool Registry

### 7.1 Surface: Session Generator (S1)

**[v1.1] Data model correction:** every tool below operates on `SessionBlock[]` / `V6ExerciseNode` (`apps/web/lib/data/session-editor-types.ts`) — the model the real editor already renders and mutates — not on the recursive `SessionIR` (Block→Set→Step) from earlier drafts of this doc. `SESSION_SCHEMATIC_MODEL.md` remains the source of truth for **notation** (symbols, field order — §8.4 below) but not for the wire shape. `packages/siku/src/schemas/session.schema.ts` must define Zod schemas that mirror `SessionBlockSchema`/`V6ExerciseNode` 1:1 (those types are plain TS today, no Zod — Phase 1 adds the Zod mirror for LLM output validation, it does not change the TS types).

#### `session.generate`
Generates session blocks from natural language input.

```ts
input: {
  raw_text: string;          // "8×50 Z3 estilo espalda, descanso 30s entre series"
  sport: SportSlug;          // "swim" | "bike" | "run" | "strength" | ...
  pool_length_m?: 25 | 50;  // swim only
  context?: {
    current_load_tsb?: number; // informs intensity recommendation
    week_volume_so_far_min?: number;
  };
}
output: {
  blocks: SessionBlock[];    // see lib/data/session-editor-types.ts
  warnings: SikuValidation[];
  notation_preview: string;  // rendered SIKU V5 notation for display
}
```

**Implementation:** Calls `POST /api/pedro/sessions/ai-generate` (Pedro endpoint, 3-agent pipeline normalization → blocks) or falls back to local construction if Pedro endpoint not ready.

---

#### `session.refine`
Applies a natural language modification to the existing session blocks.

```ts
input: {
  blocks: SessionBlock[];
  instruction: string;      // "cámbiame el tercer bloque a Z4"
  selected_node_id?: string; // if user clicked a specific V6ExerciseNode first
}
output: {
  blocks: SessionBlock[];   // mutated blocks
  diff: IRDiff[];           // list of changed nodes for diff display
  warnings: SikuValidation[];
}
```

---

#### `session.validate`
Checks blocks against SIKU V5 rules (see SESSION_SCHEMATIC_MODEL.md §7 for the rule set; the shape validated is `SessionBlock[]`, not the IR).

```ts
input: { blocks: SessionBlock[]; sport: SportSlug }
output: {
  validations: Array<{
    node_id: string;
    severity: 'error' | 'warning' | 'info';
    code: string;           // e.g. "MATERIAL_STYLE_INCOMPATIBLE"
    message: string;
  }>;
  is_compilable: boolean;
}
```

**Runs locally** (no LLM call) — pure validation logic in `packages/siku/src/tools/session-validator.ts`.

---

#### `session.select_node` ← FRONTEND TOOL
Highlights a specific node in the editor. Executed client-side.

```ts
input: { block_id: string; node_id: string }
// No output — side effect only. Store today has no dedicated "selection" state for
// V6ExerciseNode (only toggleBlockSelected/Expanded at block level). Phase 2 adds
// selectedNodeId to SessionEditorState + a setSelectedNode(blockId, nodeId) action.
```

---

#### `session.apply_blocks` ← FRONTEND TOOL (renamed from `session.apply_ir`)
Replaces the editor's current blocks with the new blocks. Requires user confirmation (diff modal).

```ts
input: {
  blocks: SessionBlock[];
  diff: IRDiff[];
  requires_confirmation: boolean; // always true for mutations
}
// Client shows diff → user clicks "Aplicar" → store.applyGeneratedBlocks(blocks)
```

**[v1.1] Store gap:** `useSessionEditorStore` (`lib/data/session-editor-store.ts`) has no bulk-replace action today — only `resetBlocks()` (resets to the mock `INITIAL_BLOCKS`) and the granular `updateNodeField(blockId, nodeId, patch)`. Phase 2 must add `applyGeneratedBlocks: (blocks: SessionBlock[]) => void` to the store (same shape as `resetBlocks` but taking Siku's output instead of the mock).

---

### 7.2 Surface: Plan Mutator (S3)

**[v1.1] Store correction:** the real store is `usePlanningCreatorStore` (`apps/web/features/planning/seasons/store.ts`), addressed by **IDs at every level** (`macroId → mesoId → microId → dayId → sessionId`), not by `micro_id` + `day_index`/`session_index` as earlier drafts assumed. There is no `patchMicrocycleSessions` action — the real actions are `addSession`, `updateSession`, `removeSession`, each taking the full ID chain. Tools below are corrected to match.

#### `planning.get_state`
Reads current planning state from the Zustand store (client-side read, returned to LLM as context).

```ts
// FRONTEND TOOL — executed synchronously, result injected into context
// Mirrors PlanningCreatorState['active'] (features/planning/seasons/store.ts)
output: {
  macrocycles: Array<{ id, name, start_date, end_date, mesocycles: [...] }>; // full nested tree
  summary: { total_micros: number; avg_load_min: number; season_days: number };
}
```

---

#### `planning.update_session`  (renamed from `planning.mutate_microcycle`)
Modifies a single existing session. Requires user confirmation.

```ts
input: {
  macro_id: string;
  meso_id: string;
  micro_id: string;
  day_id: string;
  session_id: string;
  patch: Partial<{
    name: string; type: string; duration_min: number;
    intensity: 'low' | 'moderate' | 'high'; description: string;
  }>; // matches Session type in planning-creator.contract.ts
  reason: string;             // shown to user in confirmation modal
}
// FRONTEND TOOL — shows diff → user confirms →
//   store.updateSession(macro_id, meso_id, micro_id, day_id, session_id, patch)
```

For multi-session mutations (e.g. "reduce Monday's session by 20 min AND move Tuesday's to Z2"), Siku emits one `planning.update_session` tool call per session — the diff modal batches them into a single confirmation (§9.4), but the store call remains one `updateSession` per session since that's the store's real granularity.

---

#### `planning.add_session`
Adds a new session to a specific day in a microcycle.

```ts
input: {
  macro_id: string;
  meso_id: string;
  micro_id: string;
  day_id: string;
  session: {
    type: string;
    duration_min: number;
    intensity: 'low' | 'moderate' | 'high';
    description?: string;
  };
  reason: string;
}
// FRONTEND TOOL — confirmation required →
//   store.addSession(macro_id, meso_id, micro_id, day_id) then store.updateSession(...) with the patch,
//   since addSession() creates a default session and doesn't accept a payload directly.
```

---

#### `planning.rebalance_suggestion`
LLM-computed suggestion for redistributing load across microcycles. Returns a proposal; does NOT mutate — user must accept.

```ts
input: {
  target_tsb_at_peak: number; // e.g. 18
  constraint?: string;         // "no sessions on Sundays"
}
output: {
  proposed_changes: PlanningMutation[];
  projected_tsb_chart: Array<{ date: string; tsb: number }>;
  summary: string;
}
```

---

### 7.3 Surface: Monitoring Reader (S4)

**[v1.1]** `features/monitoring/` exists today but covers device pairing / indoor-outdoor sessions / sensor test streaming — not CTL/ATL/TSB. Load metrics (`ctl`, `atl` as time series) currently live in `HomeTrainingLoadSchema` (`features/home/api/contracts/dashboard.contract.ts`). Neither tool below has a contract to reuse yet; Phase 5 either extends that dashboard contract into a dedicated `monitoring/load` endpoint or the tool proxies the dashboard contract directly. No collision risk either way — just no shortcut to take.

#### `monitoring.get_load_metrics`
Reads current CTL/ATL/TSB from Pedro's monitoring API.

```ts
input: { days_back?: number } // default 60
output: {
  current: { ctl: number; atl: number; tsb: number };
  trend: Array<{ date: string; ctl: number; atl: number; tsb: number }>;
  zone: 'recovery' | 'maintenance' | 'build' | 'peak' | 'overreach';
}
```

---

#### `monitoring.get_recent_sessions`
Returns last N completed sessions with load data.

```ts
input: { limit?: number } // default 7
output: {
  sessions: Array<{
    id: string; date: string; sport: SportSlug;
    duration_min: number; load_score: number; status: SessionStatus;
    title: string;
  }>;
}
```

---

### 7.4 Navigation Tools (all surfaces)

#### `nav.navigate`  ← FRONTEND TOOL
```ts
input: { path: string } // e.g. "/planning/temporadas"
// Calls router.push(path) — instant, no confirmation
```

#### `nav.open_modal`  ← FRONTEND TOOL
```ts
input: {
  type: 'confirm_mutation' | 'session_diff' | 'info';
  title: string;
  body: string;
  cta_confirm?: string;
  cta_cancel?: string;
}
output: { confirmed: boolean }
```

---

## 8. System Prompt Architecture

### 8.1 Builder

```ts
// packages/siku/src/prompt/builder.ts

function buildSystemPrompt(
  context: SikuContext,
  surface: SikuSurface,
  kb: KBSections,
): string {
  return [
    kb.identity,                          // who Siku is
    kb.notation,                          // SIKU V5 notation rules (always)
    kb.sport[context.sport],              // sport-specific section
    surface === 'plan_mutator' ? kb.planningRules : '',
    surface === 'monitoring_reader' ? kb.loadMetrics : '',
    buildContextBlock(context),           // current state injection
    buildToolGuidelinesBlock(surface),    // when/how to use tools
    buildOutputFormatBlock(surface),      // response format rules
  ].filter(Boolean).join('\n\n---\n\n');
}
```

### 8.2 Context Block (injected per request)

```
## Contexto actual del atleta

- Ruta activa: /planning/temporadas
- Usuario: {userId}
- Deporte principal: Natación
- Temporada activa: "Temporada Invierno 2026" (2026-01-01 → 2026-06-30)
- Semana actual: Micro 12 de 24 · Mesociclo "Específico 2"
- Carga actual: CTL 58 · ATL 71 · TSB -13 (zona moderada de fatiga)
- Microciclo actual: 4 sesiones planificadas, 380 min totales
```

Context block is built from `SikuContext` (see §10.2) and refreshed on every request.

### 8.3 KB Content Summary

| File | Content | Size target |
|------|---------|-------------|
| `siku-identity.md` | Siku's persona, tone, limits, what it can/cannot change | 300 tokens |
| `notation-v5.md` | Full SIKU V5 notation: symbols, field order, defaults, sport variants | 800 tokens |
| `sport-swim.md` | Strokes, materials, pool logic, pace zones, SWOLF | 400 tokens |
| `sport-bike.md` | FTP%, NP, IF, zone definitions, modalities | 400 tokens |
| `sport-run.md` | Pace zones, vVO2, modalities, interval types | 300 tokens |
| `sport-strength.md` | Series×reps structure, %1RM, RPE scale | 250 tokens |
| `planning-rules.md` | Macro/meso/micro constraints, periodization logic, load ratios | 600 tokens |
| `load-metrics.md` | CTL/ATL/TSB interpretation, zones, recovery rules | 300 tokens |

**Total max context overhead:** ~3,350 tokens (sport-specific sections are gated by `context.sport`).

### 8.4 Notation Rules (excerpt for implementation reference)

From `SESSION_SCHEMATIC_MODEL.md` §2 — these MUST be in the `notation-v5.md` KB:

- Hierarchy: `•` Block / `◦` Set / `▪` Rep / `–` Exercise / `›` Note
- Field order: `[Mult] [Volume] | [Style] | [Type] | [Zone] | [Material] | [Rest] | [Pace|Power]`
- NEVER write "Bloque", "Serie", "Repetición" literally
- Crol style silent when simple; Crol printed when compound
- Pool 25m silent; any other pool length must be printed

---

## 9. Frontend Integration

### 9.1 SikuProvider

Wraps the app at the layout level. Injects current route + page state + userId into every Siku request.

```tsx
// apps/web/app/layout.tsx (or per-surface layout)
<SikuProvider>
  {children}
</SikuProvider>
```

```ts
// SikuContext shape (client-side computed, sent in every POST body)
interface SikuContext {
  surface: SikuSurface;
  userId: string;
  sport: SportSlug;
  currentRoute: string;
  // hydrated from stores on the active surface:
  activePlanningId?: string;
  activeSessionBlocks?: SessionBlock[]; // [v1.1] renamed from activeSessionIR — see §10.3
  currentLoadMetrics?: { ctl: number; atl: number; tsb: number };
  activeMicroId?: string;
  seasonDateRange?: { start: string; end: string };
}
```

`SikuProvider` subscribes to relevant Zustand stores (planning, session editor) and keeps `SikuContext` up to date. Every `POST /api/siku/stream` includes the latest snapshot.

### 9.2 Tool Bridge (Frontend Tool Executor)

When the SSE stream emits a `tool_frontend` event, the tool bridge executes it client-side and sends the result back.

```ts
// apps/web/features/siku/tool-bridge.ts

// [v1.1] Tool names + store calls corrected to match the real stores
// (useSessionEditorStore, usePlanningCreatorStore) — see §7.1/§7.2.
async function executeFrontendTool(
  event: ToolFrontendSSEEvent,
  stores: { planning: PlanningCreatorStore; sessionEditor: SessionEditorStore; router: NextRouter },
): Promise<unknown> {
  switch (event.name) {
    case 'session.select_node':
      stores.sessionEditor.setSelectedNode(event.input.block_id, event.input.node_id); // Phase 2 adds this action
      return null;

    case 'session.apply_blocks': {
      const confirmed = await showDiffModal(event.input.diff);
      if (!confirmed) return { skipped: true };
      stores.sessionEditor.applyGeneratedBlocks(event.input.blocks); // Phase 2 adds this action
      return { applied: true };
    }

    case 'planning.update_session': {
      const { macro_id, meso_id, micro_id, day_id, session_id, patch, reason } = event.input;
      const confirmed = await showConfirmModal(reason, patch);
      if (!confirmed) return { skipped: true };
      stores.planning.updateSession(macro_id, meso_id, micro_id, day_id, session_id, patch);
      return { applied: true };
    }

    case 'planning.add_session': {
      const { macro_id, meso_id, micro_id, day_id, session, reason } = event.input;
      const confirmed = await showConfirmModal(reason);
      if (!confirmed) return { skipped: true };
      stores.planning.addSession(macro_id, meso_id, micro_id, day_id);
      // addSession() creates a default session with a fresh id; Siku's payload is applied
      // as a follow-up updateSession() once the new session_id is known from store state.
      return { applied: true };
    }

    case 'nav.navigate':
      stores.router.push(event.input.path);
      return null;

    case 'nav.open_modal':
      return await showGenericModal(event.input);
  }
}
```

After executing a frontend tool, the client sends a follow-up `POST /api/siku/stream` with the full message history plus the tool result appended. The server continues the agentic loop from that point.

### 9.3 Per-Surface Chat Components

| Surface | Component | Location |
|---------|-----------|----------|
| S1 | `SikuChatPanel` | **[v1.1]** `apps/web/components/sesiones/siku-chat-panel.tsx` (legacy `components/`, not `features/` — migrating this to `features/planning/sessions/` is out of scope for the Siku work itself). Today hardcodes a `setTimeout` reply over `useSessionEditorStore`; Phase 2 replaces that with `useSikuStream`. |
| S2 | *(no separate component)* | **[v1.1]** There is no `HomeSikuWidget`. The `siku` field lives inside `HomeDashboardResponseSchema` (`features/home/api/contracts/dashboard.contract.ts`) and is rendered inline in `features/home/.../home-view.tsx`. ~~Phase 3 decides…~~ **[v1.11] DECIDIDO:** el bloque sigue inline (cero cambio visual) pero su DATO viene de `GET /api/siku/daily` — `useSikuDailyQuery` (`features/home/api/queries/use-siku-daily.ts`, contrato `siku-daily.contract.ts` en features/home por la regla B1) sobreescribe `dashboard.siku` en el home-container; el campo del dashboard queda como passthrough/fallback si el servicio no responde. |
| S3 | `PlanMutatorChat` | `features/planning/seasons/components/PlanMutatorChat.tsx` (not started — path proposed, not verified against an existing file) |
| S4 | `MonitoringReaderChat` | `features/monitoring/MonitoringReaderChat.tsx` (not started — **[v1.1]** `features/monitoring/` exists today but covers device pairing/indoor-outdoor/test streaming, not CTL/ATL/TSB; this component and its data source are net-new, see §7.3 note) |

All four components share:
- `useSikuStream` hook — manages SSE connection, message state, retry logic
- `SikuMessageList` — renders messages + tool_call status indicators
- `SikuInput` — textarea with submit; shows "pensando..." during stream

### 9.4 Diff-Before-Apply UX Rule

**Planning mutations (S3) and session blocks apply (S1, `session.apply_blocks`) ALWAYS require user confirmation.** No exception.

Navigation (`nav.navigate`) is instant — no confirmation.

The diff modal shows:
- What will change (highlighted before/after)
- The reason Siku provided
- "Aplicar" (green) + "Cancelar" (secondary) buttons
- If user cancels: Siku receives `{ skipped: true }` in tool_result and produces an explanation ("Entendido, no he aplicado el cambio")

---

## 10. Data Models & Zod Schemas

### 10.1 SikuMessage

```ts
// packages/siku/src/types.ts

const SikuMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'tool']),
  content: z.string().or(z.array(SikuContentBlockSchema)),
  tool_call_id: z.string().optional(), // present when role==='tool'
});
```

### 10.2 SikuContext

```ts
const SikuContextSchema = z.object({
  surface: z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']),
  userId: z.string(),
  sport: SportSlugSchema,
  currentRoute: z.string(),
  activePlanningId: z.string().optional(),
  activeSessionBlocks: z.array(SessionBlockSchema).optional(), // [v1.1] renamed from activeSessionIR — see §10.3
  currentLoadMetrics: z.object({
    ctl: z.number(), atl: z.number(), tsb: z.number(),
  }).optional(),
  activeMicroId: z.string().optional(),
  seasonDateRange: z.object({ start: z.string(), end: z.string() }).optional(),
});
```

### 10.3 SessionBlock / V6ExerciseNode (canonical — [v1.1] mirrors `apps/web/lib/data/session-editor-types.ts` 1:1, NOT the recursive IR)

These are the Zod schemas `packages/siku/src/schemas/session.schema.ts` must define to validate LLM tool output before it reaches the editor store. The TS types already exist in the app (plain interfaces, not Zod) — this is a parallel Zod mirror, kept in sync by hand (no codegen exists for this today; add a unit test in Phase 1 that fails if the two drift, e.g. comparing `Object.keys` of a fixture against the schema shape).

```ts
const V6ExerciseNodeSchema: z.ZodType<V6ExerciseNode> = z.lazy(() => z.object({
  id: z.string(),
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  kind: z.enum(['exercise', 'info']),
  multiplier: z.string().optional(),      // "8x", "3x"
  volume: z.string().optional(),          // "100m", "30''"
  style: z.string().optional(),           // "Crol", "Esp+PB"
  exerciseType: z.enum(['Tec', 'Suave', 'Prog', 'Sprint']).optional(),
  zone: z.string().optional(),            // "Z1".."Z5", "Z2-Z4"
  material: z.array(z.string()).optional(),
  rest: z.object({ mode: z.enum(['d', 'c']), value: z.string() }).optional(),
  pace: z.string().optional(),
  prefix: z.enum(['Variación', 'Patrón', 'Patrón progresivo', 'Nota', 'Bucle continuo']).optional(),
  text: z.string().optional(),
  children: z.array(V6ExerciseNodeSchema).optional(),
}));

const SessionBlockSchema = z.object({
  id: z.string(),
  kind: z.enum(['warmup', 'mainset', 'block', 'cooldown', 'rest', 'notes']),
  label: z.string(),
  nodes: z.array(V6ExerciseNodeSchema).optional(), // Siku always writes `nodes`, never the deprecated detail/steps/groups
  duration_min: z.number().optional(),
  distance_m: z.number().optional(),
  intensity: ZoneSchema.optional(),
  expanded: z.boolean(),
  selected: z.boolean(),
});
```

**Notation rendering** (symbols •◦▪–›, field order, "no literal Bloque/Serie/Repetición") still follows `SESSION_SCHEMATIC_MODEL.md` §2 / §8.4 below — it governs how `V6ExerciseNode` fields are rendered as text, not the wire shape.

### 10.4 HomeSikuSchema (S2 daily widget response)

**[v1.1]** The real `siku` field inside `HomeDashboardResponseSchema` (`features/home/api/contracts/dashboard.contract.ts`) today only has `{ message, basis, ctaApply, ctaWhy }` — no `generated_at`/`model_tier`. `GET /api/siku/daily` (§4.2) is a **new, additive** schema for observability (knowing whether a response was cached vs. freshly generated); when S2 lands (Phase 3), either extend the dashboard contract's `siku` field to match this shape (breaking change to an existing contract, needs a version bump) or keep `GET /api/siku/daily` as the real source and have the dashboard's `siku` field become a thinner/deprecated passthrough. ~~Decide at Phase 3 kickoff, not now.~~ **[v1.11] DECIDIDO (Fase 3): la segunda opción.** El schema real vive en `@tv/siku/schemas` (`SikuDailyResponseSchema`, con `turn_id` aditivo); `HomeSikuSchema.ctaApply` pasó a nullable (día de descanso). Ver Revision Log v1.11.

```ts
const HomeSikuResponseSchema = z.object({
  message: z.string(),
  basis: z.string(),
  ctaApply: z.string().nullable(),
  ctaWhy: z.string(),
  generated_at: z.string(),
  model_tier: z.enum(['T1', 'cached']),
});
```

### 10.5 IRDiff (for diff modal)

```ts
const IRDiffSchema = z.object({
  node_id: z.string(),
  action: z.enum(['added', 'removed', 'modified']),
  before: z.unknown().optional(),
  after: z.unknown().optional(),
  description: z.string(), // human-readable: "Cambió zona de Z2 a Z3"
});
```

---

## 11. Rate Limiting

Implemented in `apps/web/app/api/siku/_lib/rate-limit.ts` using Redis sliding window.

| Endpoint | Limit | Window | Burst |
|----------|-------|--------|-------|
| `/api/siku/stream` | 30 requests | 60s | 5 simultaneous streams max |
| `/api/siku/daily` | 20 requests | 86400s | — |
| `/api/siku/mcp` | 60 requests | 60s | service-level only |

On limit exceeded: HTTP 429 with `Retry-After` header. SSE endpoint returns a `done` event immediately with error message before 429 (to avoid client connection errors mid-stream).

Per-user token budget: ~~T2/T3 calls capped at 500K output tokens/day/user. Counter stored in Redis, reset at midnight UTC.~~ **[v1.12] APLICADO sin Redis**: `_lib/token-budget.ts` suma el output de LLM del día UTC desde `usage_ledger` (todo tier — LLM10 pide acotar consumo, no solo el caro; los turnos de caché quedan fuera) y gatea `/stream` y `/daily` tras los cortocircuitos de caché → 429 con `Retry-After` a medianoche UTC. Default 500K, configurable con `SIKU_DAILY_TOKEN_BUDGET` (`off` desactiva). Fail-open sin BD o ante error de query: el presupuesto jamás tumba el servicio; el rate-limit de requests sigue acotando el abuso.

**[v1.14] Circuit breaker de coste GLOBAL** (LLM10 — protege la factura, no el abuso individual): `checkGlobalTokenBudget` suma el output LLM de TODOS los usuarios del día y, si supera `SIKU_GLOBAL_DAILY_TOKEN_BUDGET`, corta el servicio con **503** (no 429: no es culpa de este usuario) con Retry-After a medianoche. **Default OFF** — un tope global sin valor de negocio no tiene default sensato; se fija al encender la key. Se chequea tras el tope per-usuario y antes del proveedor. Índice `usage_ledger(day)` (migración 007) para que el SUM global no escanee el histórico. Fail-open igual que el per-usuario.

**[v1.1] Redis does not exist in this infra today** — no `redis`/`ioredis`/`@upstash` dependency anywhere in the monorepo, no Redis service in the backend's `docker-compose`. ~~Phase 1 implements rate-limiting and the S2 daily cache with an **in-memory `Map` fallback** (per-instance, reset on deploy) as the only path.~~ **[v1.12] OQ-SIKU-03 CERRADO sin Redis**: con `SIKU_DATABASE_URL` presente, `checkRateLimit` (ahora async) usa la ventana deslizante durable en el Postgres propio (`siku_rate_limit_hits`, migración 005 — un solo statement CTE: poda oportunista + conteo + insert condicional), compartida entre réplicas por construcción. El Map en memoria queda como degradación (sin BD o ante error de query) — el rate-limit jamás tumba una request. Concurrencia: posible sobre-servido de 1 hit en el borde exacto del límite con réplicas simultáneas (aceptable; el under-counting sistemático del Map era el problema real).

### 11.1 Per-user token usage (billing/metering) — [v1.2]

Auth is mandatory on every request (§4.1) precisely so every token consumed can be attributed to a user — required now that multiple independent apps (web, external app, later desktop-online) share the same Anthropic key and its cost.

**Decision:** `apps/siku-service` does NOT persist usage itself. After each turn, it reports `{userId, model, tier, inputTokens, outputTokens, timestamp}` (already computed for the `metadata` SSE event, §6) to a backend endpoint that owns the durable record in Postgres (new gap, same shape as TV-699 — transport-mock first, real endpoint later). This keeps `apps/siku-service` stateless and matches the existing doctrine that persistence ownership belongs to the .NET backend's module Persistence layers, not to ad-hoc stores per service (`backend/CLAUDE.md` §4-§6). The in-memory rate limiter (§11 above) stays as the *request-throttling* mechanism; this is a separate, durable *usage-accounting* mechanism — they answer different questions ("is this user calling too often right now" vs. "how many tokens has this user cost us this month").

Until that backend endpoint exists: the report call is a no-op behind a feature check (never blocks the response to the user), and is logged so the gap is visible rather than silently dropped.

**[v1.4] IMPLEMENTADO (F1 del LEARNING_SPEC):** el usage-ledger vive en el Postgres propio de `apps/siku-service` (`usage_ledger`, UPSERT por `(user_id, day, model)` tras cada turno vía `onTurnComplete` → `_lib/persistence.ts`). Sin `SIKU_DATABASE_URL` configurada, la escritura es el no-op con log previsto en esta sección — nunca bloquea la respuesta.

**[v1.3] Decisión anterior ABIERTA a reevaluación.** Con la excepción de ownership (Revision Log v1.3: los endpoints de SIKU los hace el equipo frontend, no Pedro), el argumento central de esta sección — "la persistencia pertenece al backend .NET" — ya no aplica al dominio SIKU. El usage-ledger puede implementarse como endpoint + almacenamiento propio de `apps/siku-service` (Postgres pequeño en Railway) sin esperar al backend. Trade-off a decidir cuando se implemente: DB propia = autonomía y cero coordinación, pero añade una pieza de infra a operar y separa el dato de coste del resto del dominio de usuario. El reporter no-op sigue siendo el paso intermedio correcto en ambos caminos.

---

## 12. Security & GDPR

### 12.1 Data Classification

| Data sent to LLM | Classification | Requirement |
|-----------------|----------------|-------------|
| Session content (steps, zones, volume) | Health-adjacent personal data | DPIA required |
| CTL/ATL/TSB metrics | Health-adjacent personal data | DPIA required |
| Athlete name / email | PII | Must NOT be sent |
| Sport type, plan dates | Non-sensitive | OK to send |

**Rule:** NEVER include `user.name`, `user.email`, `user.profile_photo`, or any PII in the LLM prompt. Use `userId` (opaque UUID) only.

### 12.2 DPIA Trigger

Before enabling S2/S3/S4 in production, a Data Protection Impact Assessment is required because health-adjacent training metrics are sent to a third-party (Anthropic / Google / OpenAI). Track as a blocker in Jira. Mitigations:
- Data processing agreement with each LLM provider
- Explicit user consent at first Siku activation (modal: "Siku envía tus datos de entrenamiento a [provider] para generar recomendaciones")
- Opt-out mechanism in user settings

### 12.3 Prompt Injection Defense

LLM inputs include user-provided text (session notes, chat messages). Apply:
- Strip control characters from user input before inserting into prompt
- Use separate `user` role messages — never concatenate user input into the system prompt
- Log all tool calls with userId + tool name for audit trail (no raw prompt text in logs)

### 12.4 Server-Side Secrets

Anthropic / Google / OpenAI API keys MUST live in Railway env vars (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_AI_API_KEY`). Never `NEXT_PUBLIC_*`. Never hardcoded.

**[v1.2] Gap:** the audit-trail logging described in §12.3 ("Log all tool calls with userId + tool name") is **not implemented yet** — `agentic-loop.ts` emits `tool_call`/`tool_result` as SSE events to the client only, nothing is persisted server-side today. Needed before any surface leaves mock mode (§12.7 MANAGE).

**[v1.4] Gap CERRADO (F1 del LEARNING_SPEC):** cada turno persiste `siku_turns.tool_calls` (`[{name, ts}]` + `user_id` en la fila) en el Postgres propio de siku-service — sin texto crudo de prompt en el registro (`raw_request` queda NULL hasta la decisión D2). Requiere `SIKU_DATABASE_URL`; sin ella la escritura degrada a no-op con log (§11.1).

---

## 12.5 [v1.2] Risk framework — this section exists because Carles asked (2026-07-02) to have the safety/security/authority model spec'd out *before* full implementation, even though enforcement code for most of it lands later. Researched against OWASP Top 10 for LLM Applications 2025, Anthropic's "Trustworthy agents in practice", and NIST AI RMF Generative AI Profile (AI 600-1) — see Sources at the end of this section.

### 12.5.1 OWASP LLM Top 10 (2025) mapped to SIKU

| # | Risk | Relevant surfaces | Mitigated today | Pending |
|---|------|-------------------|------------------|---------|
| LLM01 | Prompt Injection | All (user text → prompt) | User input in separate `user`-role messages, never concatenated into system prompt (§12.3); control-char stripping | Adversarial/red-team testing before any surface leaves mock mode; anomaly monitoring on tool-call patterns |
| LLM02 | Sensitive Information Disclosure | S1/S2/S3/S4 (health-adjacent data to 3rd-party LLM) | No PII in prompt (§12.1); `userId` opaque only | DPIA (§12.2, still open — OQ-SIKU-01); confirm S4 (multi-athlete coach view) never bleeds one athlete's data into another's context window |
| LLM03 | Supply Chain | Anthropic SDK + future multi-provider router (§2.2) | SDK pinned via `package.json` semver range | DPA with each LLM vendor before prod (blocks OQ-SIKU-01); review vendor model cards for training-data policy before adding a new provider |
| LLM04 | Data and Model Poisoning | Pattern Cache (§2.3, not yet built) | N/A — no fine-tuning | When the cache is built: promotion criteria must not blindly trust repeated/adversarial inputs as "100% positive signal" — define what a manipulable signal looks like before Phase 7 |
| LLM05 | Improper Output Handling | S1 (`SessionBlock` JSON → editor state) | Zod `.strict()` validation on every tool output before it touches UI state (`session.schema.ts`, `session-validator.ts`) | Explicit audit that no LLM-generated free-text field (block labels, notes) is ever rendered via `dangerouslySetInnerHTML` — React's default escaping covers this today, but it's an assumption to verify, not a control |
| LLM06 | **Excessive Agency** — the core risk for an agentic system like SIKU | All, especially S1/S3 mutations | Diff-before-apply confirmation on every mutation (§9.4); tools scoped per surface (`registry.ts`); `MAX_TOOL_ROUNDTRIPS = 8` circuit breaker; **server-side allow-list enforcement**: `runServerTool` (`agentic-loop.ts`) valida el nombre contra el registro de la surface ANTES de ejecutar y falla cerrado (`tool_result` con `is_error`, el turno se autocorrige) — cubierto por `tests/unit/siku/agentic-loop-tool-allowlist.test.ts` | Anomaly monitoring sobre patrones de tool-calls rechazados (señal de prompt injection) cuando haya datos reales |
| LLM07 | System Prompt Leakage | KB content (`siku-identity.md`, `notation-v5.md`, etc.) | KB is domain knowledge only, no secrets/keys/internal IDs embedded | Decide whether tool JSON Schemas (internal field names, IDs) should be treated as sensitive if echoed back — probably not, but not yet decided |
| LLM08 | Vector and Embedding Weaknesses | N/A today | — | Only relevant if the KB grows into RAG/embeddings-based retrieval later (not planned in Phase 1-7) |
| LLM09 | Misinformation | All (physiological/training advice can be wrong) | KB grounds domain rules; `session-validator.ts` catches structural errors; UI disclaimer ("SIKU puede equivocarse...") | No fact-checking of free-text physiological claims in chat; extend the "not medical advice" boundary (already in `siku-identity.md`) to be surface-visible, not just system-prompt-internal |
| LLM10 | Unbounded Consumption | All | Rate limiting (§11) + per-user token budget (§11.1) + tool-call circuit breaker | Already substantially covered — revisit limits once real usage data exists |

### 12.5.2 Anthropic "trustworthy agent" principles applied to SIKU

- **Human control** — every mutation (S1 `apply_blocks`, S3 planning) requires explicit user confirmation; navigation is the only action that executes without one (§9.4). Consistent with Anthropic's "checkpoints before irreversible actions."
- **Alignment with intent** — SIKU should pause and ask rather than assume when a request is ambiguous. Partially encoded in `siku-identity.md` ("si falta un dato, dilo"); not yet tested against actual ambiguous inputs.
- **Tool scoping** — `registry.ts` scopes which tools exist per surface, and the scoping is *enforced* server-side (not just advisory): `runServerTool` rejects fail-closed any tool name outside `getToolsForSurface(context.surface)` before executing — see LLM06 above (closed 2026-07-02, test coverage added 2026-07-03).
- **Data boundaries** — `SikuContext` is built per-request from the current user's own state only; no mechanism today lets one user's context reference another's data. Needs explicit verification once S4 (multi-athlete coach Q&A) is built, since that surface's whole point is querying data that isn't the coach's own.
- **Permission gradation** — today it's binary (frontend tool = always needs confirm, server tool = never does). Anthropic's model suggests a 3-tier grade (always-allow / needs-approval / block) — worth considering per-tool once usage patterns exist, not before.

### 12.5.3 NIST AI RMF (Generative AI Profile, AI 600-1) — governance actions still open

| Function | What it asks | Status for SIKU |
|---|---|---|
| **GOVERN** | Clear ownership of AI risk decisions (who approves a new tool/surface) | Not assigned yet — needs an explicit owner (likely Carles) before Phase 3+ |
| **MAP** | Catalog impact per use case | Done at a high level (§1, five-surface table); not yet done per-tool |
| **MEASURE** | Pre-deployment testing for hallucination, bias, data leaks | Not started — no red-team/eval suite exists yet. Needed before any surface leaves mock mode |
| **MANAGE** | Incident response plan, audit logging, access revocation | Not started — §12.4 gap (no tool-call audit log) is part of this; who reviews logs and how a user's SIKU access gets revoked is undefined |

### 12.5.4 Authority matrix by surface (operational summary)

| Surface | Executes without confirmation | Always requires confirmation | Never allowed |
|---|---|---|---|
| S1 Session Generator | `session.select_node`, `session.validate` (read-only), navigation | `session.apply_blocks` (any mutation to the editor) | Saving to the backend without going through the real `training-sessions` contract; medical/injury advice (redirect to a professional per `siku-identity.md`) |
| S2 Daily Recommender | Reading load metrics, generating the recommendation text | N/A — S2 has no mutation tools, it's read+suggest only; the CTA navigates (instant) but never mutates the plan directly | Auto-applying a recommendation without the user tapping the CTA |
| S3 Plan Mutator (not built) | `planning.get_state` (read) | `planning.update_session`, `planning.add_session` | Deleting a macro/meso/micro autonomously (no delete tool is planned for SIKU — deletion stays a manual coach action) |
| S4 Monitoring Reader (not built) | Read-only Q&A over the *requesting user's own* metrics | N/A — no mutation tools | Answering with another athlete's data in a coach's multi-athlete context without an explicit, scoped query for that athlete |
| S5 MCP Server (not built) | `tools/list`, read-only `tools/call` | N/A (service-to-service, no interactive confirmation loop possible) | Anything requiring human confirmation — MCP calls that would need `apply_blocks`-style confirmation must be rejected, not silently auto-approved (SIKU_MCP_SECRET authenticates the *caller*, not a specific end user, so per-user confirmation semantics don't apply) |

**Sources consulted 2026-07-02:**
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/)
- [Anthropic — Trustworthy agents in practice](https://www.anthropic.com/research/trustworthy-agents)
- [Anthropic — Building Effective AI Agents](https://www.anthropic.com/research/building-effective-agents)
- [NIST AI 600-1 — AI RMF Generative AI Profile](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)

---

## 13. MCP Server (S5)

### 13.1 Endpoint

`POST /api/siku/mcp` — JSON-RPC 2.0.

### 13.2 Authentication

Bearer token in `Authorization` header: `Bearer {SIKU_MCP_SECRET}`. This is a shared secret between the monitoring platform and Trainingview. Rotate quarterly.

### 13.3 Exposed Tools (MCP tool list)

```json
[
  {
    "name": "siku_daily_recommendation",
    "description": "Get today's training recommendation for a user",
    "inputSchema": {
      "type": "object",
      "properties": {
        "user_id": { "type": "string" }
      },
      "required": ["user_id"]
    }
  },
  {
    "name": "siku_session_generate",
    "description": "Generate a session IR from natural language",
    "inputSchema": { ... }
  },
  {
    "name": "siku_athlete_load_summary",
    "description": "Get current CTL/ATL/TSB and interpretation for a user",
    "inputSchema": {
      "type": "object",
      "properties": {
        "user_id": { "type": "string" },
        "days_back": { "type": "number", "default": 60 }
      }
    }
  }
]
```

### 13.4 MCP Response Format

MCP `tools/call` returns synchronous results only. No streaming. Maximum response time 30s. If the underlying operation takes longer, return:
```json
{
  "partial": true,
  "message": "Generando sesión...",
  "poll_token": "abc123"
}
```
The monitoring platform polls `GET /api/siku/mcp/poll/{poll_token}` until `done: true`.

---

## 14. Phase Plan

### Phase 1 — Foundation (Weeks 1–2)
**Goal:** `packages/siku` structure, types, schemas, KB content, multi-model router.

- [ ] **[v1.1]** Spike first: `transpilePackages: ['@tv/siku']` in `next.config.mjs` + trivial round-trip import from `apps/web` (§2.4) — verify before anything else, since no `packages/*` is consumed from Next.js today
- [ ] Create `packages/siku` with package.json (mirror `@tv/types`/`@tv/data` conventions — no per-package `tsconfig.json` in this monorepo, consumed as TS source)
- [ ] Implement `SikuContextSchema`, `SikuMessageSchema`, `IRDiffSchema`, `SessionBlockSchema`/`V6ExerciseNodeSchema` (§10.3 — Zod mirror of the real editor types, not the old IR)
- [ ] Write `notation-v5.md`, `siku-identity.md`, `sport-swim.md` KB files (based on `SESSION_SCHEMATIC_MODEL.md` §2)
- [ ] Implement `router.ts` with T1/T2/T3 model selection
- [ ] Implement `sse.ts` SSE writer with all event types
- [ ] Create `apps/web/app/api/siku/_lib/auth.ts` + `rate-limit.ts`
- [ ] Redis setup (or in-memory fallback for dev)

**Blocker:** DPIA kicked off (legal track).

---

### Phase 2 — S1 Session Generator (Weeks 3–5)
**Goal:** Replace mock `SikuChatPanel` with real streaming session generation.

- [x] **[v1.1]** Remove obsolete `features/siku/api/contracts/{siku-generate,siku-refine,save-session}.contract.ts` + their MSW handlers + the stale `TV-705/TV-699` comment in `_shared.ts` (see Revision Log)
- [x] Implement `session.generate` + `session.refine` tool handlers (operating on `SessionBlock[]`, §7.1)
- [x] Implement `session.validate` (local, no LLM)
- [x] Implement `POST /api/siku/stream` for `session_generator` surface — **[v1.2]** now lives in `apps/siku-service`, see §2.1
- [x] Add `applyGeneratedBlocks` + `setSelectedNode` actions to `useSessionEditorStore` (§7.1 store gap)
- [x] Implement `useSikuStream` hook + `SikuChatPanel` real wiring (replacing the `setTimeout` mock in `components/sesiones/siku-chat-panel.tsx`)
- [x] Implement `session.apply_blocks` tool bridge + diff modal component
- [x] MSW handler for `/api/siku/stream` in mock mode (under `features/siku/api/mocks/`, §15)
- [ ] Unit tests: `session-validator.ts` validation rules (6 rules from SESSION_SCHEMATIC_MODEL.md §7)
- [ ] E2E smoke test: user types "8×50 Z3" → session blocks appear in editor

**JIRA:** **[v1.2] corrección de auditoría (2026-07-02):** los IDs TV-340/341/342/343/361 citados aquí en v1.1 **no existían** en la Jira real. Cobertura real creada bajo `TV-712 "/sessions - Biblioteca de sesiones y plantillas"` (Módulo `TV-706 WEB -> /seasons`, misma Necesidad que `TV-721 "FE: cablear el editor de sesiones a un id real"`): **TV-834** (motor `packages/siku` + servicio `apps/siku-service`) y **TV-835** (chat SIKU en el editor de sesiones). `TV-480 "Agente SIKU"` (huérfana, bajo `TV-513 Gestión empresarial`) queda sin usar — pendiente decidir con Carles si se descarta.

---

### Phase 3 — S2 Daily Recommender (Weeks 6–7)
**Goal:** Replace `HomeSikuWidget` mock with real daily recommendation.

- [x] Implement `GET /api/siku/daily` — **[v1.11]** hecho; `monitoring.get_load_metrics` NO (no existe endpoint de carga en el AppApi, §7.3/[v1.1] — el snapshot sale de `athlete.get_profile` + `calendar.get_upcoming` vía proxy §9; la serie de carga llegará por ingesta propia, LEARNING_SPEC "Catálogo")
- [x] Implement ~~Redis~~ cache for daily recommendation — **[v1.11]** memoria + `siku_daily_cache` (migración 004)
- [x] Wire `HomeSikuWidget` to real endpoint — **[v1.11]** el bloque siku inline de `home-view.tsx` (§9.3: no hay componente separado) se cablea vía `useSikuDailyQuery` en el home-container, con fallback al `siku` del dashboard
- [ ] DPIA must be resolved before shipping to production

---

### Phase 4 — S3 Plan Mutator (Weeks 8–10)
**Goal:** Chat-driven mutations to the planning board.

- [ ] Implement `planning.get_state`, `planning.mutate_microcycle`, `planning.add_session` tools
- [ ] Implement `POST /api/siku/stream` for `plan_mutator` surface
- [ ] Create `PlanMutatorChat` component (floating panel over `/planning/temporadas`)
- [ ] Implement confirmation modal with diff view for planning mutations
- [ ] Implement `planning.rebalance_suggestion` tool (T3 model)
- [ ] Wire `planning.get_state` as a frontend tool (reads from Zustand, injected as tool_result)

---

### Phase 5 — S4 Monitoring Reader (Weeks 11–12)
**Goal:** Natural language Q&A over athlete metrics.

- [ ] Implement `monitoring.get_recent_sessions` tool
- [ ] Wire `POST /api/siku/stream` for `monitoring_reader` surface
- [ ] Create `MonitoringReaderChat` component
- [ ] `sport-bike.md` + `sport-run.md` KB files (swim already done in Phase 1)

---

### Phase 6 — S5 MCP Server (Weeks 13–14)
**Goal:** Expose Siku as an MCP tool-server for the monitoring platform.

- [ ] Implement `POST /api/siku/mcp` (JSON-RPC 2.0)
- [ ] Implement `siku_daily_recommendation`, `siku_session_generate`, `siku_athlete_load_summary` MCP tools
- [ ] Implement poll endpoint for long-running operations
- [ ] Integration test with monitoring platform dev environment

---

### Phase 7 — Pattern Cache + Optimization (Week 15+)
**Goal:** Reduce LLM calls for common S2 scenarios.

- [ ] Instrument S2 calls: log (input_hash, output, feedback_signal) to analytics
- [ ] After N=50 positive samples per context_hash → cache pattern
- [ ] A/B test: cache vs. live LLM for matched hashes
- [ ] `load-metrics.md` KB file (needed for S4 and cache routing)

---

## 15. Testing Strategy

### Unit Tests
- `session-validator.ts`: all 6 SIKU V5 validation rules (each: pass + fail case)
- `router.ts`: tier selection for each surface + fallback escalation
- `prompt/builder.ts`: output contains expected KB sections for each sport + surface
- `sse.ts`: event encoding, keepalive interval, error event format

### Integration Tests
- `POST /api/siku/stream` with mocked Anthropic SDK: tool_call → tool_result → text cycle
- `GET /api/siku/daily`: cache hit vs cache miss paths
- Rate limiter: verify 429 on 31st request within 60s window
- Auth: verify 401 on missing session cookie

### E2E Tests (Playwright)
- S1: User inputs swim session text → IR appears in editor → user applies → editor shows blocks
- S1: User clicks node in editor → chat shows "Seleccionado: node-blk2" + chat responds to "cámbiame este"
- S3: User asks to "reduce Monday session by 20 min" → diff modal appears → user confirms → plan updates
- S2: Dashboard widget shows recommendation (mocked) → "Aplicar" CTA navigates to session editor

### Mock Mode
All Siku endpoints have MSW handlers under **`features/siku/api/mocks/`** (canonical vertical-slice location, CLAUDE.md §10 — [v1.1] corrected from the legacy `lib/api/mocks/siku/` path in earlier drafts), re-exported from `features/siku/api/mocks/index.ts` and registered in the real barrel `apps/web/lib/api/mocks/browser.ts` (same pattern already used by the now-obsolete `generate`/`refine`/`save-session` handlers being replaced — see Revision Log):
- `stream.handlers.ts`: emits deterministic SSE events for test stability
- `daily.handlers.ts`: returns fixture `HomeSikuResponse`

---

## 16. Open Questions

| ID | Question | Blocks | Owner |
|----|----------|--------|-------|
| OQ-SIKU-01 | Which LLM providers are contractually cleared for health-adjacent data? Anthropic + Google only? | S2/S3/S4 launch | Legal |
| OQ-SIKU-02 | Does Pedro's API have a `/sessions/ai-generate` endpoint ready, or does S1 implement the 3-agent IR pipeline locally? | S1 | Pedro |
| OQ-SIKU-03 | Does Redis exist on Railway, or do we add it? (Needed for daily cache + rate limiting) | S2 | DevOps |
| OQ-SIKU-04 | Siku chat history: stored server-side (DB) or client-side only (localStorage)? Affects continuity across sessions | S1 UX | Product |
| OQ-SIKU-05 | MCP secret rotation: how often + mechanism? Manual Railway env var update? | S5 | Ops |
| OQ-SIKU-06 | Extended thinking (Opus `thinking` tokens) — show to user in dev mode? Show in prod? | S3 T3 | Product |
| OQ-SIKU-07 | Plan Mutator S3: should it be a floating panel (always visible on `/planning/temporadas`) or a sidebar toggle? | S3 UX | Design |
| OQ-SIKU-08 | S3 mutations: are they auto-saved to the backend or only to the Zustand store until the user explicitly saves the plan? | S3 | Product + Pedro |

---

## 17. References

- `apps/web/docs/R012_DOSSIER.md` — Session Editor component hierarchy, Zustand store, JIRA stories TV-340–343
- `apps/web/docs/SESSION_SCHEMATIC_MODEL.md` — **Notation only as of v1.1** (symbols, field order, validation rules); NOT the wire data model (see §7.1, §10.3)
- `apps/web/docs/FRONT_API_CONTRACTS.md` — Existing Pedro API contracts
- `apps/web/lib/planning-palette.ts` — LOAD_METRIC_COLORS (CTL/ATL/TSB)
- `apps/web/lib/data/session-editor-types.ts` / `session-editor-store.ts` — **[v1.1] canonical session data model + real store actions** (S1 entry point)
- `apps/web/features/planning/seasons/store.ts` — **[v1.1] canonical planning store** (`usePlanningCreatorStore`, ID-addressed), S3 entry point
- `apps/web/features/siku/api/contracts/` — **[v1.1] OBSOLETE**, to be removed in Phase 2 (see Revision Log). Kept here only as a pointer for whoever does that removal.
- `packages/siku/src/prompt/kb/notation-v5.md` — SIKU V5 notation source of truth (to be created in Phase 1)
- SIKU marketing: `Prompt_Entrenamiento_V4_Corregido.md` — canonical V4/V5 notation reference
