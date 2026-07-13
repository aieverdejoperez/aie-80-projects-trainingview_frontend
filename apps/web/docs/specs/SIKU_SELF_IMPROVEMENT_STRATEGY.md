# SIKU — Estrategia de auto-mejora y camino al modelo propio

**Versión:** 1.0 · 2026-07-08
**Autor:** Carles Siles (CTO) + Claude — investigación cruzada (estado real del código + evidencia de industria)
**Estado:** DOCTRINA. Decisiones de dirección; los umbrales concretos se afinan con datos reales.
**Alcance:** cómo SIKU recolecta datos para auto-mejorarse, cuándo gasta (o no) tokens de LLM, y el camino realista de *wrapper de LLM externo → modelo propio destilado*.

> Complementa —no sustituye— a [`SIKU_LEARNING_SPEC.md`](./SIKU_LEARNING_SPEC.md) (mecánica implementada del autolearning) y a [`SIKU_PRODUCT_SPEC.md`](./SIKU_PRODUCT_SPEC.md) §A (niveles N1/N2/N3, decisiones de producto). Este documento fija la ESTRATEGIA; aquellos, la implementación.

---

## 0. TL;DR — decisiones firmes

1. **El flywheel ya está medio montado.** `siku_turns` + `feedback_events` guardan la tripleta `(input → output → señal)` en crudo, incluido el `edit_diff` (corrección humana). El pattern cache comunitario ya es destilación incremental. No hay que reinventarlo: hay que **cerrar el bucle**.
2. **⚠️ No se destila de Claude/GPT para el modelo propio.** Los ToS de Anthropic/OpenAI prohíben usar su output para entrenar un modelo competidor. El *teacher* del modelo propio será un **modelo abierto de licencia permisiva** (Llama / Qwen / Mistral). El output de Claude se usa para servir a usuarios y para eval interna, **nunca como corpus de entrenamiento del modelo propio**.
3. **Palanca #1 de ahorro = caché semántica.** Hoy `pattern_key` es un hash EXACTO → peticiones equivalentes son misses distintos. Embeddings + similitud suben el hit-rate sin esperar al modelo propio. Es lo más rentable a corto plazo.
4. **El método de entrenamiento es DPO, no RLHF.** Una sola pérdida sobre pares `(chosen, rejected)`, sin reward model ni RL; entrenable en ~1 h en una GPU de consumo con ~2.000 pares. El `accepted_with_edits.edit_diff` que ya guardamos ES ese par.
5. **Calidad > volumen.** ~1.000 ejemplos limpios y deduplicados bastan (coincide con el umbral N3 de Carles). El cuello de botella no es cantidad de dato: es **procedencia, dedup y dominio de Carles**.
6. **PII de salud = bloqueador de diseño desde el día 1.** Nunca se fine-tunea sobre `raw_request` crudo. De-identificar + deduplicar ANTES de entrenar. Prerequisito ligado a la DPIA/D5.

---

## 1. El flywheel actual (qué ya recolectamos)

Estado real (ver [`SIKU_LEARNING_SPEC.md`](./SIKU_LEARNING_SPEC.md) para el detalle de tablas):

- **`siku_turns`** — la materia prima: reconstruye el par `(input = raw_request + context_bucket + sport) → (output = output_blocks)` con metadatos de coste/calidad (tier, model, tokens, latencia, `escalated`, `validator_errors/warnings`, `tool_calls`, `kb_version`, `prompt_hash`, `pattern_key`). Se guarda TODO el `raw_request` (decisión D2/A5).
- **`feedback_events`** — la etiqueta de preferencia: `accepted` (positivo fuerte), `accepted_with_edits` + **`edit_diff`** (positivo + corrección exacta = oro para preferencias), `rejected` (negativo), `regenerated` (negativo débil / par natural), `rating` (±1 explícito). `UNIQUE(turn_id, kind)` anti-spam.
- **`pattern_cache`** — conocimiento comunitario ya destilado: promoción anti-poisoning (≥5 usuarios distintos, ≥14 días, ratio negativo ≤0.2, re-validación), decay por rechazo/antigüedad. Cada patrón `active` sustituye una llamada al LLM.
- **`usage_ledger`** — coste por usuario/día/modelo. **`athlete_load`** — fatiga real (cero PII). **`athlete_memory`** — personalización por memoria, no por pesos (gate DPIA).
- **Vistas**: `siku_pattern_hit_rate_weekly`, `siku_tool_usage_weekly`, `siku_feedback_weekly`.

**Lo que la industria confirma:** la ventaja competitiva no es el dataset, es la **velocidad del bucle** (data engine). El caso canónico: InstructGPT de 1.3B fue preferido sobre GPT-3 de 175B —**100× más pequeño**— solo por mejores datos de preferencia ([InstructGPT, arXiv:2203.02155](https://arxiv.org/abs/2203.02155)). Tesla lo hace con "shadow mode": las intervenciones del conductor marcan qué datos capturar, ignorando lo que ya funciona ([Karpathy CVPR 2021](https://www.youtube.com/watch?v=g6bOwQdCJrc)).

**Riesgo del flywheel:** amplifica *lo que premias*, incluidos proxies malos. OpenAI reconoció públicamente (sicofancia, abril 2025) que optimizar sobre thumbs-up volvió el modelo servil. Sin buenos guardarraíles, es una "cinta de correr de datos", no un flywheel.

---

## 2. Qué capturar y en qué "momentos de oro"

SIKU ya emite los 5 eventos; el trabajo es **ensamblarlos en pares de preferencia**, no capturar más señales.

**Momentos de oro (alto valor):**
- **Accept-after-edit** (`edit_diff`): original = `rejected`, versión editada/enviada = `chosen` → **par DPO listo**, anclado en intención real. La señal más rica y gratis.
- **Regeneración**: primera respuesta = `rejected`, regenerada aceptada = `chosen`.
- **Thumbs / rating**: el pairwise más limpio.
- **Tarea completada con tool-use**: trayectoria donde el tool funcionó y el usuario aceptó = demostración positiva (análogo al *acceptance rate* de GitHub Copilot, ~1 de cada 3, su métrica de valor central).

**Qué NO capturar como verdad:**
- **Abandono / silencio**: ambiguo (¿satisfecho? ¿frustrado?). Señal confundida.
- **Hilos largos con feedback difuso**: la evidencia peer-reviewed muestra que entrenar sobre señales implícitas aquí **degradó** el rendimiento ([arXiv:2507.23158](https://arxiv.org/abs/2507.23158)). Trátalos como candidatos débiles filtrados, nunca como ground truth.

**Instrumentación prioritaria:** captura **pairwise** (que es justo la forma que consume DPO). Ya la tenemos en crudo; falta el ensamblador.

---

## 3. Política de tokens — cuándo tocar el LLM y cuándo no

Cascada de compuertas, **la más barata primero**. Cada capa solo ve el tráfico que la anterior no eliminó. Son complementarias, no competidoras.

| # | Compuerta | Estado en SIKU | Ahorro |
|---|-----------|----------------|--------|
| 1 | **Determinista / clasificador** (regex o clasificador sobre embeddings) para lo que no necesita generar | ⬜ Falta | 10–100× vs promptear ([arXiv:2408.03414](https://arxiv.org/pdf/2408.03414)) |
| 2 | **Caché semántica** (embeddings + similitud) | ⬜ **Falta — palanca #1** (hoy solo hash exacto) | = tasa de hit ([GPTCache](https://github.com/zilliztech/GPTCache)) |
| 3 | **Router barato→caro** (tiers T1/T2/T3 + escalado) | ✅ Implementado | ~2× real ([RouteLLM, arXiv:2406.18665](https://arxiv.org/abs/2406.18665)) |
| 4 | **Prompt caching de Anthropic** (prefijo: system+KB+tools) | ⬜ Falta (activar al encender la key) | −90% del prefijo ([Anthropic prompt caching](https://platform.claude.com/docs/en/docs/build-with-claude/prompt-caching)) |
| 5 | **Budgets + kill switch** | ✅ Implementado | corte duro |

**Guardarraíl de la caché semántica:** el riesgo es el **falso positivo** (servir algo "parecido" pero incorrecto). No aplicar a respuestas que dependen de estado que cambia (fatiga del día, memoria del atleta) sin incluir ese estado en la clave. Umbral de similitud conservador + re-validación con el validador Zod (como ya hace la promoción del pattern cache).

**Modelo abierto en T1:** el adapter multi-proveedor ya permite servir T1 con un modelo abierto (Groq/Together/vLLM) vía `SIKU_ROUTING_POLICY=v2`; el escalado cruza a Anthropic. Es el puente de código hacia N2 (self-host).

---

## 4. Camino al modelo propio (N1 → N2 → N3)

Alineado con [`SIKU_PRODUCT_SPEC.md`](./SIKU_PRODUCT_SPEC.md) §A4. Refinado con la evidencia:

- **N1 — hoy:** API externa + router + pattern cache. Objetivo: cerrar el flywheel y bajar coste con la cascada de §3.
- **N2 — self-host de modelo abierto:** servir T1 con un modelo abierto propio (vLLM en GPU serverless UE — RunPod/Modal; Railway no tiene GPU y solo orquesta). Coste marginal/token → casi 0 y soberanía del dato.
- **N3 — fine-tune propio:** cuando haya **~1.000+ sesiones aceptadas** limpias.

**Cómo se hace N3 (decisiones):**
1. **Teacher = modelo abierto** (Llama / Qwen / Mistral), NUNCA Claude/GPT (ToS — ver §6).
2. **Una tarea estrecha de alto volumen primero** (generar/ajustar un bloque de sesión), no un asistente general. Ahí el 10–50× de ahorro es real ([Together.ai](https://www.together.ai/blog/finetuning)); en razonamiento general amplio es donde la industria se sobrevende ([The False Promise of Imitating Proprietary LLMs, arXiv:2305.15717](https://arxiv.org/abs/2305.15717)).
3. **Destilar trazas de razonamiento (estilo Orca), no solo el output** — el estilo se copia fácil, la capacidad no ([Orca, arXiv:2306.02707](https://arxiv.org/abs/2306.02707)).
4. **Preferencias con DPO** ([arXiv:2305.18290](https://arxiv.org/abs/2305.18290)), no PPO-RLHF: sin reward model, sin RL, ~2.000 pares y ~1 h de GPU.
5. **QLoRA** para fine-tune barato ([arXiv:2305.14314](https://arxiv.org/abs/2305.14314)): modelo grande en una sola GPU, coste real de decenas de dólares.
6. **Calidad > volumen** ([LIMA, arXiv:2305.11206](https://arxiv.org/abs/2305.11206)): cientos–pocos miles de ejemplos limpios y deduplicados baten a decenas de miles ruidosos.

**Personalización = memoria, NUNCA pesos** (decisión de Carles, §4.4 LEARNING_SPEC): fine-tune por atleta es coste/escala absurdos + viola el derecho al olvido (pesos = sin borrado). La memoria vive en Postgres.

---

## 5. Guardarraíles (higiene de datos = defensa de mayor ROI)

- **Deduplicar agresivamente**: mejor accuracy con menos pasos y hasta **10× menos memorización** verbatim ([arXiv:2107.06499](https://arxiv.org/abs/2107.06499)). Mitiga los tres riesgos siguientes a la vez.
- **Mantener dato humano real en la mezcla**: el *model collapse* viene de *reemplazar* dato real por sintético, no de *acumularlo* junto a una base humana ([Nature 2024, arXiv:2305.17493](https://arxiv.org/abs/2305.17493)).
- **Curar la procedencia** del set de fine-tuning: **~250 documentos envenenados** bastan para meter un backdoor, independientemente del tamaño del modelo ([Anthropic 2025](https://www.anthropic.com/research/small-samples-poison)).
- **PII de salud** ([Carlini et al., arXiv:2012.07805](https://arxiv.org/abs/2012.07805)): los LLM memorizan y regurgitan verbatim. **Nunca fine-tunear sobre `raw_request` crudo** (dato de salud → HIPAA/GDPR). De-identificar + deduplicar antes de entrenar; considerar differential privacy (DP-SGD) para garantía formal. El `context_bucket` ya es discreto/anónimo; el `raw_request` no. **Ligado a la DPIA/D5: es prerequisito, no opcional.**

---

## 6. Restricción legal (ToS) — planificar desde ya

Los términos de servicio de **OpenAI y Anthropic prohíben usar su output para desarrollar modelos que compitan con ellos** ([OpenAI Service Terms](https://openai.com/policies/service-terms/)). Es riesgo **contractual** (terminación de cuenta), no una cuestión de copyright resuelta. Consecuencias operativas:

- El corpus de entrenamiento del modelo propio **no puede construirse a partir de `output_blocks` generados por Claude**. Se construye a partir de: (a) sesiones **aceptadas/editadas por usuarios reales** (dato del usuario, no output del vendor), y (b) un **teacher de modelo abierto**.
- El output de Claude puede seguir usándose para **servir a usuarios** y para **evaluación interna** (juez, baseline) — eso no es "desarrollar un modelo competidor".
- Registrar esta frontera en la DPIA y en cualquier pipeline de export.

---

## 7. Gaps priorizados y roadmap

| # | Gap | Impacto | Momento |
|---|-----|---------|---------|
| 1 | **Caché semántica** (embeddings sobre petición/contexto; pgvector en el Postgres propio) | Baja tokens **ya** | Ahora |
| 2 | **Prompt caching de Anthropic** activado | −90% del prefijo | Al encender la key |
| 3 | **Extractor a dataset** (JSONL de pares SFT + preferencia desde `siku_turns` + `feedback_events` + `edit_diff`, con dedup) | Habilita N3 | Antes de ~1.000 sesiones |
| 4 | **DPIA + de-identificación** de `raw_request` | Desbloquea el corpus legalmente | Prerequisito de N3 |
| 5 | **Judge inline** sobre tráfico real (hoy solo en el harness CLI) | Cura el corpus | Con la key |
| 6 | **Dominio de Carles** (B1–B7 vacío: tabla 7.4, KB bike/run/strength) | Techo de calidad | Continuo |

**Orden recomendado:** (1) caché semántica → (2) prompt caching → (3) extractor de dataset → (4) DPIA/de-id → (5) judge inline → entrenar N3. El dominio de Carles (6) es transversal y es el verdadero techo: sin él, un fine-tune aprende *preferencia de usuario*, no *corrección de entrenador*.

---

## Fuentes principales
Flywheel: [Karpathy data engine](https://x.com/karpathy/status/1599852921541128194) · [InstructGPT](https://arxiv.org/abs/2203.02155). Preferencias: [DPO](https://arxiv.org/abs/2305.18290) · [Constitutional AI / RLAIF](https://arxiv.org/abs/2212.08073) · [señales implícitas: cautela](https://arxiv.org/abs/2507.23158). Modelo propio: [Alpaca](https://crfm.stanford.edu/2023/03/13/alpaca.html) · [Orca](https://arxiv.org/abs/2306.02707) · [False Promise](https://arxiv.org/abs/2305.15717) · [LIMA](https://arxiv.org/abs/2305.11206) · [QLoRA](https://arxiv.org/abs/2305.14314) · [Together.ai](https://www.together.ai/blog/finetuning). Eficiencia: [RouteLLM](https://arxiv.org/abs/2406.18665) · [FrugalGPT](https://arxiv.org/abs/2305.05176) · [GPTCache](https://github.com/zilliztech/GPTCache) · [Anthropic prompt caching](https://platform.claude.com/docs/en/docs/build-with-claude/prompt-caching). Active learning: [Settles survey](https://burrsettles.com/pub/settles.activelearning.pdf). Riesgos: [dedup](https://arxiv.org/abs/2107.06499) · [model collapse](https://arxiv.org/abs/2305.17493) · [data poisoning 250 docs](https://www.anthropic.com/research/small-samples-poison) · [memorización/PII](https://arxiv.org/abs/2012.07805). Legal: [OpenAI Service Terms](https://openai.com/policies/service-terms/).

---

## Revision Log
**v1.0 (2026-07-08)** — Documento inicial. Investigación cruzada del estado real del código (auditoría de `siku_turns`/`feedback_events`/`pattern_cache`/router/budgets) con la evidencia de industria (data flywheel, DPO/RLHF/RLAIF, destilación/Orca/QLoRA/LIMA, cascada de eficiencia, active learning, riesgos de collapse/poisoning/PII, restricción ToS). Fija 6 decisiones firmes (§0) y el roadmap de 6 gaps (§7). Pendiente de firma de umbrales concretos por Carles.
