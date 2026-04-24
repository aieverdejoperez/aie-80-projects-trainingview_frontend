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
| **Epic** | 10014 | 1 (padre) | Bloque funcional grande (ej. "R01 Auth", "Fase 0 Setup"). **No se trabaja directamente**; agrupa Stories/Tasks. |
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

### Resumen (Summary)

- Castellano, imperativo, **≤ 80 caracteres**.
- Empieza con verbo de acción: **Implementar, Diseñar, Migrar, Investigar, Configurar, Refactorizar, Eliminar, Documentar**.
- Incluir el **ID del artefacto primario** cuando aplique: `R01.C01`, `CMP-R01.C01-AUTH-LoginForm`, `API-POST-auth-login`.
- No incluir la palabra "Fase X" en el summary — eso va en labels.

**Ejemplos bien:**
- `Implementar LoginForm R01.C01 con Zod + MSW mock`
- `Investigar viabilidad PWA para onboarding offline (Spike 3d)`
- `Configurar GitHub Actions — typecheck + biome + vitest`

**Ejemplos mal:**
- `Login` (demasiado vago)
- `Hacer lo del login como dijo Carles` (referencia volátil, no self-contained)
- `[FASE 1] [FRONTEND] [R01] Implementar form` (usar labels, no prefijos)

### Labels

**Schema obligatorio.** Toda issue lleva **3–6 labels** aplicando esta taxonomía:

| Categoría | Valores | Obligatorio | Ejemplo |
|---|---|---|---|
| **Capa** | `frontend`, `backend`, `both`, `infra`, `docs` | sí | `frontend` |
| **Fase** | `fase-0`, `fase-1`, …, `fase-5` | sí | `fase-1` |
| **Dominio** | `auth`, `nav`, `dashboard`, `calendar`, `onboarding`, `checkout`, `settings`, `admin` | sí si aplica | `auth` |
| **Frame row** | `R00` … `R71` | sí si toca frame | `R01` |
| **Transversal** | `a11y`, `i18n`, `security`, `performance`, `tech-debt`, `observability` | opcional | `a11y` |
| **Tooling** | `setup`, `ci-local`, `ci-github-actions`, `msw`, `zod`, `xlsx` | opcional | `msw` |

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

Las issues TV-1..TV-9 creadas antes de este spec siguen parcialmente la plantilla. **No se actualizan masivamente** — se refinan **on-demand** cuando alguien las toque por primera vez (primera edición, entrada a sprint, comentario).

Excepción: **TV-1 (Epic Fase 0)** se revisa esta semana para que sirva de referencia viva del spec.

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
