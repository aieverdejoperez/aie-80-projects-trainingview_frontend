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

## 7. Glosario de dominio — lenguaje ubicuo → MOVIDO al handbook (v1.7, 2026-07-16)

**El vocabulario canónico vive en UN solo sitio: `handbook/specs/03-constraints/domain-vocabulary.md`** (repo `TrainingView/handbook`, precedencia doctrinal máxima del workspace). Las definiciones de Temporada, objetivos A/B/C, deporte informativo, modalidad, Planificación versionada, macro/meso/micro, carga/target_tss con coeficientes por zona y sesión-vs-actividad están allí (§1.5, §1.7, §1.8 — v0.2). Este documento conserva las decisiones de diseño, las fases F1-F7 y el Revision Log; **no redefine términos**.

**Regla de sincronía (v1.7):** todo cambio semántico se hace PRIMERO en el vocabulario del handbook y se refleja en el KB de SIKU (`packages/siku/src/prompt/kb/platform-guide.md`, topic `temporadas`) en la misma sesión de trabajo — gate `npm run eval:siku`. Los contratos Zod y las entidades backend derivan del vocabulario; ninguno redefine términos. SIKU razona con esas reglas y no puede contradecirlas.


## Fuentes
Jerarquía/periodización: [Matveyev](https://en.wikipedia.org/wiki/Sports_periodization) · [Friel ATP](https://www.trainingpeaks.com/learn/articles/the-comprehensive-guide-to-creating-an-annual-training-plan/) · [Issurin block/ATR](https://pubmed.ncbi.nlm.nih.gov/30411234/) · [TrainingPeaks macro/meso/micro](https://www.trainingpeaks.com/blog/macrocycles-mesocycles-and-microcycles-understanding-the-3-cycles-of-periodization/). Modelado plataformas: [TrainingPeaks ATP](https://help.trainingpeaks.com/hc/en-us/articles/224662768) · [Intervals.icu Plan](https://www.intervals.icu/features/plan/) · [Athletica](https://athletica.ai/). Taper: [Bosquet](https://pubmed.ncbi.nlm.nih.gov/17762369/). Multideporte: [220 Triathlon](https://www.220triathlon.com/training/training-plans/how-to-build-your-own-triathlon-training-plan). Contingencia: [Coach & AD](https://coachad.com/articles/contingency-plans/).

## Revision Log
**v1.7 (2026-07-16)** — **Glosario §7 MOVIDO al handbook** (`handbook/specs/03-constraints/domain-vocabulary.md` v0.2): una sola casa para el vocabulario, compartida con backend (precedencia doctrinal del handbook). De paso se corrigió allí el "mono-deporte" del PRD (la temporada es multideporte con sport informativo — acuerdo TV-706) y se añadió el nivel Planificación a la jerarquía (§1.8) + la regla de derivación de carga (§1.7). §7 queda como puntero; la regla de sincronía pasa a: vocabulario handbook → KB SIKU en la misma sesión.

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
