# Excel Schemas — TrainingView

Esquemas operativos vinculantes de los dos workbooks Excel del proyecto. Referenciado desde `CLAUDE.md` §5. Cualquier actualización a estos archivos DEBE seguir las reglas de cada hoja al pie de la letra.

---

## 1. Excel Frontend Registry → `TrainingView_Frontend_Registry.xlsx` (11 hojas)

Workbook operativo de la fase frontend. **Auto-regenerado** desde `frontend/docs/registry.json` con `python frontend/scripts/create_registry_xlsx.py`. **NUNCA editar a mano** — el script sobrescribe.

**Flujo de actualización canónico (vinculante):**
1. Editar `frontend/docs/registry.json` (SSoT). Sección dependerá de qué se actualiza (ver columna "Origen JSON" abajo).
2. Editar `frontend/scripts/create_registry_xlsx.py` si se añaden filas hardcoded en hojas que no se autoderivan aún de `registry.json` (06_JIRA_MAP, 07_DEPENDENCIES_BACK, 08_CHANGELOG, 09_OPEN_QUESTIONS, 10_EPIC_STRUCTURE — todas hardcoded actualmente; el resto se podrán autoderivar al consolidar el script).
3. Ejecutar `python frontend/scripts/create_registry_xlsx.py`. Verificar output `OK -> ... Sheets: 11`.
4. Commit el `.py` modificado + `registry.json` modificado. El `.xlsx` queda fuera del repo (regenerable).

### 1.0 Hoja `00_README`

**Propósito:** Índice + versión + cómo regenerar.
**Columnas:** 1 columna libre ancho 100.
**Cómo actualizar:** Editar la lista `readme = [...]` en `create_registry_xlsx.py`. Subir versión semver al añadir/quitar hojas.

### 1.1 Hoja `01_PAGES`

**Propósito:** Inventario páginas Next.js renderizables (`PAGE-*`).
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `PAGE_ID` | string | ID canónico `PAGE-RNNN.CNNN-{slug}-{state}` | `PAGE-R001.C001-home-default` |
| B | `FRAME_ID` | string | Frame Figma origen `RNNN.CNNN` o `-` si transversal | `R001.C001` |
| C | `NAME` | string | Nombre humano breve (≤40 chars) | `Landing / Home público` |
| D | `FILE` | path | Ruta relativa frontend/ (ej. `app/(landing)/page.tsx`) | `app/(landing)/page.tsx` |
| E | `ROUTE` | string | URL Next.js | `/`, `/inicio`, `/login/2fa` |
| F | `ROLE_ACCESS` | enum | `public` · `authenticated` · `admin` | `public` |
| G | `STATUS` | enum | `fase-N-implemented` · `fase-N-skeleton` · `fase-N-pending-design` · `discarded` | `fase-3-implemented` |
| H | `FIGMA_URL` | string | fileKey + node-id; `-` si N/A | `YYxnM1ZL3VM9VXW3c0NPYj (node 8454:6)` |
| I | `NOTES` | string | 1-2 frases. Decisiones, dependencias, deuda. | `Réplica fiel Figma 8454:6 + 8 secciones …` |

**Origen JSON:** `frames.RNNN.CNNN.{name,page,file,figma_node,status,notes}` + `routes.public/protected`.
**Cómo actualizar:** añadir tupla a `pages_rows` en `create_registry_xlsx.py` siguiendo el orden de columnas. NO renumerar existentes; append-only por timestamp lógico.

### 1.2 Hoja `02_COMPONENTS`

**Propósito:** Componentes UI (`CMP-*`).
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `CMP_ID` | string | `CMP-RNNN.CNNN-{DOMAIN}-{Name}` o `CMP-UI-{Name}` transversal | `CMP-R001.C001-LND-Hero` |
| B | `FRAME_ID` | string | Frame Figma o `-` si transversal | `R001.C001` |
| C | `DOMAIN` | enum | `LND` · `AUTH` · `NAV` · `DASH` · `FLOAT` · `UI` · `DSH` | `LND` |
| D | `NAME` | string PascalCase | Nombre componente sin prefijo | `Hero` |
| E | `FILE` | path | Ruta relativa | `components/landing/hero.tsx` |
| F | `USED_BY_PAGES` | string | `PAGE-*` o `transversal` o lista coma-separada | `PAGE-R001.C001-home-default` |
| G | `STATUS` | enum | igual que 01_PAGES | `fase-3-implemented` |
| H | `NOTES` | string | Descripción funcional breve + props críticas | `Headline display + 2 CTAs + preview dashboard` |

**Origen JSON:** `frames.{frame}.components[]` + lookup en frames cuyas pages mounten el componente.
**Cómo actualizar:** append en `cmps_rows`. Mantener orden frames primero, transversales `CMP-UI-*` al final.

### 1.3 Hoja `03_API_CONTRACTS`

**Propósito:** Contratos Zod activos (`API-*` + DTOs).
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `API_ID` | string | `API-{METHOD}-{slug-kebab-case}` | `API-POST-auth-login` |
| B | `METHOD` | enum | `GET` · `POST` · `PUT` · `PATCH` · `DELETE` | `POST` |
| C | `PATH` | string | Path REST sin host | `/auth/login` |
| D | `DTO_REQUEST` | string | `DTO-*Request` o `-` si void | `DTO-AuthLoginRequest` |
| E | `DTO_RESPONSE` | string | `DTO-*Response` | `DTO-AuthLoginResponse` |
| F | `MOCK_ID` | string | `MOCK-*` happy path principal | `MOCK-auth-login-success` |
| G | `FILE` | path | Ruta del schema Zod | `lib/api/contracts/auth.contract.ts` |
| H | `USED_BY_FRAMES` | string | Lista coma-separada `RNNN.CNNN` | `R002.C001` |
| I | `STATUS` | enum | `mocked` · `wired-real-backend` · `deprecated` | `mocked` |
| J | `NOTES` | string | Restricciones (anti-enum, rate limits) | `Returns requires_2fa cuando email matchea 2fa@*.` |

**Origen JSON:** `frames.{frame}.apis[]` + leer schemas reales de `lib/api/contracts/*.contract.ts`.
**Cómo actualizar:** append en `apis_rows`. Mantener agrupación por dominio (auth, onboarding, dashboard…).

### 1.4 Hoja `04_MOCK_FIXTURES`

**Propósito:** Fixtures JSON consumidos por MSW.
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `MOCK_ID` | string | `MOCK-{api-slug}-{scenario}` | `MOCK-auth-login-requires-2fa` |
| B | `FIXTURE_FILE` | path | Ruta JSON | `lib/api/mocks/fixtures/auth/login-requires-2fa.json` |
| C | `CONTRACT_DTO` | string | `DTO-*Response` que valida | `DTO-AuthLoginResponse` |
| D | `SCENARIO` | enum | `success` · `error-{code}` · `requires_2fa` · `edge-case` | `requires_2fa` |
| E | `USED_BY_API` | string | `API-*` que dispara este mock | `API-POST-auth-login` |
| F | `STATUS` | enum | `active` · `deprecated` | `active` |
| G | `NOTES` | string | Trigger convention (email pattern, code, etc.) | `Trigger: email 2fa@*.` |

**Origen JSON:** `frames.{frame}.mocks[]` + filesystem `lib/api/mocks/fixtures/`.
**Cómo actualizar:** append en `mocks_rows`. Una fila por escenario distinto, no consolidar.

### 1.5 Hoja `05_FLOWS`

**Propósito:** Transiciones entre frames/states (`FLW-*`).
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `FLOW_ID` | string | `FLW-{from-frame}-{slug}` o `FLW-{global-slug}` | `FLW-R01.C01-login-to-home` |
| B | `FROM_FRAME` | string | Frame origen `RNNN.CNNN` o `external` | `R01.C01` |
| C | `TO_FRAME` | string | Frame destino `RNNN.CNNN` o `external` | `R07` |
| D | `TRIGGER` | string | Acción usuario o evento que dispara (≤80 chars) | `submit LoginForm valid, requires_2fa=false` |
| E | `SIDE_EFFECTS` | string | Cookie, store, navegación, fetch | `setSessionFlag(true) + useAuthStore.login` |
| F | `STATUS` | enum | `active` · `deprecated` · `pending` | `active` |

**Origen JSON:** `frames.{frame}.flows[]` + interpretación de handlers en código.
**Cómo actualizar:** append en `flows_rows`. Cada flow una fila; no agrupar bidirecciones.

### 1.6 Hoja `06_JIRA_MAP`

**Propósito:** Issues Jira activos con jerarquía parent.
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `JIRA_KEY` | string | `TV-NN` | `TV-10` |
| B | `ISSUE_TYPE` | enum | `Epic` · `User Story` · `Technical Task` · `Enabler` · `Spike` · `Error` · `Subtarea` | `Epic` |
| C | `PARENT` | string | Key del padre (`TV-NN`) o `-` si Epic raíz | `TV-10` o `-` |
| D | `SUMMARY` | string | Resumen del issue (≤90 chars) | `EPIC R001 — Auth & Landing pública...` |
| E | `STATUS` | enum | Workflow Jira (`Borrador` · `REFINEMENT BACKLOG` · `In Progress` · `PENDING RELEASE` · etc.) | `REFINEMENT BACKLOG` |
| F | `URL` | URL | `https://trainingview.atlassian.net/browse/TV-NN` | (auto desde `JIRA_BASE`) |

**Origen:** Jira directo (no autoderivado de registry.json todavía).
**Cómo actualizar:** editar lista `jira_rows` en `create_registry_xlsx.py`. Mantener orden por epic (TV-1 R000 → TV-10 R001 → TV-20 R006 → TV-67 R004 → TV-68 R007 → TV-69 R-admin), con cada epic seguido de sus hijos directos y subtareas anidadas debajo de su task madre. Para issues nuevos: insertar bajo el epic correcto. Issues descartados (transition id 7): eliminar de la lista, no marcar como `DISCARDED`.

### 1.7 Hoja `07_DEPENDENCIES_BACK`

**Propósito:** Lo que el frontend necesita del backend para cada API contractada.
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `API_ID` | string | `API-*` | `API-POST-auth-login` |
| B | `BACKEND_REQUIREMENT` | string largo | Qué debe implementar BE: validaciones, queries DB, side-effects, anti-enum, rate limits. ≤2 frases. | `POST /auth/login devuelve user+token+requires_2fa. Validar email+password contra hash; tras 5 fallos -> account_blocked 15min.` |
| C | `CRITICAL` | enum | `Y` · `N` | `Y` |
| D | `JIRA_BACK` | string | Key Jira BE si existe, o `-` | `TV-BE-XX` o `-` |
| E | `STATUS` | enum | `pending-back` · `in-progress-back` · `delivered-back` · `wired` | `pending-back` |
| F | `NOTES` | string | Notas técnicas o RGPD / security relevantes | `Anti-enum obligatorio.` |

**Origen JSON:** `frames.{frame}.apis[]` filtrados por status `mocked` + análisis de cada contrato.
**Cómo actualizar:** una fila por API. Si una API tiene múltiples requisitos BE → consolidar en BACKEND_REQUIREMENT con bullet `;`.

### 1.8 Hoja `08_CHANGELOG`

**Propósito:** Trazabilidad cambios estructurales del registry.
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `CHG_ID` | string | `CHG-YYYYMMDD-NNN` | `CHG-20260426-001` |
| B | `DATE` | ISO date | `YYYY-MM-DD` | `2026-04-26` |
| C | `AUTHOR` | string | `Marti + Claude` o nombre | `Marti + Claude` |
| D | `SCOPE` | string | Bloque/épica/tag afectado | `JIRA-TV-reorg` |
| E | `DESCRIPTION` | string | 1-3 frases. Qué cambió y por qué. | `Reorg epics por bloque funcional...` |
| F | `RELATED_IDS` | string | Lista de IDs afectados (`PAGE-*`, `CMP-*`, `API-*`, `TV-NN`) coma-separados | `TV-1, TV-10, TV-67, TV-68, TV-69` |

**Origen JSON:** sección `changelog[]` de `registry.json` (espejo).
**Cómo actualizar:** append fila al final de `chg_rows`. Idealmente generar desde `git log` con scope canónico cuando se automatice el script.

### 1.9 Hoja `09_OPEN_QUESTIONS`

**Propósito:** Preguntas abiertas frontend (técnicas).
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `OQ_ID` | string | `OQ-NNN` (numeración global) | `OQ-005` |
| B | `DATE` | ISO date | Fecha apertura | `2026-04-26` |
| C | `TOPIC` | string | Tema corto (≤22 chars) | `i18n locales` |
| D | `QUESTION` | string | Pregunta concreta y accionable | `Que idiomas lanzamos con MVP además de castellano?` |
| E | `OWNER` | string | Quién la resuelve (`Marti` · `Marti+BE` · `Legal`…) | `Marti` |
| F | `STATUS` | enum | `open` · `in-progress` · `resolved` · `discarded` | `open` |
| G | `RESOLUTION` | string | Vacío si `open`; resumen de decisión + fecha si `resolved` | `EN+CA prep MVP, FR/IT/PT post (2026-05-15)` |

**Origen JSON:** sección `open_questions[]` agregada de cada changelog entry.
**Cómo actualizar:** append en `oq_rows`. Cuando se resuelva, **NO eliminar la fila**; mover STATUS a `resolved` + rellenar RESOLUTION.

### 1.10 Hoja `10_EPIC_STRUCTURE`

**Propósito:** Vista alto nivel de la estructura 6 epics post-reorg 2026-04-26.
**Columnas:**

| # | Columna | Tipo | Qué introducir | Ejemplo |
|---|---|---|---|---|
| A | `EPIC_KEY` | string | `TV-NN` del Epic | `TV-10` |
| B | `BLOCK` | string | `R000` · `R001` · `R004` · `R006` · `R007` · `R-admin` | `R001` |
| C | `EPIC_NAME` | string | Nombre humano sin prefijo "EPIC" | `Auth & Landing pública` |
| D | `SCOPE` | string | 1 línea con qué cubre (≤60 chars) | `auth + landing + RGPD + reCAPTCHA + Microsoft SSO` |
| E | `CHILDREN_TOTAL` | int | Total hijos directos + subtareas | `30` |
| F | `STORIES` | int | Conteo User Stories | `9` |
| G | `TECH_TASKS` | int | Conteo Technical Tasks | `11` |
| H | `SUBTASKS` | int | Conteo Subtareas | `0` |
| I | `SPIKES` | int | Conteo Spikes | `2` |
| J | `ENABLERS` | int | Conteo Enablers | `3` |
| K | `BUGS` | int | Conteo Errores (Bugs) | `1` |
| L | `STATUS` | enum | Status del Epic (`Borrador` · `REFINEMENT BACKLOG` · `In Progress`…) | `REFINEMENT BACKLOG` |
| M | `NOTES` | string | Decisiones clave + dependencias críticas | `Bloque más grande. Cubre 12 SKUs canónicos + 2FA TOTP + 14 RGPD.` |

**Origen:** Jira directo (recontar al editar `06_JIRA_MAP`).
**Cómo actualizar:** después de editar `06_JIRA_MAP`, recontar hijos por tipo y actualizar la fila correspondiente del Epic en `epic_rows`. Si se crea Epic nuevo: añadir fila con CHILDREN_TOTAL=0 y poblar conforme se crean issues.

---

## 2. Excel Handoff Figma → `TrainingView_Design_Handoff_Master.xlsx` (19 hojas)

Workbook entregable maestro Figma → Frontend. Se sincroniza con `registry.json` solo en campos solapados.

**Flujo de actualización canónico (vinculante):**
1. Apertura SIEMPRE con `openpyxl.load_workbook(...)` (preserva fórmulas/estilos).
2. **Nunca sobrescribir/renumerar filas existentes.** Insertar en primera fila vacía de la hoja afectada.
3. IDs desconocidos → `TBD` / `INFERRED` / `DEFERRED` (nunca dejar vacío).
4. Borrar = `status="discarded"` en la fila, **no eliminar la fila**.
5. Cada cambio → entrada en `13_CHANGELOG` (fecha, hoja, fila, IDs, motivo). Bloqueante.
6. Guardar al final con `wb.save(path)`. Verificar tras guardar.

### Inventario hojas

| # | Hoja | Contenido | IDs canónicos |
|---|---|---|---|
| 00 | `00_README` | Índice + leyenda IDs + estados (`TBD` · `INFERRED` · `DEFERRED` · `discarded`) | n/a |
| 01 | `01_FRAME_REGISTRY` | Inventario de frames Figma (R001-R071.Cnnn) · estado · página · tamaño · enlace | `RNNN.CNNN` |
| 02 | `02_UI_ELEMENTS` | Botones, inputs, badges, tags, chips por frame | `BTN-RNN-CNN-NNN` |
| 03 | `03_COMPONENT_LIBRARY` | Componentes reutilizables del Design System | `CMP-NAV-NNN`, `CMP-AUTH-NNN`… |
| 04 | `04_FLOW_MATRIX` | Flujos cross-frame (origen → destino, trigger, condiciones) | `FLW-RNN-NNN` |
| 05 | `05_ROLE_VISIBILITY` | Visibilidad por rol (11 roles canónicos) por frame/componente | n/a |
| 06 | `06_ROUTE_MAP` | Rutas Next.js ↔ frames (autoritative para implementación) | n/a |
| 07 | `07_API_CONTRACT` | Contratos API consumidos por frame (request/response Zod) | `API-{METHOD}-{slug}` |
| 08 | `08_DB_MAPPING` | Tablas PostgreSQL implicadas por frame (~63 tablas) | n/a |
| 09 | `09_EVENT_TRACKING` | Eventos analytics/telemetría por interacción | `EVT-RNN-CNN-NNN` |
| 10 | `10_COPY_ASSETS` | Copy literal por frame (i18n keys, fallbacks ES) | `COPY-RNN-CNN-NNN` |
| 11 | `11_QA` | Casos de prueba por frame (Gherkin) | `QA-RNN-CNN-NNN` |
| 12 | `12_REUSE` | Detección de duplicados/reusos entre frames | n/a |
| 13 | `13_CHANGELOG` | **SIEMPRE actualizar** en cada cambio. `spatial_shift` post-revisión espacial Figma | `CHG-YYYYMMDD-NNN` |
| 14 | `14_OPEN_QUESTIONS` | OQ pendientes con owner/fecha/severity | `OQ-NNN` |
| 15 | `15_MODULE_SPEC` | Spec de módulo (R-block) consolidado | n/a |
| 16 | `16_DEV_PLAN` | Roadmap de implementación por bloque/fase | `TV-NN` |
| 17 | `17_ICON_LIBRARY` | Inventario `CMP-ICON-*` con SVG inline + uso | `CMP-ICON-{name}` |
| 18 | `18_PROJECT_STATUS` | Dashboard estado: % frames cubiertos, OQ abiertas, dependencias | n/a |

**Spec columna por columna:** dado que `01_FRAME_REGISTRY` y `02_UI_ELEMENTS` son los más editados, su detalle vive en el `00_README` interno del propio workbook (apertura desde Excel) y no se duplica aquí. Cualquier hoja nueva → spec primero en este `EXCEL_SCHEMAS.md`, luego implementación.

---

## 3. Diferencias clave entre ambos

| Aspecto | Handoff Master (19 hojas) | Frontend Registry (11 hojas) |
|---|---|---|
| Audiencia | Diseño + Producto + Backend + QA | Solo Frontend dev |
| Edición | Manual con `openpyxl`, append-only | Auto-regenerado desde script + `registry.json` |
| Granularidad | Frame-level (incluye copy, QA, eventos) | Implementación (page/cmp/api/mock/flow + jira + epics) |
| Cambios | Trazables en `13_CHANGELOG` interno | Trazables en git + `08_CHANGELOG` + `_meta.changelog` de registry.json |
| Verdad | Espejo de Figma + decisiones producto | Espejo de `registry.json` + Jira directo (06+10) |
| Está en git | NO (workbook entregable, vive en project root) | NO (regenerable por script; `.py` + `registry.json` sí) |
