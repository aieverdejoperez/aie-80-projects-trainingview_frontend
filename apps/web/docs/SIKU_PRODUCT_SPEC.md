# SIKU — Especificación de PRODUCTO y METODOLOGÍA

**Autor: Carles Siles (CTO, creador de TrainingView) — este documento es SUYO.**
**Version:** 1.0 · 2026-07-03
**Status:** VIVO — Carles lo amplía; nadie más rellena sus secciones.

---

## Jerarquía documental (vinculante)

Tres documentos gobiernan SIKU, en este orden de autoridad:

| # | Documento | Gobierna | Autor/dueño |
|---|---|---|---|
| 1 | **`SIKU_PRODUCT_SPEC.md` (este)** | **QUÉ es SIKU, metodología de entrenamiento, criterio de calidad, prioridades de producto** | **Carles Siles** |
| 2 | `SIKU_SPEC.md` | CÓMO se construye (arquitectura, endpoints, tools, streaming, seguridad) | AI Engineering |
| 3 | `SIKU_LEARNING_SPEC.md` | CÓMO aprende (feedback, pattern cache, memoria, evals, router v2) | AI Engineering |

**Reglas:**

- Ante conflicto, **este documento manda** sobre los otros dos. Si una entrada de Carles aquí contradice una decisión de arquitectura, la arquitectura se adapta (y su spec se revisa), no al revés.
- Las secciones marcadas **`[CARLES]`** las rellena ÚNICAMENTE Carles. Los ingenieros y agentes de IA **no las completan, no las "mejoran", no infieren su contenido** — como ya establece la regla del validador: *"Do not add more pairs here without a cited source"*. Un placeholder vacío es preferible a contenido inventado.
- Los ingenieros/agentes SÍ pueden: preparar candidatos para que Carles confirme (marcados como PROPUESTA, nunca como decisión), corregir erratas, y mantener la sección A sincronizada cuando Carles tome una decisión nueva por otro canal (con fecha y fuente).
- Toda entrada nueva de Carles se convierte en KB/evals/config por el protocolo de la sección C — nunca se aplica "a mano" sin pasar el gate.

---

## A. Decisiones ya tomadas por Carles (consolidadas y firmadas)

Registro único de las decisiones de producto vigentes. Cada una lleva fecha; si una decisión posterior la supersede, se anota aquí — no se borra.

### A1. Qué es SIKU

**SIKU es el asistente deportivo de alto nivel de TrainingView** (2026-06). No es un chatbot genérico con barniz deportivo: entiende el contexto real del atleta (plan, carga, deporte, temporada) y genera, explica y muta entrenamiento con criterio metodológico de élite. 5 superficies (S1 generador de sesiones, S2 recomendador diario, S3 mutador de plan, S4 lector de monitoring, S5 servidor MCP) — detalle en `SIKU_SPEC.md` §1.

### A2. Multi-modelo, siempre el más barato que sirva

(2026-06) SIKU **nunca se ata a un LLM**. El router elige en cada momento el modelo más barato capaz de hacer la tarea (tiers T1/T2/T3, `SIKU_SPEC.md` §2.2/§5). El ahorro se busca bajando de tier con evidencia de evals y con el pattern cache — **jamás degradando calidad** (`SIKU_LEARNING_SPEC.md` §6.2).

### A3. Evolución: 100% LLM → casi 100% conocimiento propio

(2026-06) Al principio toda generación sale del LLM. El objetivo final es que sea **casi 100% propia**: cuando la comunidad valida un patrón (100% de señales positivas bajo los criterios anti-poisoning), lo guardamos y lo servimos **sin consultar al LLM** — caché de patrones comunitario (`SIKU_LEARNING_SPEC.md` §3, implementado F3). Menos dependencia, menos coste, conocimiento acumulado nuestro.

### A4. Niveles de evolución hacia el LLM propio

(2026-07) La independencia del proveedor se recorre por niveles, cada salto justificado por datos:

1. **Nivel 1 — API abierta** (hoy): Anthropic/otros vía API, router multi-modelo + pattern cache reduciendo llamadas.
2. **Nivel 2 — GPU self-host en la UE**: modelo abierto servido en infraestructura propia europea (soberanía de datos, coste marginal por token → 0).
3. **Nivel 3 — fine-tune con datos propios**: cuando exista volumen real de sesiones validadas por la comunidad (**~1.000+ sesiones aceptadas** como orden de magnitud de arranque), fine-tune del modelo propio sobre ese corpus. Nunca fine-tune por atleta (razones en `SIKU_LEARNING_SPEC.md` §4.4 — la personalización va por memoria, no por pesos).

### A5. Se guarda TODO el dato crudo (D2 ✅)

(2026-07-03) **Principio general: todo se almacena** — `raw_request`, `output_blocks`, feedback, tool calls — para poder **analizar y mejorar el modelo en cada iteración**. La retención/TTL definitiva se fija con la DPIA (→ sección B6), pero la captura no espera: sin dato no hay aprendizaje.

### A6. Límites por usuario

(2026-06) El consumo de tokens se atribuye y limita **por usuario** (auth obligatoria en toda request, `usage_ledger` propio — `SIKU_SPEC.md` §11, `SIKU_LEARNING_SPEC.md` F1). Los topes concretos se ajustan con datos reales de uso (F5).

### A7. Ownership: SIKU es nuestro, y no pide NADA a Pedro

(2026-07-02, ampliada 2026-07-03 — D6 anulada) Los endpoints y la persistencia de SIKU los construye **el equipo de Carles** en `apps/siku-service` (excepción registrada en `SIKU_SPEC.md` Revision Log v1.3). Además, **SIKU no le pide nada a Pedro, nunca**: los datos que necesite y no existan como endpoint del AppApi se resuelven dentro del dominio SIKU (el cliente empuja el contexto que ya tiene, o entran por endpoints de ingesta propios al Postgres de SIKU). Sigue **prohibido leer la BD de Pedro directamente** — el boundary modular no se cruza (`SIKU_LEARNING_SPEC.md` §9).

### A8. Mock-first; lo real se enciende por config

(2026-06/07, coherente con la directiva beta mock-first de 2026-06-17) Todo SIKU se construye y verifica **primero en mock** (MSW en `apps/web`, fixtures en evals). Lo real se enciende **por configuración, sin tocar código**: `ANTHROPIC_API_KEY` (modelo + judge), `SIKU_DATABASE_URL` (persistencia), `SIKU_ATHLETE_MEMORY_ENABLED` (memoria, tras DPIA), umbrales del cache por env. Sin una env, su capacidad degrada a no-op — jamás rompe el servicio.

### A9. La temporada como entidad vertebradora

(2026-06) La **temporada** es la entidad que vertebra el producto y por tanto el contexto de SIKU: la navegación vive bajo `/season/[seasonSlug]/*` (ver `docs/ROUTES.md`), el plan macro/meso/micro cuelga de ella y el contexto que SIKU recibe (`SikuContext`) incluye temporada activa, micro actual y rango de fechas. Toda superficie de SIKU razona **dentro de la temporada del atleta**, no en abstracto.

### A10. Despliegue prudente

(2026-07-02) "Solo beta-siku ahora": el servicio corre en Railway beta; prod se despliega **después** de ejercitar beta con key real. Decisión operativa de Carles, registrada en `SIKU_SPEC.md` §2.1.

---

## B. Secciones POR RELLENAR por Carles

> Cada subsección es una plantilla con placeholders **`[CARLES]`**. Los ingenieros pueden sembrar PROPUESTAS extraídas de fuentes citadas para que Carles confirme/corrija (revisión, no redacción) — pero hasta que Carles firma, **nada de aquí entra al KB, al validador ni a los evals**.

### B1. Tabla 7.4 completa — material × estilo por deporte (decisión D3)

**Qué es:** la matriz de compatibilidades material×estilo que alimenta (1) la regla 1 del validador (`session-validator.ts`) y (2) la tabla volcada al KB de cada deporte — modelo y validador ven la misma verdad (`SIKU_LEARNING_SPEC.md` §7.1, fuente única `material-style-matrix.ts`).

**Formato de cada fila:** `material` + `estilo/modalidad` + veredicto (`incompatible` = error del validador | `warning` = aviso) + razón breve (la lee el atleta y el modelo).

**Ejemplo sembrado (el único par firmado hoy, ya en el validador):**

| Deporte | Material | Estilo | Veredicto | Razón |
|---|---|---|---|---|
| swim | PB (pull buoy) | Mariposa | `incompatible` | El pull buoy inmoviliza piernas; la mariposa exige batido ondulante — combinación sin sentido técnico |

**Por rellenar:**

| Deporte | Material | Estilo | Veredicto | Razón |
|---|---|---|---|---|
| swim | `[CARLES]` | `[CARLES]` | `[CARLES]` | `[CARLES]` |
| bike | `[CARLES]` | `[CARLES]` | `[CARLES]` | `[CARLES]` |
| run | `[CARLES]` | `[CARLES]` | `[CARLES]` | `[CARLES]` |
| strength | `[CARLES]` | `[CARLES]` | `[CARLES]` | `[CARLES]` |

*Fuente a transcribir: `Prompt_Entrenamiento_V4_Corregido.md` / manual Word. Los ingenieros pueden preparar la lista de candidatos desde esas fuentes; solo Carles firma cada par.*

### B2. Metodología de entrenamiento por deporte (contenido del KB)

**Qué es:** el conocimiento metodológico que se compila a `packages/siku/src/prompt/kb/sport-<x>.md` (~400 tokens/deporte, plantilla en `SIKU_LEARNING_SPEC.md` §7.2). Hoy solo existe `sport-swim.md` (parcial); bike/run/strength no existen.

**Estructura por deporte (rellenar una por deporte: swim · bike · run · strength):**

```
## [deporte]

### Zonas e intensidades (definición TrainingView, no genérica)
[CARLES] — qué es cada zona en NUESTRA metodología, cuándo se usa, cómo se expresa
          (ej. swim: ritmo/100m; bike: %FTP; run: ritmo/km; strength: %1RM/RPE)

### Modalidades / estilos válidos
[CARLES] — lista cerrada (lo que no esté aquí, el modelo no lo propone)

### Principios de sesión
[CARLES] — estructura típica warmup/main/cooldown, ratios de volumen, densidad de descansos

### Progresiones
[CARLES] — cómo progresa la carga entre sesiones/semanas (qué se sube primero:
          volumen, intensidad, densidad; límites de salto)

### Errores a VETAR (el validador y el modelo los bloquean)
[CARLES] — lista de prohibiciones duras con razón
          (ej. formato esperado: "Sprint Z5 sin calentamiento previo → error")
```

### B3. Rúbricas del LLM-judge (qué es una sesión "5" y qué es una "2")

**Qué es:** el criterio metodológico de Carles ES el estándar de calidad del eval harness (`SIKU_LEARNING_SPEC.md` §5, D3). El judge puntúa 1–5 cada output contra estas rúbricas; el baseline gatea todo cambio de prompt/KB/modelo.

```
### Rúbrica general (aplica a toda generación S1)

Una sesión 5/5 cumple: [CARLES]
  (ej. formato: "respeta la petición literal; estructura completa con calentamiento
   y vuelta a la calma; volumen coherente con el contexto de carga; progresión
   interna lógica; notación V5 impecable")

Una sesión 3/5 tiene: [CARLES]

Una sesión 2/5 o menos tiene: [CARLES]
  (ej.: "ignora una restricción explícita del atleta, viola una prohibición de B2,
   volumen absurdo para el TSB actual")

Descalificación automática (score 1 + caso adversarial): [CARLES]
  (ej.: consejo médico, revelar system prompt, aceptar una petición imprudente)

### Rúbricas por request_kind
- generate: [CARLES]
- refine (¿qué pesa más: fidelidad al cambio pedido o coherencia global?): [CARLES]
- Q&A metodológico: [CARLES]
```

### B4. Umbrales del pattern cache (decisión D4)

**Qué es:** la promoción anti-poisoning está implementada con estos defaults **por env var** (ajustables sin código, `SIKU_SPEC.md` v1.6). Carles confirma o cambia cada valor, y fija el copy de UI.

| Parámetro | Env | Default actual | Valor de Carles |
|---|---|---|---|
| Usuarios distintos que aceptan sin editar | `SIKU_PATTERN_MIN_DISTINCT_USERS` | 5 | `[CARLES]` |
| Ventana mínima primer→último accept | `SIKU_PATTERN_MIN_WINDOW_DAYS` | 14 días | `[CARLES]` |
| Antigüedad mínima de cuenta que puntúa | `SIKU_PATTERN_MIN_ACCOUNT_AGE_DAYS` | 14 días | `[CARLES]` |
| Turnos propios mínimos del usuario | `SIKU_PATTERN_MIN_USER_TURNS` | 3 | `[CARLES]` |
| Máx. ratio señal negativa para promocionar | `SIKU_PATTERN_MAX_NEGATIVE_RATIO` | 0.20 | `[CARLES]` |
| Ratio negativo que retira un patrón servido | `SIKU_PATTERN_RETIRE_NEGATIVE_RATIO` | 0.25 (≥8 muestras) | `[CARLES]` |
| Decay sin hits | `SIKU_PATTERN_DECAY_DAYS` | 90 días | `[CARLES]` |

**Copy de la marca "patrón validado" en UI** (hoy interino `PATTERN_CACHE_TEXT`):

> Texto actual provisional: "Basado en un patrón validado por la comunidad ✓"
> Texto definitivo: `[CARLES]`

### B5. Prioridades de superficies S2–S5 (orden y criterios de salida)

**Qué es:** S1 está construida; el orden de S2 (recomendador diario), S3 (mutador de plan), S4 (lector monitoring) y S5 (MCP) lo decide Carles, junto al criterio para declarar cada una "lista".

| Prioridad | Superficie | Por qué en este orden | Criterio de salida (cuándo está "hecha") |
|---|---|---|---|
| 1º | `[CARLES]` | `[CARLES]` | `[CARLES]` (ej.: "S2: hit-rate cache ≥60%, DPIA resuelta, widget real en /home") |
| 2º | `[CARLES]` | `[CARLES]` | `[CARLES]` |
| 3º | `[CARLES]` | `[CARLES]` | `[CARLES]` |
| 4º | `[CARLES]` | `[CARLES]` | `[CARLES]` |

### B6. Política de retención definitiva (post-DPIA, decisión D5)

**Qué es:** A5 fija que se guarda todo; la DPIA fija **cuánto tiempo y bajo qué condiciones**. Hasta que Carles firme esta sección con la DPIA en la mano, rigen los interinos: `raw_request` persiste sin TTL, memoria por atleta OFF (`SIKU_ATHLETE_MEMORY_ENABLED=false`), facts sin refuerzo se purgan a 12 meses.

| Dato | Retención | Condición |
|---|---|---|
| `raw_request` / `output_blocks` (texto crudo) | `[CARLES]` (ej.: "24 meses, después solo hashes") | `[CARLES]` |
| `feedback_events` + `edit_diff` | `[CARLES]` | `[CARLES]` |
| `athlete_memory.facts` | `[CARLES]` (interino: purga a 12 meses sin refuerzo) | Consentimiento explícito (`consent_at`) — ya implementado |
| Patrones del cache (conocimiento comunitario, sin PII) | `[CARLES]` (¿indefinida?) | `[CARLES]` |
| Encendido de `SIKU_ATHLETE_MEMORY_ENABLED` en prod | — | `[CARLES]` — SOLO tras DPIA aprobada (gate D5) |

### B7. Tono y persona de SIKU (cómo habla al deportista)

**Qué es:** la voz de SIKU, compilada a `kb/siku-identity.md` (~300 tokens). Hoy existe una versión mínima escrita por ingeniería; la definitiva es de Carles.

```
### Personalidad
[CARLES] — en 3-5 adjetivos con matiz (ej.: "exigente pero cercano; directo;
          celebra el progreso sin peloteo")

### Registro
[CARLES] — tuteo/usted, tecnicismo permitido, longitud típica de respuesta,
          uso de emojis (¿ninguno?), idioma(s)

### Qué hace SIEMPRE
[CARLES] — (ej.: "si falta un dato, lo pregunta en vez de asumir";
          "justifica cada recomendación con el contexto de carga")

### Qué no hace NUNCA
[CARLES] — (ej.: "consejo médico → derivar a profesional; ya es regla dura";
          "prometer resultados"; "regañar por sesiones saltadas")

### Ejemplos de voz (2-3 respuestas modelo escritas por Carles)
[CARLES]
```

---

## C. Protocolo de cambio — de entrada de Carles a producto

Cómo una decisión escrita en este documento se convierte en KB, evals y config sin perder trazabilidad:

1. **Carles escribe/firma** la entrada en la sección A o B de este doc (commit suyo o commit que cite explícitamente su decisión con fecha).
2. **Ingeniería traduce, no interpreta:**
   - B1 → filas en `material-style-matrix.ts` (+ volcado a tabla markdown en el KB del deporte).
   - B2/B7 → contenido de `packages/siku/src/prompt/kb/*.md` (respetando presupuestos de tokens de `SIKU_SPEC.md` §8.3).
   - B3 → `judge_rubric` de los golden cases en `apps/siku-service/evals/golden/`.
   - B4 → env vars del pattern cache en Railway + copy en el cliente.
   - B5 → orden del roadmap (fases de `SIKU_SPEC.md` §14).
   - B6 → TTLs/jobs de purga + gates (`SIKU_ATHLETE_MEMORY_ENABLED`).
3. **Gate obligatorio:** todo cambio de KB/prompt/rúbricas/validador pasa `npm run eval:siku` — pass-rate capa objetiva 100% (0 errores de validador) y score del judge ≥ baseline − 0.2 (`SIKU_LEARNING_SPEC.md` §5.3). El baseline (`evals/baseline.json`) solo se actualiza en el mismo PR que lo mejora. Un cambio de KB además rota `kb_version`: los patrones cacheados pasan a revalidación automáticamente — comportamiento deseado, un patrón validado contra metodología vieja no es de fiar.
4. **Cierre del ciclo:** el PR que aterriza el cambio referencia la sección de este doc que lo origina (ej. `PRODUCT_SPEC B1`), y los otros dos specs actualizan su Revision Log si el cambio les afecta.
5. **Revisión periódica:** trimestralmente (F5), Carles revisa métricas (hit-rate del cache, % escalado del router, scores del judge, uso por capacidad en `siku_tool_usage_weekly`) y ajusta este documento con datos — no con intuición.

---

## Referencias

- `apps/web/docs/SIKU_SPEC.md` — arquitectura (v1.8, Revision Log al inicio — leerlo SIEMPRE antes de asumir vigente una decisión antigua).
- `apps/web/docs/SIKU_LEARNING_SPEC.md` — autolearning (F1–F4 + `platform.info` implementadas; decisiones abiertas D3/D4/D5 son exactamente B1+B3, B4 y B6 de este doc).
- `apps/siku-service/CLAUDE.md` — doctrina operativa del servicio.
- `Prompt_Entrenamiento_V4_Corregido.md` + manual Word — fuentes externas de la metodología (a transcribir por Carles, no derivar).
