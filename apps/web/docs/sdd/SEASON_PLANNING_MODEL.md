# Modelo de dominio: Temporada → Planificación

**Versión:** 1.0 · 2026-07-09
**Autor:** Carles Siles (CTO) + Claude — investigación de periodización de élite (con fuentes) + auditoría del código.
**Estado:** DOCTRINA DE DISEÑO aprobada. Guía la reestructuración del feature `planning/seasons` y su backend (hoy vacío).
**Alcance:** separar "Temporada" de "Planificación" en toda la app (store, contratos, rutas, UI, SIKU, backend).

---

## 0. El problema (estado actual)
Hoy la app maneja **un único objeto `PlanningSchema`** que mezcla dos responsabilidades: la identidad de la temporada (nombre, deporte, fechas, objetivo, estado) **y** el árbol de periodización (macro→meso→micro→días→sesiones). El código lo llama `Planning`; la UI/rutas lo llaman "temporada". No existe un nivel Temporada por encima ni versionado del plan. El backend (`backend/src/Modules/TrainingPlanning/`) es un scaffold **sin entidades** → es el momento barato para corregirlo.

## 1. El modelo correcto (3 niveles)
```
Atleta
 └─ Temporada (Season)             [N por atleta, NO solapadas; histórico plurianual]
     ├─ Objetivos/Eventos A/B/C    [cuelgan de la Temporada; la carrera A es el ancla inmóvil]
     └─ Planificación (Plan)       [N por Temporada; UNA activa; VERSIONADAS]
         └─ Macrociclo             [1-N; uno por pico/carrera A]
             └─ Mesociclo → Microciclo → Día → Sesión  [Sesión: disciplina swim/bike/run/fuerza + carga]
```
*(Nivel opcional futuro: **Ciclo plurianual** por encima de Temporada, para atletas olímpicos/quadrennial. No se construye ahora; Atleta→Temporadas encadenadas basta y se puede añadir sin romper.)*

## 2. Las dos entidades

### Temporada (Season) — el "qué y cuándo"
El **contenedor con objetivos**, estable. Atributos:
- `id`, `name`, `athlete_id`/`group_id`
- `sport` (principal; una temporada puede ser multideporte — triatlón)
- `start_date`/`end_date` — **marco de longitud variable** (9-18 meses, no 12 fijos; se define por el ciclo hacia los objetivos)
- `objectives[]` A/B/C (evento + fecha + prioridad; la **A** dispara pico+taper)
- `periodization_model` (lineal / bloques-ATR / ondulante — es un **atributo**, no una estructura distinta)
- `status` (activa / borrador / completada / archivada)
- KPIs de resumen (para comparar temporadas entre sí)

### Planificación (Plan) — el "cómo"
El **árbol de periodización**, cambiante y **versionado**. Atributos:
- `id`, `season_id` (pertenece a UNA temporada)
- `name` (p. ej. "Maestra", "Post-lesión junio", "Plan B")
- `version_kind`: `master` | `replan` | `contingency`
- `is_active` (una activa por temporada)
- `start_date`/`end_date` — **hereda el marco de la temporada**; una re-plan puede acotar su rango al tiempo restante
- `macrocycles[]` → mesocycles → microcycles → days → sessions

## 3. Decisiones firmes (con fundamento)
1. **Temporada ≠ Planificación: dos entidades.** Es lo que hacen las plataformas serias — TrainingPeaks separa el **ATP** (contenedor-temporada) del **Training Plan** (plantilla); Intervals.icu separa el "Annual Training Plan Builder" del "Plan". [TrainingPeaks](https://help.trainingpeaks.com/hc/en-us/articles/224662768), [Intervals.icu](https://www.intervals.icu/features/plan/)
2. **Atleta → N Temporadas, no solapadas** (histórico plurianual; comparación interanual = oro para élite). TrainingPeaks lo codifica: "no dos ATP en el mismo periodo, pero sí encadenados". Distintos deportes/objetivos = distintas temporadas.
3. **Temporada → N Planificaciones VERSIONADAS, 1 activa** (maestra + re-plans + planes A/B de contingencia). **Esto supera al mercado**: ninguna plataforma líder versiona el plan (todas sobrescriben el futuro); los coaches de élite sí manejan planes de contingencia. Es diferenciador y **oro para el flywheel de SIKU** (aprende de por qué se re-planificó). [Coach & AD: contingency plans](https://coachad.com/articles/contingency-plans/)
4. **Objetivos A/B/C cuelgan de la Temporada**; las fases de la planificación se **derivan** de ellos (construidas hacia atrás desde la carrera A). Taper: Bosquet — 8-14 días, −41-60% volumen, misma intensidad/frecuencia. Carreras A separadas ≥~4.5 meses. [Bosquet PMC10171681](https://pmc.ncbi.nlm.nih.gov/articles/PMC10171681/)
5. **Re-planificación preserva la fecha de la carrera A** (inmóvil); se reescribe solo el tiempo restante. Mover el objetivo es la excepción.
6. **Multi-pico dentro de una temporada = varios Macrociclos**, no varias temporadas (doble/triple periodización). Un macrociclo por carrera A.
7. **Multideporte: la disciplina es atributo de la Sesión + carga combinada**, no un nivel jerárquico. Una temporada triatlón = una planificación con sesiones swim/bike/run/fuerza y TSS agregado.
8. **Método de periodización agnóstico**: el árbol macro/meso/micro es común a todas las escuelas; el "tipo" es un atributo de la Planificación → soporta lineal/bloques/ondulante sin rehacer el esquema.

## 4. Rutas (decisión Carles — sin query params)
- `seasonSlug` = slug de la **Temporada** (mismo mecanismo actual `slugify(nombre)-<sufijo6>`, resuelto por sufijo de id; renombrar no rompe). Reutiliza `season-slug.ts`.
- **El board dentro de una temporada es su PLANIFICACIÓN** → el segmento pasa de `seasons` a **`plan`** (decisión Carles 2026-07-09; implementado, con puentes legacy desde `…/seasons`). La pestaña del sub-nav "Temporada" pasa a llamarse **"Planificación"**.
  ```
  Activa (99% de casos):   /es/season/<seasonSlug>/plan
  Plan concreto:           /es/season/<seasonSlug>/plan/<hash4>
  ```
  - `hash4` = sufijo de id de la planificación, **4 chars** (solo desambigua entre las pocas planificaciones de ESA temporada). Segmento en inglés `plan` (regla de URLs del repo).
  - Sin `/<hash>` → **planificación activa** por defecto. El hash solo aparece al abrir una versión concreta o compartir el enlace exacto.
  - Las demás pestañas (Calendario, Sesión, Performance…) muestran la planificación **activa**; no arrastran el segmento (URLs cortas).
  - El layout `[seasonSlug]` ya canonicaliza el slug stale; se extiende para resolver `plan/<hash>` → si no existe, cae a la activa.

## 5. Plan de implementación incremental (frontend-first; backend vacío = se define aquí)
Cada fase verificable (typecheck/tests/audits verdes) y entregable por separado.

- **F1 — Contratos Zod:** ✅ HECHO (2026-07-09) — separados `Season` y `Planning` (con `season_id`, `version_kind`, `is_active`). Mocks MSW + fixtures. Contratos apuntando a `/season/*` y `/season/*/plan/*` (Pedro los implementará después). Ver Revision Log v1.2.
- **F2 — Store:** ✅ HECHO (2026-07-09) — `useSeasonStore` (identidad: `seasons[]` del SERVIDOR + `activeSeasonId`), `usePlanningCreatorStore` se queda solo con el árbol; migración de persist v1→v2. Ver Revision Log v1.3.
- **F3 — Rutas + slug:** slug de temporada; segmento opcional `seasons/plan/[planHash]`; extender el layout para resolver el hash de plan; actualizar `lib/routes/config.ts`.
- **F4 — UI:** el **selector de la izquierda = Temporada** (lista temporadas + histórico); dentro del board de `seasons`, **selector de Planificación activa** + acciones (crear/duplicar/versionar/activar plan, "Plan B"); "Nueva temporada" vs "Nueva planificación" bien diferenciadas. Copy + i18n (7 locales) + eventIds analytics (`app.planning.*` → `app.season.*`).
- **F5 — SIKU (S3 Plan Mutator):** el `plan_mutator` apunta a la **planificación activa** dentro de la temporada; `SikuContext` distingue `seasonId` de `planningId`; la ingesta `athlete_load` se asocia a la temporada; el re-plan conversacional (cerrar el bucle) crea una nueva versión de planificación.
- **F6 — Backend (Pedro):** construir `TrainingPlanning` con la jerarquía real Season → Planning(versión) → macro/meso/micro; endpoints `/season/*` + `/season/*/plan/*`. El contrato frontend-first (F1) es la especificación.
- **F7 — Docs + limpieza:** actualizar `docs/functional/temporadas.md`, el KB `platform-guide.md` (topic temporadas) de SIKU, y migrar los datos seed.

Tamaño global **L**; el grueso autónomo es F1-F5 (frontend). F6 es de Pedro pero queda especificado por los contratos.

## 6. Impacto en SIKU (a vigilar)
El store del **S3 Plan Mutator** ES hoy este objeto de 1 nivel; sus tools `planning.*` mutan su árbol. Con el modelo nuevo apuntan a la **planificación activa** de la temporada (nuevo id-chain temporada→planificación→macro→…). El `buildSeasonSlug` pasa a construirse de la Temporada. La re-planificación conversacional de SIKU encaja de forma natural creando **una nueva versión de planificación** — cerrando el bucle del roadmap competitivo (`TV-863`) y alimentando el flywheel.

## 7. Glosario de dominio — lenguaje ubicuo (v1.6, 2026-07-15)

**Este glosario es el modelo canónico (SSOT semántico).** Una definición, tres consumidores: las entidades del backend (Pedro), los contratos Zod del frontend y el KB de SIKU (`packages/siku/src/prompt/kb/platform-guide.md`, topic `temporadas`) se derivan de aquí — ninguno redefine términos. **Regla de sincronía:** todo PR que cambie la semántica de un término actualiza este glosario y el KB de SIKU en el mismo PR (gate: `npm run eval:siku`). Las definiciones siguen la metodología de planificación de élite (Friel/ATP, Bompa, Issurin, Bosquet/Mujika, Coggan, Seiler) — SIKU razona con estas reglas y no puede contradecirlas.

- **Temporada (Season)** — Contenedor estable: el "qué y cuándo". Marco temporal de longitud variable (9–18 meses, definido por el ciclo hacia los objetivos, nunca el año natural por convención). N por atleta sin solapar; el histórico plurianual permite comparación interanual. *NO es* el plan: no contiene estructura de entrenamiento.
- **Objetivo de temporada (A/B/C)** — Evento competitivo con fecha y prioridad, colgado de la Temporada. Es la **única** entidad del dominio con evento+fecha. La carrera **A es el ancla inmóvil**: el plan se construye hacia atrás desde ella (doctrina ATP/Friel) y dispara pico+taper; B = ensayo con mini-descarga; C = entrenamiento con dorsal. *Regla:* re-planificar reescribe el tiempo restante, nunca mueve la A por defecto.
- **Deporte de temporada** — Dato **declarativo e informativo** (acuerdo TV-706, 2026-07-15): el enfoque de la temporada ("temporada de ciclismo"), al **nivel superior del catálogo** de deportes (ciclismo, no MTB). Alimenta defaults de UI, contexto de SIKU y comparativas. *NO es* una cota de validación: **nunca restringe** las modalidades de sesiones ni actividades — el cross-training y el re-plan post-lesión (ciclista que nada 6 semanas por descarga articular) son norma del entrenamiento de élite, no inconsistencias. La UI lo etiqueta como informativo, muestra la composición real calculada al lado y avisa (sin bloquear) al añadir una modalidad ajena.
- **Modalidad** — Hecho de la **Sesión** (nivel fino del catálogo: carretera/MTB, trail/asfalto, aguas abiertas/piscina). La composición de modalidades de una planificación o temporada es **siempre derivada** de sus sesiones (`sport_distribution` calculado), jamás configurada.
- **Planificación (Plan)** — El "cómo": árbol de periodización. N versiones por temporada, **una activa**. La activa **sí es dato de dominio persistido** (`is_active`, `Season.active_planning_id`): fuente de verdad multi-dispositivo — coach y atleta ven el mismo plan. El *tipo* de versión (maestra/re-plan/contingencia) NO se persiste: es semántica FE/SIKU. Hereda el marco de la temporada; una re-plan puede acotarse al tiempo restante.
- **Macrociclo** — Bloque mayor del plan, orientado a **un pico / una carrera A** (`objective_id` → referencia al objetivo de temporada; nunca duplica evento+fecha). Multi-pico en una temporada = varios macrociclos (doble/triple periodización). Sus `objectives[]` son objetivos de *entrenamiento* (texto), no eventos. Sin campo "tipo" (retirado: sin semántica real).
- **Mesociclo** — Bloque de 2–6 semanas con **una orientación dominante** (principio de concentración de cargas compatibles, Issurin). `type` = fase canónica, enum estático (preparation_general, preparation_specific, pre_competition, competition, transition, recovery — Bompa/Issurin; doctrina de ciencias del deporte, no catálogo configurable). `focus_label` = rótulo ATR de presentación (Acumulación/Intensificación/Realización/Descarga) — *NO es* un objetivo ni un tipo.
- **Microciclo** — Unidad operativa (típicamente 7 días) con `focus` (volume/intensity/recovery/capacity/base/taper) y `target_tss`. *Regla de ondulación:* la carga progresa con descargas periódicas (3:1 / 4:1). *Taper* (Bosquet/Mujika): 8–14 días, −41–60 % de volumen, **manteniendo intensidad y frecuencia**.
- **Carga / target_tss** — TSS = Training Stress Score: carga estandarizada **adimensional** (ni volumen ni distancia). Modelo impulso-respuesta (Banister/Coggan): TSS por sesión → CTL (forma, crónica ~42 d), ATL (fatiga, aguda ~7 d), TSB (frescura = CTL−ATL). El `target_tss` del micro se evalúa contra la carga **derivada** de sus sesiones, nunca contra distancia. *Fórmula de estimación (cerrada TV-706, 2026-07-16):* cada **definición de zona del catálogo global lleva un coeficiente de carga TSS/hora configurable** (atributo de la zona en catálogo — el esquema de zonas es abierto, no hay tabla fija). El default se **deriva por regla**, no por lista: TSS/h ≈ IF²×100 sobre el punto medio relativo de la banda (curva Friel/Coggan, ~cuadrática con la intensidad) — que para el esquema estándar de 5 zonas da Z1=30, Z2=55, Z3=70, Z4=95, Z5=120. `carga_estimada = Σ (minutos_zona / 60 × coef_zona)`. *NO es* el índice de la zona (la relación no es lineal) ni un valor por sesión ni por atleta. Las subzonas heredan el coeficiente de su zona madre (granularidad de prescripción, no nivel fisiológico distinto). La carga *realizada* con datos reales (potencia/HR) usará la fórmula real, no la estimación (TrainingResult, fase posterior). SIKU usa los coeficientes vigentes del catálogo — nunca los inventa.
- **Zonas Z1–Z5** — Referencia transversal de intensidad, personalizada por deporte en el perfil del atleta. Referencia de distribución en resistencia: polarizada/piramidal, ~80 % del volumen en baja intensidad (Seiler). Es el marco contra el que SIKU valida sus propuestas.
- **Sesión planificada vs Actividad** — La sesión planificada es la *intención* dentro del plan (micro→día); la actividad es la *ejecución calendarizable* y puede originarse de una sesión planificada, de la biblioteca o crearse dedicada (TV-776). El calendario consulta actividades, no el plan.
- **Modelo de periodización** — Atributo conceptual de la **Planificación** (no de la Temporada — TV-706). Catálogo estático: `3:1, 4:1, atr, lineal, ondulante`. Guía de diseño, sin efectos automáticos sobre el contenido.

## Fuentes
Jerarquía/periodización: [Matveyev](https://en.wikipedia.org/wiki/Sports_periodization) · [Friel ATP](https://www.trainingpeaks.com/learn/articles/the-comprehensive-guide-to-creating-an-annual-training-plan/) · [Issurin block/ATR](https://pubmed.ncbi.nlm.nih.gov/30411234/) · [TrainingPeaks macro/meso/micro](https://www.trainingpeaks.com/blog/macrocycles-mesocycles-and-microcycles-understanding-the-3-cycles-of-periodization/). Modelado plataformas: [TrainingPeaks ATP](https://help.trainingpeaks.com/hc/en-us/articles/224662768) · [Intervals.icu Plan](https://www.intervals.icu/features/plan/) · [Athletica](https://athletica.ai/). Taper: [Bosquet](https://pubmed.ncbi.nlm.nih.gov/17762369/). Multideporte: [220 Triathlon](https://www.220triathlon.com/training/training-plans/how-to-build-your-own-triathlon-training-plan). Contingencia: [Coach & AD](https://coachad.com/articles/contingency-plans/).

## Revision Log
**v1.6 (2026-07-15)** — **Glosario de dominio (lenguaje ubicuo)** añadido como §7 — modelo canónico del que derivan entidades backend, contratos FE y KB de SIKU, con regla de sincronía (glosario+KB en el mismo PR, gate eval:siku). Consolida los acuerdos TV-706 del día: deporte de temporada informativo de nivel superior (modalidad = hecho de sesión, distribución siempre derivada, aviso suave sin bloqueo), activa persistida sin version_kind, target_tss como carga adimensional contra carga derivada de zonas, tipos de meso como enum estático. KB de SIKU (topic temporadas) actualizado en el mismo commit.

**v1.5 (2026-07-15)** — Alineación con TV-706 (resolución de dudas de Pedro + decisiones Carles):
- **`version_kind` RETIRADO del contrato** (era `master|replan|contingency`): el "tipo" de versión no es dato de dominio — es semántica FE/SIKU; si el flywheel la necesita, SIKU la registra en su BD. **Lo que SÍ se persiste es la activa**: `is_active`/`active_planning_id` y los endpoints `plan/active`+`activate` se mantienen (fuente de verdad multi-dispositivo — decisión Carles frente a la propuesta de Pedro de no persistir nada).
- **`Planning.mode` RETIRADO** (`competitions|training_only`) — eliminación confirmada Carles↔Pedro 14/07/2026.
- **`Macrocycle.type` RETIRADO** (string libre `'annual'`, sin consumidores) — misma decisión que `Planning.mode`.
- `periodization_model`: se moverá de Season a **Planificación** (resolución TV-706: "no aplica sobre Temporada") con catálogo = enum actual (`3:1, 4:1, atr, lineal, ondulante`), estático. El move de código queda para F4 (las cards de temporada lo muestran hoy); el campo es opcional en ambos schemas, no bloquea F6.
- `sport` en Season: se REABRE con Pedro — defender sport PRIMARIO declarativo en Temporada (una temporada recién creada no tiene sesiones de las que calcular; TrainingPeaks hace lo mismo en el ATP), desglose real calculado de sesiones (`sport_distribution`).

**v1.4 (2026-07-15)** — Contratos: PATCH parcial + objetivos del macro como referencia (decisión Carles):
- `PATCH plan/:planId` pasa a ser **PARCIAL** (`PlanUpdateRequestSchema.partial()`): solo viajan los campos que cambian; omitir `macrocycles` conserva el árbol. Motivo: el rename mandaba el árbol entero (o `[]` en planes no activos, destruyéndolo). El rename ahora envía `{name}` e invalida detalle + lista de versiones.
- **Macrocycle.objectives: string → string[]** (alineado con Mesocycle; era resto R013 sin razón para diferir).
- **Macrocycle pierde `target_event`/`target_date` y gana `objective_id`** — REFERENCIA a `SeasonObjective.id` (doctrina #6: un macro por carrera A). Nunca se duplica evento+fecha en el macro: divergían al editar el objetivo en la Temporada. El modal de edición ofrece un selector con los objetivos A/B/C de la temporada activa.
- Los `target_event`/`target_date` a nivel **Planning** siguen siendo eco DEPRECATED y se retiran en F4 (sin cambios).
- Nota F5 (SIKU): `SikuContext.activePlanningId` sigue sin consumidor alguno (auditado 2026-07-15: ni prompt builder, ni tools, ni persistencia) — candidato a retirarse o renombrarse cuando F5 distinga seasonId/planningId.

**v1.3 (2026-07-09)** — **F2 IMPLEMENTADO** (store de identidad separado del árbol; el selector de temporadas pasa a leer del backend):
- Nuevo `features/planning/seasons/season-store.ts` — `useSeasonStore` (`seasons[]`, `activeSeasonId`, `hydrated`, `setSeasons`/`setActiveSeason`/`upsertSeason`/`renameSeason`) + `useActiveSeason()` + `useHydrateSeasons()`. La lista la sirve **`GET season/list`** (MSW hoy, BD cuando Pedro lo implemente): hidratación única desde el top-nav (presente en toda el área autenticada; TanStack deduplica). Persiste `seasons` como CACHÉ + `activeSeasonId`; `hydrated` NO se persiste.
- `usePlanningCreatorStore` pierde `availablePlannings` (identidad) y se queda con el ÁRBOL. `setActivePlanning(seasonRef)` recibe la referencia completa: siembra si la temporada no tiene árbol local (caso normal para temporadas que solo existen en el servidor) y **re-ancla nombre/deporte a los de la temporada** (un árbol local puede tener el nombre stale). Persist **v1→v2** con `migrate` que elimina `availablePlannings` conservando `active`/`planningsById`. El árbol inicial se indexa con `sample-1` (antes id aleatorio → slug irresoluble en el primer render).
- Recableados a la identidad del servidor: layout `[seasonSlug]` (+ **gate `hydrated`**: ya no rebota un slug válido mientras la lista no ha llegado), `SeasonSelector` del top-nav, `SeasonPathRedirect`, `seasons-container` (alta: `upsertSeason` + activar + navegar al slug de la creada), `season-detail-container`, `seasons-creator` (selector muestra la identidad de la temporada, no la del árbol), `activities-catalog-container`, `new-session-modal`.
- Tests: `season-store.test.ts` (10 casos: hidratación, reanclaje de activa, upsert, rename, arrastre del árbol) + `store.test.ts` actualizado (nueva firma, siembra, re-anclaje de identidad).
- Verificado en navegador (MSW, arranque en frío): deep-link a `sample-3` (solo-servidor) YA NO rebota; el selector lista las 5 temporadas de la BD; cambiar de temporada navega a su slug y preserva el árbol saliente; storage v1 legado migra a v2 conservando su árbol (visible en UI). Sin errores de hidratación.
- Nota: `GET season/list` sigue sirviéndose por MSW. Para ir a BD real basta implementarlo en AppApi y añadir el módulo a `NEXT_PUBLIC_REAL_APP_MODULES` — **cero cambios de UI**.
- Pendiente: F3 (ruta `plan/[hash4]`), F4 (UI de versiones + retirar campos identidad DEPRECATED de Planning), F5 (SIKU: `activePlanningId` sigue apuntando al id de TEMPORADA del creator).

**v1.2 (2026-07-09)** — **F1 IMPLEMENTADO** (capa de contratos, FE-first — spec ejecutable para Pedro):
- `_shared.ts`: nueva entidad `SeasonSchema` (identidad + `objectives[]` A/B/C + `active_planning_id`) + `SeasonObjectiveSchema` + `PlanningVersionKindSchema`; `PlanningSchema` gana `season_id` (opcional en F1-F4, requerido en backend), `version_kind` (default master), `is_active` (default true). Los campos de identidad en Planning quedan como eco DEPRECATED (los retira F4).
- Contratos renombrados/nuevos: `season-list` (GET season/list → `{seasons}`), `season-create` (POST season/create → Season con maestra auto-creada), `season-actions` (delete/duplicate/status sobre Season), `plan-detail` (GET/PATCH **plan/:planId** — antes season/:id), `plan-versions` (GET season/:id/plan/list · POST season/:id/plan/create con `copy_from_plan_id` · GET season/:id/plan/active · POST plan/:id/activate). Ciclos macro/meso/micro movidos a base `plan/:planId/*`.
- Mocks: store de dos niveles (seasons + plans por temporada; sample-1 arranca con maestra activa + "Plan B — contingencia"); fixtures `season-list.json` (objetivos A/B/C) y `plan-detail.json` (id `plan-sample-1`, season_id `sample-1`).
- Hooks: `useSeasonListQuery`/`useCreateSeasonMutation`/acciones + `useActivePlanQuery(seasonId)`/`usePlanDetailQuery`/`usePlanVersionsQuery`/`useCreatePlanMutation`/`useActivatePlanMutation`; ciclos con `{planId, seasonId}` (doble invalidación).
- Consumidores recableados: top-nav (lista de seasons), modal alta (body Season, sin `mode`), detalle `?id=` = id de TEMPORADA → muestra su plan activo.
- Verificado E2E en navegador (MSW): board carga vía season/:id/plan/active; crear macro pega a plan/:planId/macrocycle e invalida; alta → maestra auto-creada; activar Plan B alterna is_active. Pendiente F2 (useSeasonStore), F3 (ruta plan/[hash4]), F4 (UI selector versiones), F5 (SIKU).

**v1.1 (2026-07-09)** — Rutas: el segmento del board pasa de `…/seasons` a `…/plan` (`/es/season/<slug>/plan`), IMPLEMENTADO en el registro de rutas + carpeta `app/(app)/season/[seasonSlug]/plan/` + puentes legacy (`…/seasons` con y sin slug redirigen a `…/plan`). Sub-nav: pestaña "Temporada" → "Planificación". El plan concreto será `…/plan/<hash4>` (pendiente F3).

**v1.0 (2026-07-09)** — Modelo inicial. Cierra las decisiones tomadas con Carles: 3 niveles (Atleta→Temporada→Planificación), Temporada≠Planificación (dos entidades), N temporadas por atleta (histórico, deportes distintos), N planificaciones versionadas por temporada (desde el día 1, diferenciador), objetivos A/B/C en la Temporada, rutas `seasons/plan/[hash4]` sin query params, método de periodización agnóstico. Plan de implementación F1-F7 frontend-first. Pendiente de firma de detalles de UI por Carles.
