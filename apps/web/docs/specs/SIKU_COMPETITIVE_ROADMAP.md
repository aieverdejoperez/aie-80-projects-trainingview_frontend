# SIKU — Roadmap competitivo: qué falta para ser el mejor del mercado

**Versión:** 1.0 · 2026-07-08
**Autor:** Carles Siles (CTO) + Claude — investigación competitiva (con fuentes) cruzada con auditoría técnica del código real.
**Estado:** DOCTRINA de dirección. Prioriza dónde invertir para ganar; los umbrales/metodología los firma Carles.

> Complementa a [`SIKU_PRODUCT_SPEC.md`](./SIKU_PRODUCT_SPEC.md), [`SIKU_SPEC.md`](./SIKU_SPEC.md), [`SIKU_LEARNING_SPEC.md`](./SIKU_LEARNING_SPEC.md) y [`SIKU_SELF_IMPROVEMENT_STRATEGY.md`](./SIKU_SELF_IMPROVEMENT_STRATEGY.md). Jira: Módulo **TV-846 "SIKU"**.

---

## 0. Tesis (y las verdades incómodas)

La investigación del mercado 2026 (WHOOP Coach, Oura Advisor, TrainingPeaks, Athletica, TriDot, Runna/Strava, Humango, Fitbit/Gemini, Intervals.icu…) deja tres verdades duras:

1. **El plan de entrenamiento estático es *commodity*.** Los LLM ya lo escriben casi indistinguible de un experto (en un estudio, solo 4/6 coaches acertaron cuál era de IA). No se compite ahí.
2. **El wrapper de LLM conversacional también se comoditiza** (Custom GPTs DIY sobre datos de Garmin). No es el foso.
3. **El foso real es el *flywheel de datos longitudinal propio* + la *integración de plataforma unificada multideporte*** — el activo nativo de TrainingView. WHOOP/Oura/Strava están comprando o construyendo justo eso.

**Posicionamiento:** copiloto que **aumenta al coach** (human-in-the-loop), con **honestidad de mecanismo** (decir qué es reglas, qué es ML, qué es LLM). USA Triathlon lo dice: "el plan es commodity; la relación y el accountability son el foso". Las alucinaciones del LLM son intrínsecas → experto-en-el-bucle es requisito, no lujo ([JMIR e75849](https://www.jmir.org/2025/1/e75849)).

**Sweet spot de SIKU:** poseer los datos multideporte unificados, hacer la adaptación *explicable y consciente de la vida real*, y **cerrar el bucle planeado↔ejecutado por conversación** — algo que ningún incumbente hace junto.

---

## 1. Lo que SIKU ya cubre (paridad — no darlo por poco)
Conversacional + memoria por atleta (F4) · recomendación diaria según fatiga real TSB/CTL/ATL (S2 + ingesta §9) · genera y muta sesiones y periodización (S1/S3) · multideporte · **flywheel propio** (autolearning F1–F5). Muchos "AI coaches" del mercado no tienen ni chat (TriDot) o su capa generativa es floja (Garmin Active Intelligence).

---

## 2. Capacidades para ser el mejor — priorizadas, con gap técnico REAL

Leyenda dueño del bloqueo: **SIKU** (packages/siku + apps/siku-service, autónomo) · **Pedro** (backend/src) · **Carles** (metodología `[CARLES]`, no código) · **Plataforma** (otro feature / infra).

| # | Capacidad | Tipo | Qué falta (núcleo) | Dueño | Estado |
|---|-----------|------|--------------------|-------|--------|
| 5 | **Trust & Safety** (banderas rojas + escalado a humano) | **Diferenciador HOY** | KB `safety.md` + guardarraíles en prompt (sobreentrenamiento, dolor torácico, RED-S/TCA) + evals de seguridad | **SIKU** | ✅ **Desbloqueable ya** |
| 4 | **Explicabilidad** (el "porqué" en lenguaje de coach) | Diferenciador | `basis`/`ctaWhy` ya se emiten; falta metodología (`load-metrics.md` vacío `[CARLES]`) + atar a HRV | **SIKU** (techo Carles/HRV) | ✅ **Parcial ya** |
| 1 | **Cerrar el bucle** (ejecutado vs planeado → re-planificar) | **Diferenciador #1** | El dato de sesión EJECUTADA no existe: `Complete()` es código muerto, módulo `TrainingResult` es scaffold vacío, sin endpoint de resultado | **Pedro** (habilitador) → SIKU (ingesta+tool, S-M) | 🔴 **Bloqueada** |
| 2 | **Carga integrada cross-sport** (swim+bike+run+fuerza ponderada) | Diferenciador (killer del tri) | El backend **no tiene ningún modelo de carga**; SIKU ve un escalar agregado. Falta PMC per-disciplina + ponderación | **Pedro** + **Carles** (ponderación) | 🔴 **Bloqueada** |
| 3 | **Wearables / HRV / sueño** (señal cruda) | Paridad | **Cero integración** (solo telemetría live efímera + stubs). Falta OAuth+webhooks+almacenamiento HRV/sueño + ingesta a SIKU | **Pedro/Plataforma** (el mayor lift) | 🔴 **Bloqueada** |
| 6 | **Proactividad** (outlook, debrief, avisos) | Paridad (table-stakes) | S2 es PULL; **no hay scheduler ni canal de push** en ningún repo. SIKU sabe generar, no puede iniciar | **Plataforma** (+ dato ejecutado para el debrief) | 🔴 **Bloqueada** |
| — | **Vídeo de técnica** (fusionado con el plan) | Frontera / futuro | Nada; running maduro (Ochy), natación es frontera | Plataforma + partner | ⏳ Apuesta a largo plazo |

**Techo transversal (todas dependen de esto):** el **contenido de dominio `[CARLES]`** — `planning-rules.md`, `load-metrics.md`, tabla 7.4 material×estilo, KB bike/run/strength, rúbricas del judge, y la ponderación cross-sport. Sin metodología real, SIKU "regurgita a Friel/Coggan" — la queja #1 de los usuarios sofisticados. Con honestidad científica: taper Bosquet (−41–60% volumen, 8–14 días), guiado por HRV, y **ACWR/scores como *flags suaves*, NUNCA gates duros** (el ACWR está científicamente cuestionado — mostrar carga aguda y crónica por separado).

---

## 3. Plan de ataque

### Fase A — lo que SIKU hace YA (autónomo, sin esperar a nadie)
1. **Trust & Safety (#5)** — el mayor ROI/menor riesgo, y diferenciador *hoy* porque la IA mainstream abandonó los disclaimers (ECRI lo nombró hazard sanitario #1 de 2026). KB de seguridad + detección de banderas rojas + respuesta de derivación a humano/profesional + golden cases y rúbrica de judge de safety. Umbrales clínicos revisados por Carles/experto. **Empezar por aquí.**
2. **Explicabilidad (#4)** — reforzar el "porqué" estructurado en el prompt/output; queda con techo hasta que Carles rellene `load-metrics.md` y exista HRV.
3. **Preparar el shape** per-sport del `AthleteLoadSchema` (trivial), listo para cuando exista el dato — sin gastar más hasta entonces.

### Fase B — depende de Carles (metodología, no código)
4. Rellenar los `[CARLES]`: `planning-rules.md`, `load-metrics.md`, tabla 7.4, KB por deporte, rúbricas, ponderación cross-sport. **Es el techo de calidad real de todo.**

### Fase C — depende del backend de Pedro (el desbloqueo de las apuestas grandes)
5. **Dato de sesión ejecutada** (`TrainingResult` real + endpoint de completar/subir resultado) → habilita **cerrar el bucle (#1)** y el debrief post-sesión (#6). *Es la pieza de mayor palanca que hay que pedirle a Pedro.*
6. **Modelo de carga per-disciplina** (PMC en backend) → habilita **carga cross-sport (#2)**.
7. **Integración de wearables** (OAuth+webhooks+HRV/sueño) → habilita **#3** y da profundidad a #4.
8. **Scheduler + canal de entrega** (push/web-push/in-app) → habilita **proactividad (#6)**.

Para cada una, el trabajo de SIKU (schema de ingesta + tool de lectura + prompt) es **S-M** y llega *después* del dato: no tiene sentido construirlo antes.

---

## 4. Qué pedirle a Pedro (orden de palanca)
1. **`TrainingResult` + endpoint de resultado de sesión ejecutada** — desbloquea la apuesta #1 (cerrar el bucle), que es donde SIKU gana. Máxima prioridad.
2. Modelo de carga per-disciplina (PMC) — desbloquea cross-sport.
3. Integración de wearables + almacenamiento HRV/sueño — el lift mayor; paridad con WHOOP/Oura.
4. Scheduler + canal de push — proactividad.

---

## Fuentes principales
Mercado/mecanismos: [sensai.fit](https://www.sensai.fit/blog/ai-coaching-endurance-athletes-runners-cyclists) · [WHOOP Coach/OpenAI](https://www.whoop.com/us/en/thelocker/introducing-whoop-coach-powered-by-openai/) · [Oura Advisor](https://ouraring.com/blog/oura-advisor/) · [Fitbit/Gemini](https://blog.google/products/fitbit/fitbit-ai-personal-health-coach-preview/) · [Strava compra Runna](https://press.strava.com/articles/strava-to-acquire-runna-a-leading-running-training-app) · [TriDot](https://www.tridot.com/what-tridot-delivers) · [Athletica](https://athletica.ai/about-ai-coaching-training) · [Intervals.icu PMC](https://www.intervals.icu/features/fitness-chart/). Ciencia: taper [Bosquet](https://pubmed.ncbi.nlm.nih.gov/17762369/) · ACWR cuestionado [Impellizzeri](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938/) / [Time to Dismiss](https://link.springer.com/article/10.1007/s40279-020-01378-6) · HRV-guided [Granero-Gallegos](https://pmc.ncbi.nlm.nih.gov/articles/PMC7663087/) · sobreentrenamiento [Meeusen](https://pubmed.ncbi.nlm.nih.gov/23247672/). Confianza/límites: [USA Triathlon](https://www.usatriathlon.org/articles/AI-for-Coaches:-The-Real-Upgrade-Isn't-in-Your-Training-Plans) · [JSSM planes ChatGPT](https://pmc.ncbi.nlm.nih.gov/articles/PMC10915606/) · [ECRI hazard #1](https://pmc.ncbi.nlm.nih.gov/articles/PMC12991190/) · [lo que piden los self-coached](https://forum.intervals.icu/t/the-ai-coach-we-self-coached-athletes-want/116591).

---

## Revision Log
**v1.0 (2026-07-08)** — Roadmap inicial. Investigación competitiva (líderes 2026 + ciencia del deporte) cruzada con auditoría técnica del código real (frontend + backend + siku-service). Veredicto: el foso de SIKU es el flywheel + integración multideporte; las apuestas ganadoras (#1 cerrar el bucle, #2 cross-sport, #3 wearables, #6 proactividad) están **bloqueadas por backend de Pedro**; SIKU puede atacar YA **#5 Trust&Safety** (mayor ROI) y **#4 Explicabilidad**; el techo real es el dominio `[CARLES]`. Fase A/B/C + lista priorizada de peticiones a Pedro.


---

## 5. Iniciativa en Curso: Graph RAG (Base de Conocimiento Científico)

Para evitar la monotonía en la prescripción y elevar a SIKU al nivel de un coach de élite real sin explotar la ventana de tokens, se ha diseñado la arquitectura **Graph RAG**. Esta iniciativa inyectará ciencia deportiva hiper-específica en cada turno de forma auditable.

### Roadmap de Ejecución (Graph RAG)

#### Fase 1: Arquitectura Core y V6 (✅ YA REALIZADA - Agosto 2026)
**Responsable:** SDD Engineer / Backend
- Refactor del motor de SIKU al *Vercel AI SDK* (streamText).
- Implementación de **Tools Estructurados** (pply_session_blocks adaptado al árbol de élite V6ExerciseNode).
- Creación del **System Prompt Builder** (uilder.ts) y de los guardarraíles clínicos (safety.md, 
otation.md).
- Inyección de **Semilla de Variabilidad** matemática para evitar monotonía estructural de forma inmediata.

#### Fase 2: Definición Ontológica y Curación de Datos (⏳ PENDIENTE)
**Responsable:** Equipo de Deporte / Entrenadores Élite (Carles) + CTO
- Recopilar los libros, manuales y directrices científicas en una carpeta (en PDF o Markdown).
- Definir la **Ontología Básica**: Aprobar si dejamos que el LLM invente entidades (Nodos) libremente o si el equipo deportivo define una lista maestra de Nodos permitidos (Ej. 'Umbral', 'VO2Max', 'TSB').
- Arbitrar cómo manejar las contradicciones entre libros.

#### Fase 3: Tuberías de Base de Datos y Backend (⏳ PENDIENTE)
**Responsable:** SDD Engineer / Backend (Ingeniería de Datos)
- Escribir y ejecutar la **Migración SQL** en PostgreSQL para crear el grafo (kg_nodes y kg_edges).
- Desarrollar el script de **Ingesta Offline** (scripts/ingest-graph.ts) que use openai.embeddings para procesar los libros de la Fase 2 y llenar las tablas.

#### Fase 4: Conexión RAG al Motor de SIKU (⏳ PENDIENTE)
**Responsable:** SDD Engineer / Backend + Prompt Engineer
- Modificar el archivo uilder.ts (preparado con un TODO) para conectarse a Postgres.
- Programar la **Query SQL de Recuperación** (Sub-Graph Fetch) que lee la frase del atleta, busca en el grafo y concatena los principios científicos relevantes.

#### Fase 5: QA y Consumo Frontend (⏳ PENDIENTE)
**Responsable:** Frontend / QA
- Verificar que las sesiones devueltas por pply_session_blocks se renderizan perfectamente en el V6ExerciseNode de la UI.
- Realizar tests adversariales (Ej. intentar que SIKU contradiga el grafo o los límites de safety.md).
