# SIKU — Checklist de encendido (go-live de beta)

**Versión:** 1.0 · 2026-07-08
**Propósito:** runbook para pasar `beta-siku` de "construido pero apagado" a "sirviendo con LLM real". Hoy todo el motor está desplegado en beta pero la `ANTHROPIC_API_KEY` está VACÍA a propósito → `/stream` y `/daily` dan **503** y no hay tráfico real. Este documento dice exactamente qué encender, qué NO tocar, y qué hacer justo después.

> Fuentes de verdad: [`SIKU_SPEC.md`](./SIKU_SPEC.md), [`SIKU_LEARNING_SPEC.md`](./SIKU_LEARNING_SPEC.md), [`SIKU_PRODUCT_SPEC.md`](./SIKU_PRODUCT_SPEC.md), [`SIKU_SELF_IMPROVEMENT_STRATEGY.md`](./SIKU_SELF_IMPROVEMENT_STRATEGY.md). Operación Railway: `skills/skills/railway-operations/SKILL.md`.

---

## 0. Coordenadas Railway (estables)
- **Proyecto** TrainingView: `b05b0501-4f17-430a-8d81-2d98753ef1cf`
- **Entorno** (único, production): `dac362f6-e748-454c-ac18-166f23bae6f6`
- **Servicio `beta-siku`**: `01644cd6-e78e-4189-8ef8-4bb1dc0dc57b` · dominio `https://beta-siku-production.up.railway.app`
- **Postgres propio de SIKU** (`Postgres-ypd-`): `d75f99c7-2793-44df-85ed-83947b1af011` (ya cableado a `SIKU_DATABASE_URL`)
- **Servicio `beta-backoffice`** (panel admin): `0097f8b3-d35e-4b56-89b9-a275008c1fa4`

---

## 1. Ya cableado (prerequisitos cumplidos — NO tocar)
- `SIKU_DATABASE_URL` → `${{Postgres-ypd-.DATABASE_URL}}`. Las 9 migraciones (001–009) se aplican solas en boot.
- `SIKU_JWT_SECRET` / `SIKU_JWT_ISSUER` / `SIKU_JWT_AUDIENCE` → referencias `${{beta-app-api.Jwt__*}}` (fail-closed).
- `SIKU_APPAPI_BASE_URL` → `https://beta-api.trainingview.es/api/v1` (tools de datos reales §9).
- `SIKU_ALLOWED_ORIGINS` → `*.trainingview.es`.
- `SIKU_ADMIN_SECRET` (panel admin) — puesto en beta-siku Y beta-backoffice; `SIKU_SERVICE_ORIGIN` en beta-backoffice. **Panel admin ya conectado y seguro.**
- `SIKU_DAILY_TOKEN_BUDGET` → 500K output/usuario/día (default sano; dejar).

---

## 2. ENCENDER (acción de Carles — Railway dashboard → `beta-siku` → Variables)

| Variable | Valor | Por qué |
|---|---|---|
| **`ANTHROPIC_API_KEY`** | *la key real de Anthropic* | **EL DESBLOQUEO.** Sin ella todo 503. Con ella, `/stream`, `/daily` y el MCP LLM sirven de verdad. |
| **`SIKU_GLOBAL_DAILY_TOKEN_BUDGET`** | techo conservador de prueba, p. ej. `2000000` | Default **OFF**. Es la red de seguridad contra factura desbocada (corta el servicio a 503 al superar el total de output/día de TODOS los usuarios). Ajustar al presupuesto real. |
| `OPENAI_API_KEY` | *(opcional, solo para la caché semántica)* | Embeddings `text-embedding-3-small` (~$0.02/1M, despreciable). Sin ella la caché semántica queda inactiva (fail-open); no bloquea nada. |

Tras guardar variables build/boot-time → **redeploy de `beta-siku`**.

---

## 3. NO encender todavía (dejar en su default)
- **`SIKU_ATHLETE_MEMORY_ENABLED`** → OFF. Bloqueado por **DPIA/D5** (dato de salud). No encender en prod hasta aprobar la DPIA.
- **`SIKU_ROUTING_POLICY=v2`** + `SIKU_OPEN_MODEL_*` → no aún. Primero validar calidad con Anthropic; el modelo abierto en T1 es fase posterior (N2).
- **`SIKU_SEMANTIC_CACHE`** → lo activa el equipo dev tras verificar y que haya patrones acumulados (ver §4.4). Requiere `OPENAI_API_KEY`.
- **`SIKU_MCP_SECRET`** → solo si se abre el MCP (S5) a la plataforma de monitoring / app externa.

---

## 4. Post-encendido (acción del equipo dev — autónomo, ~1 sesión)

### 4.1 Verificar que responde (no 503)
```bash
# health
curl -s -o /dev/null -w "%{http_code}\n" https://beta-siku-production.up.railway.app/api/health   # 200
# /daily con un Bearer de usuario válido → 200 con recomendación (no 503 MissingAnthropicKeyError)
```
Si sigue dando 503 `MissingAnthropicKeyError`, la key no se aplicó (revisar que el redeploy tomó la variable — ver la trampa de variables build-time en el skill de Railway).

### 4.2 Correr evals reales + fijar el baseline del judge
El `baseline.json` tiene hoy `judge.avgScore=null` (nunca se corrió con key). La primera corrida real lo fija:
```bash
# desde la raíz del frontend, con ANTHROPIC_API_KEY en el entorno
npm run eval:siku          # modo real: corre runSikuLoop + judge haiku sobre los 40 golden cases
# → fijar el judge.avgScore resultante en apps/siku-service/evals/baseline.json y COMMIT en el mismo PR
```
Coste: ~$0.02/corrida. A partir de ahí el gate de evals mide regresión real (≥ baseline − 0.2).

### 4.3 Verificar las 5 superficies end-to-end con LLM real
Hasta ahora S1–S5 solo se han verificado en mock (MSW). Con key real: S1 (chat de sesiones), S2 (widget diario), S3 (chat de temporadas), S4 (Q&A de carga), S5 (MCP). Confirmar que generan/mutan de verdad y que el pattern cache empieza a poblarse.

### 4.4 Activar los ahorros de tokens
- **Prompt caching de Anthropic**: activo automáticamente en la rama Anthropic (−90% del prefijo estático: identity + notation + KB + tools). Sin variable — ya en código.
- **Caché semántica**: poner `SIKU_SEMANTIC_CACHE=on` (+ `OPENAI_API_KEY`) una vez haya patrones `active` acumulados. Umbral `SIKU_SEMANTIC_CACHE_THRESHOLD=0.92` (conservador; afinar con datos). Medir el *lift* de hit-rate (exact vs semantic) en `siku_turns.match_kind`.

### 4.5 Reportar coste/latencia reales del primer tráfico
Uso desde `usage_ledger` (el panel admin de back-office lo muestra: Admin → SIKU AI → Resumen). Confirmar que el budget global no está cortando antes de tiempo.

---

## 5. Guardarraíles activos al encender
- **Budget per-usuario** (`SIKU_DAILY_TOKEN_BUDGET` 500K → 429 a medianoche) y **global** (`SIKU_GLOBAL_DAILY_TOKEN_BUDGET` → 503). Fail-open sin BD.
- **Kill switch global** desde el panel admin (`Admin → SIKU AI → Resumen → Kill switch`): corta /stream, /daily y los tools LLM del MCP al instante (503 `SIKU_DISABLED_BY_ADMIN`).
- **Rate-limit** multi-réplica en Postgres. **Pattern cache** sirve a 0 tokens los hits.

---

## 6. Lo que NO desbloquea la key (sigue pendiente, no es go-live)
- **Contenido de dominio B1–B7** (`SIKU_PRODUCT_SPEC` §B): tabla 7.4 material×estilo, KB bike/run/strength (solo swim existe), rúbricas del judge, tono. **El techo de calidad real — solo Carles.** Sin esto, "encendido" mide preferencia de usuario, no corrección de entrenador.
- **DPIA/D5**: gate legal de prod + memoria por atleta (F4) + retención + corpus de entrenamiento.
- **Promoción a producción**: siku-service prod (hoy solo beta) + frontend prod (Pedro mergea beta→main).
- **Backend de Pedro**: serie histórica de carga (S4) + export de sesiones (`Complete()`/`TrainingResult` huérfanos).

---

## Estado (al 2026-07-08)
✅ Construido y en beta: motor, 5 superficies (S1–S5), autolearning F1–F5, panel admin (seguro), caché semántica (gated OFF), prompt caching (código). ❌ Pendiente de esta lista: la key (§2) + su verificación (§4). Jira: Módulo **TV-846 "SIKU"**.
