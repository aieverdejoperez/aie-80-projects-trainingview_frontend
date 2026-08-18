# TrainingView — Jira Task Spec (proyecto TV)

**Status:** fijo a partir de 2026-04-24. Aplica a todas las issues creadas en `TrainingView-Dev` (project key `TV`). Cualquier cambio → PR sobre este archivo + commit `docs(jira-spec):`.

## 1. Principio rector

Cada issue debe permitir que **cualquier desarrollador nuevo (front o back) abra la tarea y sepa, sin preguntar a nadie, qué hacer, cómo, qué entregar y cuándo está terminada.** Si falta ese criterio, la tarea no está lista para pasar de `Borrador` a `Refinement Backlog`.

No incluimos campos/secciones prescindibles — solo lo que **aporta señal accionable**.

---

## 2. Configuración del proyecto TV — lo que existe y usamos

### Issue types disponibles (7)

| Nombre | ID | Nivel | Uso |
|---|---|---|---|
| **Epic** | 10014 | 1 (padre) | Bloque funcional grande (ej. "EPIC R001 — Auth & Landing", "EPIC R007 — Home Dashboard"). Nombrado por **bloque funcional** (`R000`-`R071` o `R-admin`), nunca por fase. **No se trabaja directamente**; agrupa Stories/Tasks/Subtareas. |
| **User Story** | 10013 | 0 | Valor entregado al usuario. Formato "Como … quiero … para …". |
| **Technical Task** | 10011 | 0 | Unidad técnica concreta (código, config, implementación). |
| **Enabler** | 10016 | 0 | CI/CD, infra, tooling, deploy, configuración. No es código de producto. |
| **Spike** | 10017 | 0 | Investigación timeboxed. Output = decisión documentada. |
| **Error** (Bug) | 10012 | 0 | Bug confirmado con pasos de reproducción. |
| **Subtarea** | 10015 | -1 (hijo) | Partición atómica de una Task/Story/Enabler. |

### Workflow

```
Borrador
  ├─ Need refinement ─→ REFINEMENT BACKLOG
  └─ Discarded before dev team ─→ DISCARDED

REFINEMENT BACKLOG ─→ (resto del flujo: Ready → In Progress → In Review → Done)
```

- **Borrador** = el PO / owner la acaba de crear. Descripción puede estar incompleta.
- **REFINEMENT BACKLOG** = refinada, estimada, lista para entrar en un sprint.
- Movemos a `Need refinement` cuando la issue cumple este spec al 100%.

### Campos disponibles para crear (comunes a todos los tipos)

- **Obligatorios:** `project`, `summary`, `issuetype`.
- **Sistema que usamos:** `description`, `parent`, `assignee`, `labels`, `duedate`, `priority` (en todos menos Epic), `issuelinks`, `attachment`.
- **Custom que usamos:**
  - `customfield_10015` — **Start date** (opcional, solo en curso).
  - `customfield_10020` — **Sprint** (solo en Task/Story/Enabler/Spike; los Epics NO van a sprint).
  - `customfield_10021` — **Flagged** (valor `Impediment` cuando hay bloqueo activo).
  - `customfield_10077` — **Estado avance** (`🟢 OK` / `🟡 Riesgo` / `🔴 Problema`) — solo en Epic y Task que lleven >3 días abiertas.
- **Descartados (no los usamos):**
  - `fixVersions`, `Versiones corregidas` — hasta que exista release pipeline.
  - `customfield_10017` Issue color — ruido visual.
  - `customfield_10019` Rank — lo gestiona Jira automáticamente.
  - `customfield_10001` Team — no aplica (equipo único por ahora).
  - `customfield_10028` Metas — abstracción innecesaria.
  - `timetracking` — no hacemos facturación por hora.

### Issue Link types que usamos

| Tipo | Cuándo |
|---|---|
| **Blocks / is blocked by** | Dependencia técnica dura. A no puede cerrarse hasta que B esté `Done`. |
| **Relates to** | Referencia contextual sin bloqueo. |
| **Duplicate / is duplicated by** | Misma necesidad ya capturada. La duplicada se cierra como `DISCARDED`. |
| **Cloners** | Se genera automáticamente al clonar. |

**Descartados:** Polaris*, Discovery-Connected (no aplica al workflow actual).

---

## 3. Política de naming

### Resumen (Summary) — convención canónica 2026-05-02

**Patrón obligatorio para Epics, User Stories, Subtareas, Spikes, Enablers y Errores:**

```
<ruta-canónica>   --->   (<contexto opcional>)
```

**Reglas:**

1. **`<ruta-canónica>`** = path URL completo de la app. Identificador primario y siempre primero.
   - Epic: ruta raíz del bloque (ej. `/planning`, `/login`, `/onboarding`)
   - Story / Subtarea: ruta más específica (ej. `/planning/calendario`, `/planning/temporadas`, `/admin/users`)
   - Si la pieza es **transversal sin URL** (infra, design system, security, etc.) → prefijo literal **`[Infra]`** en lugar de la ruta.
2. **Separador** = exactamente **3 espacios + `--->` + 3 espacios** (`   --->   `). Nota: JIRA puede colapsar a 1 espacio efectivo en algunos renderers — el separador `--->` es lo crítico.
3. **`(<contexto opcional>)`** = info entre paréntesis. Si NO hay contexto extra → omite el separador entero (queda solo la ruta).
4. **NUNCA** usar prefijos `EPIC `, `[STORY]`, `[FRONTEND]`, `[FASE-N]`, `[BACKEND]` — el tipo de issue ya está en el campo `issuetype`, las fases en labels, la capa en labels.
5. **NO incluir** "Fase X" en el summary — labels.
6. **Castellano · imperativo · ≤ 100 caracteres** (con el patrón se permite un poco más que la regla anterior de 80 por la verbosidad del path + contexto).
7. **IDs internos** (`R001.C001`, `CMP-...`, `API-...`) van DENTRO del paréntesis cuando son relevantes.

**Ejemplos correctos:**

| Tipo | Summary |
|---|---|
| Epic ruta | `/login   --->   (Login + 2FA + SSO + Magic Link)` |
| Epic ruta sin extra | `/recovery   --->   (Recuperación contraseña)` |
| Epic ruta corta | `/casos   --->   (Casos de éxito)` |
| Epic infra | `[Infra]   --->   (Theme System & Design Tokens · 19 variantes brand)` |
| Story bajo /planning Epic | `/planning/calendario   --->   (Visualizar calendario semanal/mensual atleta)` |
| Story bajo /planning Epic | `/planning/temporadas   --->   (Editor R013 Periodización · macro/meso/micro)` |
| Subtarea frontend | `/planning/temporadas   --->   (frontend R013-Seasons · editor macro/meso/micro + Zustand store)` |
| Subtarea backend | `/planning/biblioteca   --->   (backend API-GET-planning-library · endpoint + filter source + Zod)` |

**Ejemplos incorrectos (qué evitar):**

| Mal | Por qué |
|---|---|
| `EPIC /login Login + 2FA` | Prefijo `EPIC` redundante (issuetype ya lo dice) |
| `/login - Login + 2FA` | Separador incorrecto (debe ser `   --->   `) |
| `Login + 2FA` | Falta la ruta canónica al inicio |
| `Implementar /login con Zod` | Verbo + ruta mezclados — la ruta debe ser PRIMER token |
| `[FRONTEND] /login Form` | Capa va en labels, no en summary |
| `Setup Frontend Scaffold` | Falta prefijo `[Infra]   --->   (...)` |

**Stories que cubren múltiples sub-rutas** dentro de un mismo Epic: usa la ruta más específica común. Si no hay subruta común, usa la del Epic. Las sub-rutas concretas viven en la descripción de la Story y se reparten en las subtareas técnicas (ej. Story `/planning   --->   (Sport icons system · 8 sites sincronizados)` con subtareas que mencionan `/planning/calendario`, `/planning/actividades`, etc.).

### Labels

**Schema obligatorio.** Toda issue lleva **3–6 labels** aplicando esta taxonomía:

| Categoría | Valores | Obligatorio | Ejemplo |
|---|---|---|---|
| **Capa** | `frontend`, `backend`, `both`, `infra`, `docs` | sí | `frontend` |
| **Fase** | `fase-0`, `fase-1`, …, `fase-5` | sí | `fase-1` |
| **Dominio** | `auth`, `nav`, `dashboard`, `calendar`, `onboarding`, `checkout`, `settings`, `admin`, `planning`, `activity`, `siku`, `social`, `marketplace`, `train-link`, `monitoring`, `legal`, `marketing`, `support` | sí si aplica | `auth` |
| **Ruta** (post-2026-04-29) | `route-login`, `route-register`, `route-recovery`, `route-pricing`, `route-features`, `route-faq`, `route-contact`, `route-soporte`, `route-blog`, `route-casos`, `route-press`, `route-empresa`, `route-empresa-carreras`, `route-legal`, `route-siku`, `route-inicio`, `route-onboarding`, `route-planning-calendar`, `route-planning-activity`, `route-siku-generator`, `route-admin-login`, `route-admin-users`, `route-logout`, `route-landing` | sí (identificador primario) | `route-login` |
| **Frame row** (legacy, opcional) | `R001` … `R071` | solo si toca frame Figma trazable | `R001` |
| **Transversal** | `a11y`, `i18n`, `security`, `performance`, `tech-debt`, `observability` | opcional | `a11y` |
| **Tooling** | `setup`, `ci-local`, `ci-github-actions`, `msw`, `zod`, `xlsx`, `playwright`, `storybook` | opcional | `msw` |

---

## 4. Plantillas de descripción por tipo

**Formato:** Markdown (no ADF). Al crear, pasar `contentFormat: "markdown"`.

Todas las plantillas usan estas secciones en el mismo orden. Omite secciones que no aplican — no pongas "N/A" ni la dejes vacía.

### 4.1 Epic

```markdown
## Objetivo
1-2 frases. Qué bloque funcional cierra esta Epic y qué valor entrega.

## Alcance
Lista de artefactos concretos que se desarrollan:
- Páginas: `PAGE-R01.C01-login-default`, …
- Componentes: `CMP-R01.C01-AUTH-LoginForm`, …
- APIs: `API-POST-auth-login`, …
- Flows: `FLW-R01.C01-login-to-home`, …

## Criterios de cierre
Checklist verificable (cada línea una validación):
- [ ] `npm run dev` arranca limpio.
- [ ] Typecheck + lint sin errores.
- [ ] Todas las User Stories hijas cerradas.
- [ ] Registry.json actualizado con los IDs nuevos.

## Fuera de alcance
Lista explícita de lo que NO se hace aquí. Evita scope creep.

## Referencias
- Memoria: `feedback_dev_auth_ux.md`
- Docs: `frontend/docs/FRONTEND_ID_SCHEMA.md`
- Figma: fileKey + node-id si aplica
```

**Campos Epic:**
- `issuetype: Epic`
- `parent`: no (es raíz).
- `labels`: capa + fase + dominio.
- `description`: la plantilla de arriba.
- `priority`: NO (Epic no tiene priority en este proyecto).
- `Estado avance` (customfield_10077): se rellena cuando la Epic está en curso.

---

### 4.2 User Story

```markdown
## Historia
Como **<rol>**, quiero **<capacidad>** para **<valor o outcome>**.

## Criterios de aceptación
Formato Gherkin ligero:
- [ ] **Dado** estoy en `/login` sin cookie de sesión
      **cuando** introduzco email válido + password no vacía y submit
      **entonces** quedo redirigido a `/` y veo el Home con mi email en la sidebar.
- [ ] …

## Artefactos
Referencias al registry.json:
- Pages: `PAGE-R01.C01-login-default`
- Components: `CMP-R01.C01-AUTH-LoginForm`
- APIs: `API-POST-auth-login`
- Flows: `FLW-R01.C01-login-to-home`

## Comportamiento ante errores
Para cada estado de error documentar qué muestra el frontend y qué responde el backend:
- `401` → mensaje genérico anti-enumeración (NO diferenciar "usuario no existe" vs "password incorrecta") · `aria-live="polite"`.
- `409` (registro) → "Ya existe una cuenta con ese email" + CTA `/recovery`.
- `410` (token expirado) → mensaje + CTA reenviar email.
- `429` → mostrar cooldown + deshabilitar submit.
- `5xx` → toast genérico + botón reintentar; no se queda atrapado en estado inválido.

## Notas de implementación
Restricciones de diseño o regla de negocio no obvia del código.
Ejemplo: "Este flujo asume mock auth activo — ver memoria `feedback_dev_auth_ux.md`."

## Referencias
- Figma frame: `R01.C01`
- Docs: `frontend/docs/FRONT_API_CONTRACTS.md#api-post-auth-login`
```

**Campos User Story:**
- `parent`: Epic padre.
- `labels`: capa + fase + dominio + row.
- `priority`: `Medium` default; `High` si está en el sprint actual; `Highest` si bloquea sprint goal.
- `duedate`: opcional.
- `assignee`: **Pedro** (responsable Story padre · valida cierre subtarea front → desbloquea back vía link `Blocks`).
- **Subtareas técnicas mínimas: 2** (`Technical Task (frontend)` + `Technical Task (backend)`). Connector/infra/spike opcionales si aplican. Si una ruta tiene 4+ subdivisiones internas → no anidar más, crear Stories hermanas planas bajo el mismo Epic.

---

### 4.3 Technical Task

```markdown
## Tarea
1-2 frases. Qué se implementa y por qué (si no es obvio por el contexto del Epic padre).

## Entregables
Lista cerrada de archivos / artefactos creados o modificados:
- `lib/api/contracts/auth.contract.ts` — añadir `magicLinkRequest`.
- `lib/api/mocks/fixtures/auth/magic-link-sent.json` — nuevo fixture.
- `app/(auth)/login/magic-link/page.tsx` — nueva page `R01.C03`.

## Contrato / snippets
(Incluir SOLO si define contrato nuevo o algoritmo no trivial)

```ts
// DTO-AuthMagicLinkRequest
export const AuthMagicLinkRequestSchema = z.object({
  email: z.string().email(),
});

// DTO-AuthMagicLinkResponse
export const AuthMagicLinkResponseSchema = z.object({
  sent: z.literal(true),
  expires_at: z.string().datetime(),
  cooldown_seconds: z.number().int().positive(),
});
```

## Criterios de terminación
- [ ] `npm run typecheck` limpio.
- [ ] Unit test del contrato (Zod valida request/response).
- [ ] Registry.json actualizado (nuevo `API-POST-auth-magic-link`).
- [ ] Playwright E2E del happy path pasa.

## Refs
- `docs/FRONTEND_ID_SCHEMA.md` — convención de naming.
- `docs/FRONT_API_CONTRACTS.md` — doctrina API-ready.
```

**Campos Technical Task:**
- `parent`: User Story o Epic padre.
- `labels`: capa + fase + dominio + row + tooling si aplica.
- `priority`: igual regla que Story.
- `Sprint`: se añade cuando entra al sprint.

---

### 4.4 Enabler

```markdown
## Contexto
Por qué es necesario este enabler. Qué riesgo o fricción elimina.

## Entregables
- Archivo o pipeline concreto creado/modificado.
- Comando o hook disponible tras el cambio.

## Criterios
Checklist verificable:
- [ ] `npm run prepare` instala Husky sin error.
- [ ] Commit con mensaje inválido es rechazado localmente.
- [ ] CI en PR corre el paso nuevo.

## Impacto
Qué queda afectado en el día a día del equipo (comandos nuevos, bloqueos añadidos, etc.).
```

**Campos Enabler:**
- Como Technical Task.
- `labels` incluye `infra` o `ci-*` según el tipo.

---

### 4.5 Spike

```markdown
## Pregunta de investigación
1 pregunta, formulada de forma que se pueda responder con **sí/no** o con **decisión A/B/C**.

Ejemplo: "¿Es viable servir el onboarding offline vía PWA con la stack actual (Next 15 + next-intl)?"

## Timebox
**N días** (máx 5). Si se necesita más, convertir en Epic.

## Entregables del Spike
Exactamente uno de:
- **Decisión documentada** en `docs/ADR-NNN-<slug>.md`.
- **Prototipo mínimo** en rama `spike/<slug>`.
- **Riesgos + siguiente paso** en comentario de cierre del Spike.

## Criterios de cierre
- [ ] Pregunta respondida con argumentos.
- [ ] ADR o prototipo linkado en el comentario.
- [ ] Issues de follow-up creadas (si aplica).
```

**Campos Spike:**
- `parent`: Epic si pertenece a un bloque, o sin parent si es transversal.
- `duedate`: **obligatoria** (cierre del timebox).
- `priority`: según bloqueo del sprint.

---

### 4.6 Bug (Error)

```markdown
## Contexto
1 frase: qué se rompe y dónde.

## Pasos de reproducción
1. …
2. …
3. …

## Esperado
Lo que debería pasar.

## Observado
Lo que realmente pasa. Incluir error exacto / stack trace si lo hay:

```
Error: Cannot read property 'email' of undefined
  at LoginForm (login-form.tsx:42)
  …
```

## Entorno
- Rama: `destrozos_marti` @ commit `dbdb6f1`
- Navegador: Chrome 130 / Firefox 131 / …
- OS: Windows 11 / macOS 14 / …
- MSW activo: sí / no

## Alcance
Componentes / APIs afectadas por IDs del registry.

## Severidad
- **Highest**: rompe el ciclo login→home→logout o pierde datos.
- **High**: afecta al happy path de un flujo principal.
- **Medium**: funcionalidad secundaria afectada.
- **Low**: cosmético / edge case raro.
```

**Campos Bug:**
- `priority`: según severidad arriba.
- `attachment`: screenshots / vídeos / HAR si es de red.
- `labels`: incluye `bug`.

---

### 4.7 Subtarea

```markdown
## Alcance atómico
1-2 frases. Trozo concreto del padre que se completa aquí.

## Criterio
- [ ] Una línea verificable.
- [ ] (Opcional) Otra línea.
```

**Campos Subtarea:**
- `parent`: **obligatorio** (la tarea madre).
- `labels`: hereda los del padre, no añadir nuevos.
- `priority`: hereda del padre.

---

## 5. Cuándo usar cada link type

| Situación | Link type |
|---|---|
| TV-20 (front) necesita TV-15 (back) terminado para poder integrar. | TV-15 **blocks** TV-20 |
| TV-30 y TV-31 son trabajos paralelos en el mismo dominio, coordinados pero no bloqueantes. | TV-30 **relates to** TV-31 |
| TV-40 es la misma necesidad que TV-41 (descubierto después). | TV-41 **is duplicated by** TV-40 → cerrar TV-41 como `DISCARDED`. |
| Copiar una issue como punto de partida para otra similar. | auto-generado al clonar: **Cloners**. |

**Regla:** subtareas NO se enlazan por Blocks — usan `parent`.

---

## 6. Uso de adjuntos (attachment)

Adjuntar cuando aporte contexto no expresable en texto:

- **Bugs**: screenshot + HAR (export red del DevTools) + log console.
- **Stories UI**: captura del frame Figma relevante (PNG exportado).
- **Spikes**: diagrama de decisión, tabla comparativa, POC zip.

**No adjuntar:**
- PDFs de reuniones (linkar a la transcripción en Confluence).
- Código — eso va en bloques markdown en la descripción.
- Datos sensibles (tokens, credenciales).

---

## 7. Regla "snippets en descripción"

Citando Audio 2 del equipo: el front documenta el **contrato de necesidad** en la descripción → el back lo implementa con ese contrato.

**Cuándo incluir snippet de código en la descripción:**

| Tipo issue | Snippet obligatorio si… |
|---|---|
| Technical Task | Define contrato nuevo (Zod schema) o algoritmo no trivial. |
| User Story | Incluye criterios Gherkin con datos concretos de request/response. |
| Bug | Error message + stack trace real. |
| Spike | Pregunta implica pseudocódigo o tabla comparativa. |
| Enabler | Config YAML / JSON a aplicar. |

**Formato:** bloque markdown con lenguaje específico:
````
```ts
// contenido
```
````

No pegar screenshots de código — siempre texto seleccionable.

---

## 8. Estado avance (customfield_10077)

Los 3 valores semáforo `🟢 OK` / `🟡 Riesgo` / `🔴 Problema` **solo se ponen en**:

- **Todas las Epic en curso**: obligatorio mantenerlo al día.
- **Tasks/Stories con > 3 días abiertas desde que entraron a `In Progress`**.

Reglas:
- **🟢 OK** = avanza según lo estimado. Default inicial al arrancar.
- **🟡 Riesgo** = detectado un riesgo (dependencia retrasada, ambigüedad, re-estimación probable). Obligatorio añadir comentario explicando qué riesgo.
- **🔴 Problema** = bloqueado o claramente no llega al sprint. Obligatorio: añadir `Flagged: Impediment` + comentario con escalación.

**Si una issue pasa a `🔴` sin comentario de contexto, el equipo la trata como sin señal** — poner siempre el qué y el siguiente paso.

---

## 9. Política de priority

- **Highest** = bloquea el sprint goal, infra crítica, bug de seguridad.
- **High** = happy path de un flujo principal, en sprint actual.
- **Medium** = default para todo lo demás en backlog.
- **Low** = nice-to-have, cosmético, edge case raro.
- **Lowest** = solo backlog remoto (6+ semanas).

**Epic no tiene priority** en este proyecto — la prioridad se hereda de sus hijas activas.

---

## 10. Política de sprint (customfield_10020)

- **Epic no va a sprint**. Sus hijas sí.
- Una issue entra a sprint **solo si**:
  1. Está en `REFINEMENT BACKLOG` (no `Borrador`).
  2. Cumple este spec al 100%.
  3. Tiene estimación de effort.
  4. Sus Blocks están resueltos o en el mismo sprint.

---

## 11. Checklist "issue lista para Refinement Backlog"

Antes de transicionar de `Borrador` a `REFINEMENT BACKLOG`:

- [ ] Summary ≤ 80 chars, empieza con verbo, incluye ID si aplica.
- [ ] Labels: capa + fase + dominio (+ row + transversal si aplica).
- [ ] Description sigue la plantilla del tipo correcto (§4).
- [ ] Criterios de aceptación / terminación son verificables (no "que funcione bien").
- [ ] `parent` apuntando al Epic (o Story) correcto — salvo Epic raíz.
- [ ] `priority` asignada (no Medium por pereza si debería ser High).
- [ ] Blocks/Relates enlazados.
- [ ] Artefactos referenciados existen en `registry.json` (si ya están creados) o marcados como "pendiente crear".
- [ ] Si es Bug: pasos de reproducción + entorno.
- [ ] Si es Spike: timebox + entregable esperado.
- [ ] Si define contrato nuevo: Zod schema en la descripción.

Si alguna casilla falla → la issue vuelve a `Borrador` o se descarta.

---

## 12. Retrofit de issues existentes

Las issues anteriores a este spec se refinan **on-demand** cuando alguien las toque por primera vez (primera edición, entrada a sprint, comentario). Reorgs estructurales del proyecto (cambios de epic padre, normalización de labels masiva) son la excepción al "no mass update" y se ejecutan cuando el user lo dispara explícitamente vía `/jira-automation`.

---

## 13. Hooks con el código

Para cerrar el circuito Jira ↔ código:

1. **Commit message**: `feat(TV-XX): <resumen>` — Jira detecta el key y enlaza el commit al issue automáticamente.
2. **PR title**: igual patrón → `feat(TV-XX, TV-YY): <resumen>` para múltiples issues.
3. **Branch naming**: `feature/TV-XX-<slug>` / `fix/TV-XX-<slug>` / `spike/TV-XX-<slug>`.
4. **Mención en description**: al escribir `TV-XX` en cualquier issue, Jira crea un Relates automático.

---

## 14. Referencias

- API Jira Cloud v3: https://developer.atlassian.com/cloud/jira/platform/rest/v3/
- Este spec deriva de la inspección de metadata del proyecto TV (2026-04-24) vía MCP Atlassian Rovo.
- Decisiones del equipo recogidas en transcripciones: Audios 1-5 del 2026-04-22 (contratos, Jira config, GitHub, super admin).

---

## 15. Estructura épicas activas (post-reorg 2026-04-29 · épicas por ruta URL)

**Decisión vinculante Daily 2026-04-29** (Pedro+Carles+José Luis+Martí): épicas organizadas por **rutas URL canónicas de la app**, NO por R-blocks Figma. Razón: la estructura de URL da una vista funcional dedicada que el equipo (especialmente front/CEO) navega de forma natural y permite ubicar el trabajo de cada pieza sin ambigüedad. Esto supersede la reorg 2026-04-26 (6 epics por R-block).

### 15.1 Reglas estructurales

1. **1 ruta canónica = 1 Épica.** Naming: `EPIC <ruta>` (ej. `EPIC /login`, `EPIC /register`, `EPIC /admin/users`). El path en el summary actúa como ID humano.
2. **Subdivisiones de la ruta = Stories hermanas planas dentro del Epic raíz**, NO épicas anidadas. Ejemplo: dentro de `EPIC /login` viven las Stories de `/login` (sign-in básico), `/login/sso`, `/login/2fa`, `/login/2fa/recovery`, `/login/magic-link` — todas como hermanas planas, NO una Story `/login` con sub-Story `/login/sso` por herencia.
3. **Si la ruta agrupa una superficie funcional grande con múltiples sub-páginas independientes** (ej. `/planning/*` con `/planning/calendar`, `/planning/activity/swimming`, `/planning/activity/running`, ...): valorar si vale como **una sola Epic** (`EPIC /planning`) con muchas Stories planas, o **varias Epics dedicadas** (`EPIC /planning/calendar`, `EPIC /planning/activity` cada una con sus Stories). Heurística: si las sub-rutas tienen ciclos de cierre independientes y volumen >3 Stories cada una → Epics dedicadas. Si son una unidad funcional → Epic única.
4. **Épicas no-ruta** permitidas SOLO para infraestructura sin URL (ej. `EPIC Setup Frontend & Infra`, `EPIC Theme System`, `EPIC API Layer & Hooks Globales`). Identifícalas con prefijo `EPIC <Nombre Funcional>` sin path.
5. **Mobile responsive sin épicas separadas** — la web responsive se empaqueta a mobile vía Capacitor; especificaciones responsive viven en la descripción de la Subtarea de frontend.
6. **Marketing futuro = tablero aparte** (proyecto/board separado con su propio flujo). No consume capacidad del board dev TV. Participa en Refinement como input puntual.
7. **Tareas diseño UX = nacen y mueren en Refinement** — dotan a Stories de contenido para desarrollo, no son entregables independientes. Sus outputs (frames Figma) se linkan en la card de la Story que los consumirá. NO crear Stories/Tasks dedicadas a "diseñar X frame".

### 15.2 Inventario de épicas (mapa ejecutivo)

Detalle completo (descripciones + Stories + Subtareas + estado actual + dependencias) en **`frontend/docs/JIRA_ROUTE_EPICS.md`**. Resumen:

**Públicas (landing + auth):**
- `EPIC /` Landing pública (R001.C001 redesign signature + logo)
- `EPIC /login` Login + sub-rutas (sign-in · magic-link · 2FA · 2FA recovery · SSO callback)
- `EPIC /register` Registro + sub-rutas (account · verify · welcome · SSO callback)
- `EPIC /recovery` Recuperación contraseña (request + confirm)
- `EPIC /logout` Server route + redirect Landing
- `EPIC /pricing` Pricing 4 segmentos · 12 SKUs
- `EPIC /features` Features producto (6 blocks)
- `EPIC /faq` FAQ + categorías + KB
- `EPIC /contact` Contact form + 5 channels
- `EPIC /soporte` HelpHub + KB articles (alias `/help` redirect)
- `EPIC /blog` Blog hub + article detail
- `EPIC /casos` Casos de éxito
- `EPIC /press` Press kit
- `EPIC /empresa` Empresa + sub-rutas (`/empresa/carreras` listado + `[slug]` detail)
- `EPIC /legal` Legal terms · privacy · cookies · notice (4 Stories)
- `EPIC /siku` Landing SIKU AI

**Protegidas (app):**
- `EPIC /inicio` Dashboard (Hero + StatCards + WidgetCards)
- `EPIC /onboarding` Onboarding atleta (Welcome + 4 steps + skip)
- `EPIC /planning/calendar` Calendario planificación atleta (priority alta post-acceso)
- `EPIC /planning/activity` Tipos de actividad (8 deportes — natación · ciclismo · running · fuerza · ...)
- `EPIC /siku/generator` SIKU generador individualizado de sesiones
- `EPIC /feed` Social feed (deferred)
- `EPIC /mensajes` Mensajería (deferred)
- `EPIC /monitoring` Live monitoring + análisis (deferred)
- `EPIC /social-training` Social training grupos/retos (deferred)
- `EPIC /negocio` Backoffice business_owner (deferred)
- `EPIC /train-link` Train-Link marketplace conexiones (deferred)
- `EPIC /marketplace` Marketplace productos (deferred)
- `EPIC /settings` Configuración cuenta + activación perfil profesional (deferred)
- `EPIC /perfil` Perfil público usuario (deferred)

**Admin (subdomain `admin.trainingview.dev`):**
- `EPIC /admin/login` Admin login estricto anti-enum
- `EPIC /admin/users` Admin gestión usuarios (priority alta post-acceso)

**Infraestructura (sin ruta):**
- `EPIC Setup Frontend & Infra` Scaffold Next.js + tooling + middleware + cookie + i18n + ESLint custom rules + registry-validate + Husky/commitlint
- `EPIC Theme System & Design Tokens` 19 variantes brand + applyTheme + tokens audit script
- `EPIC App Shell & Navigation` Sidebar + Header + Cmd+K + Overlays (CommandPalette/NotifPanel/AvatarMenu/ThemePicker) — usado por todas las protegidas
- `EPIC API Layer & Hooks Globales` `lib/api/contracts/*` Zod + MSW + TanStack Query hooks reutilizables (auth · users · planning · activities · siku ...)
- `EPIC Security Stack` Semgrep + custom rules + pre-commit + CI gate + 22 skills security
- `EPIC Testing Infra` Playwright E2E + Storybook + Vitest setup

**Total ~31 épicas** activas en TV. Las "deferred" se crean ya como esqueleto vacío para visibilidad de roadmap pero sin Stories internas hasta que entren en sprint.

### 15.3 Excluidos del scope JIRA

- Tareas pure-Figma (diseñar frame, ajustar overlay, exportar SVG). Diseño UX = refinement.
- Generación/edición de documentación Word, Excel handoff, markdown del repo. Esto se actualiza vía trigger on-demand "actualiza documentación" (regla `ON_DEMAND_SYNC.md` §2).
- Refactor frontend que no cambia la superficie API ni el contrato con backend.
- Tareas de "review", "QA", "verificación" como tickets independientes — son procedimientos internos.

**Proyecto único TV.** Proyecto separado **TVD** (Training View Design) creado como prueba 2026-04-30 por Carles **descartado**: tipos team-managed no comparten esquemas.

Ver `TrainingView_Frontend_Registry.xlsx` hojas `06_JIRA_MAP` y `10_EPIC_STRUCTURE` para tracking dinámico (regenerados desde `registry.json` tras cada reorg).

---

## 16. Cómo actualizar issues existentes (operativo)

Cualquier modificación a issues vivos sigue el mismo flujo según el campo afectado.

### 16.1 Cambiar `summary`

- ≤ 80 chars, imperativo, mantener ID artefacto principal si lo lleva.
- Tool: `mcp__…__editJiraIssue` con `fields: { summary: "<nuevo>" }`.
- Si es un Epic: actualizar también su nombre en `06_JIRA_MAP` y `10_EPIC_STRUCTURE` (Excel) + cualquier referencia del nombre en `R001_JIRA_PLAN.md`.

### 16.2 Cambiar `parent` (mover de epic)

- Tool: `editJiraIssue` con `fields: { parent: { key: "TV-NN" } }`.
- Recontar children del epic origen y destino → actualizar `10_EPIC_STRUCTURE` columnas STORIES/TECH_TASKS/SUBTASKS/SPIKES/ENABLERS/BUGS.
- Si la issue tiene `Blocks`/`Relates` que apuntan a issues del epic origen, evaluar si siguen siendo válidos.

### 16.3 Cambiar `labels`

- Tool: `editJiraIssue` con `fields: { labels: [...] }` (lista completa, reemplaza, no merge).
- Mantener schema obligatorio (§3): capa + fase + dominio (+ row + transversal/tooling opcional).
- Normalización canónica vinculante: `R01.Cnn` legacy → `R001.Cnnn` 3 dígitos. Si una issue lleva ambos por compatibilidad temporal, dejar solo el 3-dígitos.

### 16.4 Añadir/cambiar `description`

- Pasar `contentFormat: "markdown"` SIEMPRE (no ADF).
- Mantener secciones de la plantilla §4 según tipo (Story/Task/Subtarea/etc).
- Snippets de código obligatorios solo cuando aplique §7 (contrato Zod nuevo, Gherkin con datos, stack trace, config YAML).

### 16.5 Crear `Subtarea` (partición atómica)

- `parent` obligatorio (Task/Story/Enabler madre, no Epic).
- Hereda labels + priority del padre. NO añadir labels nuevos.
- Description usa plantilla §4.7 (## Alcance atómico + ## Criterio).
- Tras crear: la madre se puede mover a `In Progress` cuando ≥1 subtarea esté `In Progress`.

### 16.6 Crear `issuelink` Blocks/Relates

- Tool: `mcp__…__createIssueLink`.
- **Blocks**: para dependencia técnica dura. `inwardIssue` = el bloqueador (B), `outwardIssue` = el bloqueado (A) → "A is blocked by B".
- **Relates**: cuando hay coordinación pero no bloqueo.
- Subtareas NO se enlazan por Blocks — usan `parent`.

### 16.7 Transicionar workflow

- Tool: `mcp__…__transitionJiraIssue` con `transition: { id: "<N>" }`.
- IDs comunes consultados al primer transition por issue: `2 = Need refinement (→ REFINEMENT BACKLOG)`, `7 = Discarded before dev team (→ DISCARDED)`. Otros se obtienen vía `getTransitionsForJiraIssue`.
- Discard ≠ delete: el issue queda visible filtrable; sus children huérfanos hay que reasignar antes a otro padre.

### 16.8 Discard de issue (DISCARDED)

- Antes de descartar un Epic: mover todos sus children a otro padre (vía 16.2) o también descartarlos si dejan de ser relevantes.
- Tras discard: actualizar `06_JIRA_MAP` (eliminar la fila — DISCARDED no se lista) y `10_EPIC_STRUCTURE` si era Epic.
- Documentar el motivo en `registry.json` changelog si afecta a frames/components/APIs activos.

### 16.9 Bulk operations (>5 issues)

- Si la operación afecta >5 issues: preferir CSV bulk import o delegar lote a un sub-agente con instrucciones precisas (ver `ON_DEMAND_SYNC.md` §3).
- Lista exacta de keys + campos exactos por issue en el prompt del sub-agente. NO confiar en inferencia.

### 16.10 Sincronizar Excel + docs tras edición Jira

Cualquier edición Jira con impacto estructural (epic, parent, status, summary de Epic) requiere:

1. Editar `frontend/scripts/create_registry_xlsx.py` actualizando `jira_rows` y/o `epic_rows`.
2. Ejecutar `python frontend/scripts/create_registry_xlsx.py` para regenerar `TrainingView_Frontend_Registry.xlsx`.
3. Si hay cambios en frame ↔ jira refs: actualizar `frontend/docs/registry.json` campo `frames.{frame}.jira[]`.
4. Si hay cambios en estructura epic: añadir entrada en `registry.json.changelog[]` con `type: "ops-jira-restructure"`.
5. Commit con scope `ops(jira-XX)` o `feat(TV-NN)`.

---

## 17. Reconstrucción JIRA from-scratch (modelo por rutas, post-2026-04-29)

**Trigger:** user dice "borra todo Jira y rehazlo" / "reconstruye Jira desde cero" / equivalente.

### 17.1 Procedimiento

1. **Discard masivo** de issues existentes vía bulk transition (NUNCA delete API destructiva — usar transición a `Discarded` que mantiene trazabilidad histórica). Si pide reset total: JQL `project = TV AND status != Discarded` → loop de transición. NUNCA tocar SCRUM.
2. **Crear esqueleto vacío de épicas por ruta** (regla §15.1) — todas las ~31 épicas activas + deferred a la vez con descripción §4.1 mínima (Objetivo + Alcance vacío + Criterios de cierre + Fuera de alcance). Esto da visibilidad inmediata del roadmap completo sin saturar de Stories.
3. **Llenar épicas con trabajo YA hecho** (Stories + Subtareas frontend completadas en estado `RELEASED` o `UAT`, Subtareas backend en `Borrador` esperando integración). Reusar contratos Zod del registry.json y FRONT_API_CONTRACTS.md como descripción de cada Subtarea backend. Pedro = assignee de cada Story.
4. **Llenar épica de la fase activa actual** (típicamente la siguiente del roadmap, ej. `EPIC /admin/users` o `EPIC /planning/calendar`) con 1-2 Stories + Subtareas técnicas detalladas para que backend pueda empezar a coordinarse.
5. **Crear dependencias** `Blocks` entre Stories que tienen orden funcional (ej. Login `Blocks` Dashboard porque sin auth no hay sesión protegida).
6. **NO precargar Stories** de épicas deferred (`/feed`, `/mensajes`, `/monitoring`, ...). El esqueleto vacío del Epic ya documenta el alcance; las Stories se crean cuando entren en planificación de sprint.
7. **Sincronizar** Excel + registry.json al cierre del reset (regla §16.10).

### 17.2 Anti-patrones prohibidos

- Regenerar 89+ issues en bulk sin agruparlas por épica-ruta. Cada Epic debe quedar coherente individualmente antes de pasar al siguiente.
- Crear Stories aspiracionales en épicas deferred ("Story que haremos en 3 meses") — si no se está trabajando, NO existe en JIRA todavía. JIRA limpio > JIRA con ruido.
- Crear épicas anidadas por ruta (`/login` con sub-Epic `/login/sso`) — siempre Stories hermanas planas.
- Crear Stories duplicadas desktop vs mobile — la responsividad va en la descripción de la Subtarea frontend.

### 17.3 Validación post-reset

Antes de cerrar el reset, ejecutar checks:
- Ningún Epic con status `Discarded` mezclado con activos: filtrar `project = TV AND issuetype = Epic AND status != Discarded` → revisar lista visualmente.
- Toda Story tiene mínimo 2 Subtareas (frontend + backend) salvo Stories pure-frontend (UI sin API, ej. landing legal pages).
- Toda Story tiene `parent` apuntando a Epic-ruta (no orphan).
- Labels obligatorios `frontend|backend|both|infra` + `route-<slug>` presentes en cada issue.
