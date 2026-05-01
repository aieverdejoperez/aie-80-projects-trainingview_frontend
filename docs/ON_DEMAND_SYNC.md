# On-Demand Sync — Documentación · JIRA · GitHub

Operaciones que **NO se ejecutan automáticamente**. Solo se disparan cuando el user lo indica explícitamente. Referenciado desde `CLAUDE.md` §4.

**Principio general:** durante el desarrollo conversacional, Claude no genera documentación, no toca JIRA, no hace commits/push. Trabaja en código/HTML/diseño puro. Al final (o cuando el user lo pida), se ejecuta el bloque correspondiente extrayendo todo lo desarrollado en la conversación de una vez.

---

## 1. Identificación BLOQUE-ÉPICA (regla transversal)

Cualquier tarea trabajada — **tanto si el user indicó módulo/submódulo como si fue libre** — debe poder ubicarse en un bloque-épica del proyecto. Esto es solo etiquetado mental para que la documentación posterior salga correcta. **NO** modifica el orden ni la prioridad del trabajo del user.

**Fuentes (en este orden de autoridad):**
1. `TrainingView_PRD.docx` — autoritativo para identificar bloques.
2. `TrainingView_UIUX_Master_Spec.docx` — refuerza con detalle UI/UX.
3. `XXX_TrainingView_SubModulos_y_Secciones.md` — mapping R-block a sub-módulos.

**Regla operativa:** al finalizar una tarea (no al empezar), anotar internamente el R-block y sub-módulo. Esa nota se reutiliza cuando el user dispare un sync.

**Si el user trabaja libre** (no indicó módulo/submódulo): completar la tarea como pidió, identificar bloque solo al cierre. **NO** forzar seguir el orden de módulos del PRD.

**Si el user indicó módulo/submódulo concreto:** seguir ese alcance y leer secciones aplicables del PRD/UIUX antes (Master Guide §0).

---

## 2. Trigger: actualizar documentación

**El user dice algo como:** "actualiza documentación", "update docs", "documenta lo que hicimos", "regenera registry".

**Skills a invocar:**
- `/documentation-generation-doc-generate` — genera nueva documentación a partir de código/conversación.
- `/doc-updater` — actualiza docs existentes con cambios.
- `/docs-architect` — reorganiza estructura cuando lo trabajado afecta varios docs.
- `/documentation` — wrapper general.

**Procedimiento:**
1. Recoger TODO lo desarrollado en la conversación (archivos creados/editados, decisiones tomadas, frames trabajados).
2. Para cada elemento, identificar bloque-épica (regla §1).
3. Aplicar skills en este orden: `/docs-architect` (estructura) → `/documentation-generation-doc-generate` (nuevo) → `/doc-updater` (existente) → `/documentation` (validación final).
4. Tocar archivos:
   - `frontend/docs/registry.json` (si hay nuevas pages/components/APIs/mocks/flows).
   - Regenerar `TrainingView_Frontend_Registry.xlsx` con `python frontend/scripts/create_registry_xlsx.py`.
   - Dossiers `R0NN_DOSSIER*.md` si trabajamos un bloque R completo.
   - Sub-dossiers `R0NN_DOSSIER_DOCS.md` / `R0NN_DOSSIER_HANDOFF.md` / `R0NN_DOSSIER_FIGMA.md` si aplica.
5. Excel handoff Figma → `openpyxl` append-only · IDs `BTN-RNN-CNN-NNN` / `CMP-NAV-NNN` / `FLW-RNN-NNN` · estados `TBD`/`INFERRED`/`DEFERRED` · SIEMPRE `13_CHANGELOG` · borrar = `status="discarded"` (esquemas en `EXCEL_SCHEMAS.md`).

**Reglas:**
- NO crear `.docx`/`.xlsx` nuevos (regla CLAUDE.md §3). Solo editar existentes.
- Append-only en Excel; nunca sobrescribir/renumerar filas.
- Cada sync genera entry en changelog (`13_CHANGELOG` para handoff, `08_CHANGELOG` auto-generado para frontend registry).

---

## 3. Trigger: actualizar JIRA

**El user dice algo como:** "actualiza JIRA", "sync Jira", "documenta las tareas en Jira", "crea las issues". **Trigger especial:** "borra todo Jira y rehazlo" / "reconstruye Jira desde cero" → ejecutar `JIRA_TASK_SPEC.md` §17 (esqueleto incremental Story-a-Story), NO regenerar las 72 issues actuales en bulk.

**Propósito único:** que los devs backend, al leer JIRA, sepan **exactamente** qué se ha hecho/se está haciendo en el frontend de la app, para que puedan alinear sus endpoints/servicios. JIRA NO es archivo de proyecto, NO es bitácora, NO es lista de pendientes personales — es **canal de coordinación frontend↔backend**. Canal complementario para feedback técnico fino (correcciones, matices, gaps) = **Discord** (audio o texto · Pedro → Martí → incorporación vía Claude → push).

**Skill principal:** `/jira-automation`. **Antes de redactar nada, consultar `SKILLS_CATALOG.md`** para identificar 3-6 skills adicionales que mejoren estructura/síntesis del contenido (candidatos predecibles: `/concise-planning`, `/architecture-decision-records`, `/api-documentation`, `/team-collaboration-issue`, `/closed-loop-delivery`, `/architecture`, `/microservices-patterns`, `/dependency-management-deps-audit`). Elegir las que matcheen el dominio real de la sesión, no aplicar set genérico. **Fallback si el ctrl+F del catálogo no resuelve:** `/find-skills <descripción de la sesión>` o `/skill-router` para que devuelva candidatas instaladas reales (CLAUDE.md §4 step 2).

### Alcance estricto: SOLO desarrollo frontend de la app

✅ **SÍ documentar (genera issue solo si es necesario para coordinar con backend):**
- Páginas / rutas Next.js creadas o modificadas (`PAGE-*`).
- Componentes React nuevos o refactorizados (`CMP-*`) que el backend deba conocer (los que consumen API, los que reciben datos del modelo).
- Contratos API consumidos (request/response Zod) — esto SÍ es vital para backend.
- Mocks (`MOCK-*`) creados como contrato preliminar — backend usa estos para alinear.
- Flujos cross-frame con dependencia de datos (`FLW-*`) que requieran endpoints específicos.
- Estados de UI que esperan ciertos shapes/errores del backend.
- Hooks / contratos cliente (TanStack Query keys, Zustand stores) que reflejen estado backend.

🚫 **NO documentar nunca en JIRA (omitir aunque se haya trabajado):**
- Trabajo en Figma (frames, overlays, design tokens, ajustes visuales). Eso vive en archivos de diseño.
- Edición de docs Word locales (PRD, UIUX Master Spec, Q&A old).
- Edición de Excel (handoff 19 hojas, registry frontend 9 hojas).
- Refactor interno frontend que NO cambia la superficie API ni el contrato con backend (renombrar variable, mover archivo, simplificar componente).
- Configuración build/lint/tooling sin impacto en backend.
- Cambios en mocks fixtures que NO modifican el contrato (solo datos de ejemplo).
- Tasks de "review", "QA", "verificación" — esas son procedimientos internos, no entregables.
- Tasks de backend / connector / DB schema — esas las crea el backend dev a partir de lo que ve en JIRA del frontend.
- Tasks aspiracionales o "pendientes futuros" que no se han trabajado en la sesión.

### Estructura JIRA (jerarquía estricta · post-2026-04-29 épicas por ruta)

```
Epic (ruta URL canónica · ej. "EPIC /login")
└── User Story funcional (ej. "Iniciar sesión con email + password")
    ├── Subtarea (frontend) · 1 entregable concreto · Pedro asigna a Carles/Martí
    ├── Subtarea (backend) · contrato Zod implementado por Pedro
    └── Subtarea (connector/infra) · opcional si aplica
```

**Reglas:**
- **Épicas SIEMPRE por ruta URL canónica de la app** (decisión Daily 2026-04-29 vinculante, supersede reorg 2026-04-26 por R-blocks). Naming: `EPIC <ruta>` (ej. `EPIC /login`, `EPIC /admin/users`, `EPIC /planning/calendar`). Excepción: épicas de infraestructura sin ruta URL → `EPIC <Nombre Funcional>` (ej. `EPIC Setup Frontend & Infra`, `EPIC Theme System`). Detalle inventario en `JIRA_TASK_SPEC.md` §15 + `JIRA_ROUTE_EPICS.md`.
- **Subdivisiones de la ruta = Stories hermanas planas dentro del Epic raíz**, NO épicas anidadas. Ejemplo: dentro de `EPIC /login` viven Stories `/login` (sign-in básico), `/login/sso`, `/login/2fa`, `/login/2fa/recovery`, `/login/magic-link` — todas hermanas planas.
- **1 entregable frontend = 1 Subtarea.** Si una sesión generó 5 archivos pero componen 1 feature → 1 Story + 2 Subtareas (front + back), archivos listados en descripción, NO 5 Subtareas.
- **User Story funcional agrupa el caso de uso completo** (ej. "Reset password flow"), no una pantalla suelta. **Mínimo 2 subtareas técnicas** (`frontend` + `backend`) siempre que el caso cruce capas; opcional `connector`/`infra`. Story `assignee` = Pedro (responsable cierre coordinado). Cierre subtarea front desbloquea back vía link `Blocks`.
- **Subtarea con label `frontend` o `backend`** y scope ID canónico en título (`PAGE-R002.C001-login`, `CMP-R002.C001-LoginForm`, `API-POST-auth-login`).
- **Dependencias frontend↔backend** = link `Is blocked by` apuntando a la issue backend correspondiente (si existe; si no, dejar nota en descripción "Espera endpoint X").
- **Mobile responsive** sin Stories separadas — especificaciones responsive viven en la descripción de la Subtarea frontend.
- **Marketing futuro** = proyecto/tablero aparte con flujo propio. Participa en Refinement como input puntual; no genera issues en el board dev TV.
- **Diseño UX** = tickets que nacen y mueren en Refinement (dotan a Stories de contenido para desarrollo, no entregables independientes — los outputs Figma se linkan en la card de la Story que los consumirá).

### Procedimiento

1. **Pre-paso:** consultar catálogo skills (ver bloque encabezado) y elegir 3-6 además de `/jira-automation`.
2. **Recoger desarrollo:** archivos código frontend creados/editados, contratos Zod definidos, mocks creados, hooks/stores nuevos. **Filtrar out** trabajo Figma/Word/Excel/refactor sin impacto.
3. **Identificar bloque-épica** para cada elemento via PRD + UIUX (regla §1).
4. **Filtro síntesis:** ¿este cambio aporta info que backend NECESITA? Si no → no crea issue.
5. **Detectar correcciones:** ¿algún cambio refina/contradice una issue JIRA existente? Marcarla para edit (ajustar descripción, no duplicar).
6. **Construir set:**
   - Por bloque-épica → 1 Epic (crear si no existe).
   - Por caso de uso → 1 User Story funcional.
   - Por entregable frontend → 1 Technical Task con label `frontend` + scope ID.
   - Subtarea solo si granularidad lo justifica.
7. **Descripciones precisas y sintéticas** (plantillas en `JIRA_TASK_SPEC.md`):
   - **Epic:** 2-3 líneas alcance funcional + lista de stories.
   - **Story:** Gherkin con criterios aceptación frontend (entradas user, salidas UI esperadas).
   - **TechTask:** archivos tocados (paths) + contratos Zod (snippet) + mocks asociados + dependencias backend (`Is blocked by` si aplica).
   - **Subtarea:** 1 línea + scope ID interno.
8. **Crear/actualizar via `/jira-automation`** siguiendo `JIRA_TASK_SPEC.md`. >5 issues nuevas → CSV bulk import (250/tanda).
9. **Labels obligatorios** (3-6/issue): `frontend|backend|both|infra` (capa) + fase (`fase-0..5`) + dominio (`auth/nav/dashboard/calendar/onboarding/checkout/settings/admin/planning/activity/siku/legal/...`) + ruta (`route-<slug>`, identificador primario post-2026-04-29) + opcional R-row Figma legacy (`R001..R071`) + opcional transversal (`a11y/i18n/security/performance`) + tooling si aplica.
10. **Workflow inicial:** `Borrador` (entregable parcial) · `REFINEMENT BACKLOG` (con criterios pero sin estimar) · `DEV READY` (estimado, contrato cerrado, listo para que backend trabaje en paralelo) · `En curso`/`CODE REVIEW` (si ya cerrado en sesión).

### Cuándo el user añade "tarea de coordinación"

Si en la conversación el user menciona algo del estilo "esto está listo para enlazar con el back", "esperando endpoint X", "el shape Y debe ajustarse cuando backend confirme":
- Crear `Technical Task (frontend)` con label `coordination` + `Is blocked by` issue backend si existe (o nota en descripción "Pending: endpoint POST /xxx con shape Z").
- NO se considera dependencia transversal automática — es una tarea explícita del user.

### Síntesis (regla de oro)

Si tras filtrar por "¿esto aporta info que backend NECESITA?" el set de issues queda vacío → **no crear nada**. Reportar al user "sesión sin entregables que requieran JIRA". JIRA limpio > JIRA con ruido.

---

## 4. Trigger: actualizar GitHub

**El user dice algo como:** "haz commit", "push", "actualiza GitHub", "sube cambios", "crea PR".

**Reglas:**
- **Commit message** sigue convención `feat(R001.C001): …` / `fix(API-POST-auth-login): …` / `feat(TV-XX): …`. Detalle en CLAUDE.md §7.
- **Branches:** `feature/TV-XX-<slug>` · `fix/TV-XX-<slug>` · `spike/TV-XX-<slug>`.
- **Antes de commit:** ejecutar `npm run security:scan` (Semgrep + npm audit). Bloquea en `ERROR`.
- **Pre-commit hook + CI gate** ya configurados; respetar (no usar `--no-verify`).
- **Co-authored-by Claude** al final del mensaje.
- Si la tarea fue libre (sin módulo concreto) → scope = ID más cercano identificado al cierre + label genérica `chore` si no aplica feat/fix.

**Push:** solo cuando el user lo confirme. NO push automático tras commit. Push a `destrozos_marti` dispara auto-deploy a `trainingview./staging` (Carles); usar como referencia visual viva para Pedro mientras integra backend local.

**PR:** solo cuando el user lo pida. Plantilla via `gh pr create` con summary + test plan, link a issues Jira si existen.

---

## 5. Combinaciones frecuentes

| User dice | Disparar |
|---|---|
| "Cierra esto" / "termina la sesión" | NADA automático — pedir confirmación de qué bloque sincronizar (docs/jira/github) |
| "Actualiza todo" | docs → jira → commit (en ese orden, parar entre cada uno para confirmación) |
| "Actualiza JIRA y GitHub" | jira → commit (parar entre cada uno) |
| "Sube cambios" / "haz push" | commit + push (sin docs, sin jira) |

**Default:** ante ambigüedad, NO presumir. Usar `AskUserQuestion` con opciones acotadas.
