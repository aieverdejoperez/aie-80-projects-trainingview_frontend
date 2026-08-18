# Reglas de trabajo — frontend TrainingView

Para **cualquier agente de IA** que opere en este repo (Antigravity, agy CLI, Claude Code,
Codex, Cursor…). Léelo entero antes de tocar código.

> **Por qué este archivo es autocontenido.** La resolución de reglas camina desde el
> directorio actual **hasta la raíz del repo git**. `frontend/` es su propio repo, así que
> al trabajar aquí **nunca se lee** el `.agents/` del workspace padre. Todo lo que necesitas
> está en este archivo y en `.agents/skills/`.

---

## 0. Precedencia — qué manda sobre qué

1. `handbook/` (repo hermano) — doctrina de equipo, SDD, Jira, boundaries.
2. `frontend/CLAUDE.md` — trampas operativas concretas de este repo. **Manda sobre este archivo.**
3. Este archivo + `.agents/skills/`.
4. Memoria local del agente. **Nunca** sobrescribe lo anterior.

⚠️ **Arquitectura real vs objetivo.** La arquitectura de este repo es **Feature-Sliced
Design tal y como está en el código**: `features/<dominio>/{api,components}` con pares
`*-view.tsx` / `*-container.tsx`, lectura con `useQuery` y mutación con `useMutation`.
**No hay Server Actions** (existe un único `actions.ts` en todo el repo, y es la excepción).
Cualquier documento que describa una arquitectura *server-first* es un objetivo
**NO ADOPTADO** (`handbook/decisions/2026-07-001-arquitectura-frontend-real-vs-objetivo.md`).
**Prohibido usarlo para justificar refactors.**

---

## 1. Análisis previo obligatorio (cero ceguera de código)

Antes de modificar o importar cualquier pantalla: leer los archivos reales
(`features/<modulo>/`, `lib/routes/`, contratos Zod, vistas existentes). **Prohibido asumir
estructuras o inventar código sin entender antes la arquitectura actual.**

---

## 2. Figma — el protocolo está en un skill, no aquí

Cualquier trabajo de maquetación se rige por **`.agents/skills/figma-implementation/`**.
Es obligatorio y tiene prioridad sobre la intuición visual.

**La regla de oro:** el diseño se **lee** con la herramienta MCP `get_figma_data`. **Nunca**
se maqueta "a ojo" desde un screenshot. Si el MCP de Figma no está disponible, **hay que
decirlo y parar** — no se improvisa el diseño ni se deduce de una captura.

> Histórico: el 100% de los bugs de fidelidad detectados en QA venían de implementar desde
> una captura en vez de leer las medidas reales.

**Completitud:** al recibir una URL o nodo, se implementa **el frame entero**. Prohibido
maquetar una sección suelta y dejar el resto sin revisar.

---

## 3. Color — tokens, no hexadecimales

Se lee el color exacto de Figma y **se mapea al token semántico** de
`app/theme.css` / `app/brand-tokens.css`:

```
Figma #CCFF00  →  var(--color-primary)          ✅
Figma #CCFF00  →  bg-[#CCFF00]                   ❌ lo bloquea tokens:audit
Figma #CCFF00  →  text-lime-400                  ❌ aproximación genérica
```

- **Prohibido el hex literal** fuera de `shared/design/` y las colecciones inmutables
  (Sport Colors, Zone Colors). El guard `tokens:audit` de CI lo bloquea: un commit con hex
  no pasa.
- **Prohibida la aproximación genérica de Tailwind** (`text-emerald-400`, `text-slate-400`).
  Si no existe token equivalente **se añade el token** — no se aproxima.
- Zonas Z1–Z5: siempre `getZoneColorInfo(zone)` o la primitiva `ZoneBadge`.
- **Contraste (cero verde sobre verde):** texto e iconos sobre fondos suaves
  (`--color-primary-soft`, `--color-accent`, color-mix) van en negro onyx
  (`var(--color-text-strong)`). Nunca verde sobre verde suave.

**Jerarquía tipográfica** (sin excepciones, en todos los apartados y pestañas):
- Eyebrows / encabezados de sección:
  `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider`
- Cuerpo, comentarios y tarjetas SIKU:
  `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed`

---

## 4. Guards que CI hace cumplir

`npm run verify:all` audita esto. Si lo incumples no pasa ni el pre-push ni CI.

| Guard | Regla |
|---|---|
| **B1** | Una feature **no** importa de otra feature. El cableado va en `components/`. |
| **B4** | Prohibido `<button>` JSX crudo fuera de `shared/ui/primitives/button.tsx`. |
| **B5** | Prohibido `<input>` JSX crudo fuera de `shared/ui/primitives/`. |
| **B6** | Prohibido `useForm()` crudo de RHF; usar `use-typed-form.ts`. |
| **B8** | `*-view.tsx` es **solo presentación** (props in, events out). Prohibido importar `api/` o hacer fetching dentro de una view. La orquestación va en `*-container.tsx`. |
| **B9** | Nada de rutas literales (`/season/...`). Usar los builders de `lib/routes/`. El guard también las detecta dentro de comentarios. |
| tokens | Cero hex literales, cero clases de color estáticas (§3). |
| route-slice | Ruta `app-screen` **con `slice`** exige el trío view/container/contract. |
| view-authoring | Nada de copy ni rutas hardcodeadas: `useDict` y `ROUTES.*`. |

**Reuso obligatorio de componentes canónicos**: consultar `CANONICAL_COMPONENTS.md`.
Prohibido duplicar botones, logos, headers o selectores ya existentes.

Trampas operativas que cuestan horas (Biome, MSW service worker, `real-app-modules.ts`,
500 como estado): **`.agents/skills/frontend-guards/`**.

---

## 5. Nada de botones mantequilla

Todo elemento interactivo nuevo (botón, filtro, pill, modal, guardar) **debe** tener su
contrato Zod y su wiring de TanStack Query (`useMutation`/`useQuery`) conectado a
`/api/v1/...` real o a MSW.

- Si el endpoint existe en .NET (`AppApi`/`BackofficeApi`) → se conecta directo.
- Si no existe → se declara el contrato Zod idéntico al DTO C# esperado y se usa MSW como
  capa de red temporal. Cualquier divergencia campo a campo Zod ↔ DTO C# **es un bug**.
- **Fixtures con contexto real**: arrays con ≥1 elemento, `sport` y colores rellenos. Un
  fixture con arrays vacíos no vale como verificación de una pantalla Figma compleja.

---

## 6. Modularidad — cero monolitos

- **Prohibidos** los componentes >300 líneas con varias pestañas o sub-vistas inline.
- Toda vista o modal complejo (ej. `SessionDetailModal`) se divide en carpeta dedicada
  (`components/<nombre>-tabs/`) con un archivo por sub-pestaña.
- El componente principal es un **orquestador ligero (<150 líneas)** que compone.

---

## 7. Git

- Rama de integración: **`beta`**. Una rama por User Story (`TV-NNN_feature/<slug>`); las
  subtareas son commits. Nunca se pushea directo a `main` (solo Pedro mergea `beta`→`main`).
  Prohibidas las ramas con prefijo de agente (`claude/`, `codex/`, `ai/`, `bot/`).
- **Prohibido**, sin permiso explícito del usuario — el working tree es **compartido** con
  otros agentes y con la persona editando en su IDE:
  ```
  git reset --hard    git clean -f/-fd    git checkout -- .    git restore .
  git stash drop      git stash clear     git branch -D        git push --force
  ```
  Alternativas: `git reset --soft`, `git revert`, `git checkout -- <ruta exacta>`,
  o `git worktree add ../tv-<tarea> <rama>`.
- **PROHIBIDO TRABAJAR EN LOCAL DESACTUALIZADO (SYNC MANDATORIO):** Antes de iniciar cualquier tarea, diseño o modificación, la IA está **obligada a ejecutar `git fetch origin` y verificar el estado contra `origin/beta`**. Si la rama local está por detrás, debe sincronizarse (`git pull --rebase origin beta`) ANTES de editar ningún archivo. Esto erradica el problema de subir código desfasado que aplasta el trabajo reciente (el "gran destrozo"). Siempre se parte de la verdad absoluta de `origin/beta`.
- Antes de cualquier operación amplia: `git status` y confirmar que lo modificado es tuyo.
- Commits en español, imperativos, atómicos: `feat(<modulo>): (TV-NNN) ...`.
  Tipos: `feat` · `fix` · `style` (pixel-perfect/tokens) · `refactor` · `test`.
- **Nunca** añadir `Co-Authored-By`.
- **PROHIBIDO `--no-verify`** en cualquier forma (`git commit --no-verify`,
  `git push --no-verify`). Si un hook falla, **se arregla la causa**. Saltarse el gate no es
  una opción disponible: un hook `PreToolUse` bloquea estos comandos automáticamente.

---

## 8. Equipo virtual de 5 roles

Toda tarea no trivial se ejecuta recorriendo estos 5 roles en orden:

1. **UI/UX & Figma** — extrae medidas reales con `get_figma_data` y maqueta. Garantiza
   coherencia de botones, iconos, tarjetas, badges y tokens.
2. **Frontend Architect** — modulariza (<300 líneas), impone B8 y las primitivas canónicas
   (`ZoneBadge`, `SportGlyph`, `Button`, `Input`). Elimina redundancias.
3. **Backend & API Contract** — sincroniza Zod ↔ DTO C#, cablea TanStack Query.
4. **QA & Boundary Auditor** — ejecuta `typecheck`, `verify:all`, `lint`.
5. **Gatekeeper** — rellena la Definition of Done de §9. No delega en los anteriores:
   **verifica** que nada quede roto, incompleto o incoherente.

---

## 9. Definition of Done — obligatoria en la respuesta final

> Esta checklist **se copia y se rellena** al cerrar cualquier tarea. Una casilla no marcada
> significa **tarea no terminada**, y hay que decirlo en vez de dar el trabajo por hecho.
> Está prohibido reportar "hecho" con casillas sin marcar o sin salida real pegada.

```
- [ ] Alcance: TODAS las secciones del frame/tarea, listadas una a una
- [ ] Diseño leído con get_figma_data (no desde captura)   → nodeId: ______
- [ ] npm run typecheck   → 0 errores        (pegar salida real)
- [ ] npm run verify:all  → 0 violaciones    (pegar salida real)
- [ ] npm run lint        → limpio           (desde apps/web, NO desde la raíz)
- [ ] Cada control interactivo con handler real / useMutation (cero mantequilla)
- [ ] Pantalla navegada en :3100 con datos MSW NO vacíos
- [ ] Sin hex literales; colores vía var(--color-*)
- [ ] Archivos <300 líneas; orquestadores <150
- [ ] PENDIENTE / NO HECHO (declararlo explícitamente con motivo): ______
```

**Reglas de honestidad:**
- Si algo no se ha podido verificar, **se dice** — no se marca la casilla.
- Si una sección quedó sin implementar, se nombra y se explica por qué.
- **No se inventa la salida de un comando.** Si no se ejecutó, se declara.

---

## 10. Gates antes de subir

Desde `frontend/`:

```bash
npm run typecheck
npm run lint          # Biome desde el subproyecto, NUNCA desde la raíz (§ frontend-guards)
npm run verify:all
npx vitest run        # desde apps/web
```

Si el pre-push falla por trabajo ajeno en curso: **no lo borres ni lo apartes** — dilo, o
trabaja en un worktree.

CI ejecuta esos mismos comandos **desde la raíz**: si añades un script en `apps/web`, añade
también su passthrough en el `package.json` raíz o CI morirá con *"Missing script"*.
