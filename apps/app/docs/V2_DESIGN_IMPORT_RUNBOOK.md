# Runbook — Import de diseño v2 + cómo añadir cosas sin romper la arquitectura

> **Para quién:** cualquier persona (o IA) que vaya a (a) aplicar el diseño v2 de Laurent
> desde Figma, o (b) añadir una pantalla / endpoint nuevo. Este doc tiene TODO lo necesario
> y recuerda el estado actual del frontend.
>
> **Regla de oro (no negociable):** _toda cosa nueva que toque red necesita su **contrato Zod**
> + su **mock MSW** + su **query hook**. Toda pantalla nueva necesita **view-props + view +
> container + page + eventIds**._ Sin mock → la app se rompe sin backend. Sin contrato → no hay
> spec. Ver §4.
>
> Estado: 2026-06-06. Actualiza el inventario (§2) cuando cambie de forma notable.

---

## 1. El modelo en una frase

La app está partida en dos superficies de **diseño** y un núcleo **agnóstico al diseño**:

- **Tokens** (`@theme` en `app/globals.css`) = el estilo global (color, tipografía, radio,
  espaciado, tracking, leading, sombra). **Swap de estos valores = reskin de toda la app.**
- **`*-view.tsx`** = la presentación de cada pantalla (layout + JSX). Regenerable desde Figma.
- **Núcleo agnóstico** (sobrevive a cualquier rediseño): `api/contracts` (Zod) + `api/mocks`
  (MSW) + `api/queries` (TanStack) + `*-container.tsx` (lógica) + `*-view-props.ts` (contrato
  visual) + tests + rutas + analytics.

→ Un rediseño v2 toca **solo 2 cosas**: los **tokens** y los **`*-view.tsx`**. Lo demás no se
toca. Eso es el ahorro.

---

## 2. Estado actual (qué hay AHORA — recuérdalo)

**49 rutas en `app/(app)`, 0 StubPages.** Todas las pantallas tienen UI v0 + capa de datos.
**15 features**, todas con contrato + mock + query + cableadas al worker MSW (15 handlers).
**99 eventIds** registrados. **65 tests** (56 de contrato + 9 de view). Tokens: 14 `--text-*`,
33 `--color-*`, 4 `--radius-*`.

| Feature | Pantallas (container) | Contratos | Mocks | Queries | Tests contrato | Notas |
|---|---:|---:|---:|---:|---:|---|
| account | 6 | 10 | 1* | 7 | 10 | settings (perfil/seguridad/notif/integr/privacy/subs/prefs) + perfil público |
| auth | 11 | 11 | 1* | 12 | 0** | login/register/sso/2fa/recovery/magic-link/verify… (⚠️ Fase 3 strict pendiente Pedro) |
| business | 6 | 6 | 6 | 6 | 6 | dashboard/clients/services/billing/reports/marketing |
| feed | 1 | 2 | 1 | 1 | 2 | stream social |
| home | 1 | 1 | 1 | 1 | 1 | dashboard R007 |
| marketplace | 1 | 3 | 1 | 2 | 3 | productos/carrito/checkout |
| messaging | 1 | 2 | 1 | 1 | 2 | bandeja |
| monitoring | 5 | 5 | 5 | 5 | 5 | outdoor/indoor/test/devices/streaming (anidado) |
| onboarding | 0*** | 7 | 1* | 1 | 2 | UI en `components/onboarding/` (wizard legacy) |
| performance | 1 | 1 | 1 | 1 | 1 | dashboard rendimiento |
| planning | 7 | 9 | 7 | 7 | 9 | calendar/sessions/seasons/activities/library/my-coaches/my-team (anidado) |
| siku | 0*** | 3 | 1 | 1 | 3 | IA sesiones; UI en `components/sesiones/` (editor) |
| social-training | 5 | 5 | 5 | 5 | 5 | groups/challenges/routes/events/gamification (anidado) |
| train-link | 6 | 6 | 6 | 6 | 6 | network/proposals/contracts/payments/reviews/config (anidado) |
| user-profile | 0*** | 1 | 1 | 1 | 1 | update perfil (consumido por settings/profile) |

\* `mocks:1` = un único `handlers.ts` con todos los endpoints del feature (no un fichero por
endpoint). \** auth no tiene tests de contrato porque su strict está pendiente (Fase 3, Pedro).
\*** `screens:0` = la UI vive en `components/` legacy o la consume otro feature; la capa de
datos sí está completa.

**⚠️ Render-source caveat:** algunas pantallas (calendar, sessions, seasons, performance)
renderizan de un store/mock local (`lib/data/calendar-store`, `planning-store`,
`performance-mocks` — 6 ficheros) y cablean su query hook como **capa API-ready** (estado de
sync), no como fuente del render. El contrato+mock es la **spec ejecutable** que el backend
implementará; el swap store→contrato requiere enriquecer el contrato (ver TV-699/TV-705).

---

## 3. Dónde vive cada cosa (mapa de paths)

```
app/globals.css → @theme { --color-* --text-* --radius-* --shadow-* --font-* … }   ← TOKENS (SSoT)
app/(app)/<ruta>/page.tsx                         ← renderiza el <Container/> (o redirect)
features/<feature>/                               ← feature plano
  api/contracts/<endpoint>.contract.ts            ← Zod request+response (.strict()) + fn apiClient
  api/contracts/index.ts                          ← barrel
  api/mocks/<endpoint>.handlers.ts + fixtures/    ← MSW (la spec ejecutable)
  api/mocks/index.ts                              ← export const <feature>Handlers = [...]
  api/queries/use-<thing>.ts + index.ts           ← TanStack useQuery/useMutation
  components/<screen>-view-props.ts               ← contrato visual (guard B10)
  components/<screen>-view.tsx                     ← visual PURO (guard B8) — superficie de diseño
  components/<screen>-container.tsx                ← lógica: cablea query + estado → renderiza view
  index.ts                                        ← barrel: re-exporta contracts+queries+containers (SIN msw)
features/<feature-multi-pantalla>/<screen>/…      ← anidado por pantalla (planning, monitoring, business…)
  index.ts (barrel del feature) + mocks.ts (agrega handlers de las pantallas)
lib/api/mocks/browser.ts                          ← worker MSW: importa los <feature>Handlers + spread en APP_HANDLERS
lib/api/client.ts                                 ← apiClient (ky); prefija NEXT_PUBLIC_API_BASE_URL (/api/v1)
shared/ui/                                        ← primitivas (Button, Card, Pill, Input, Text…)
shared/analytics/events.ts                        ← SSoT de eventIds (cada Button declara uno)
scripts/audit-theme-tokens.mjs                    ← tokens:audit (prohíbe hex + literales de escala)
scripts/audit-boundaries.mjs                      ← boundaries:audit (B1/B4/B8/B9/B10)
scripts/codemod-{typescale,radius,spacing,tracking-leading}.mjs  ← migradores literal→token
```

---

## 4. 🔴 REGLA DE ORO — añadir algo nuevo

### 4.A — Endpoint nuevo (toda llamada a red)
**NUNCA** añadas un `fetch`/`apiClient` suelto. Siempre:

1. **Contrato** `features/<f>/api/contracts/<endpoint>.contract.ts`:
   - Zod **request** + **response**, `.strict()`, **camelCase** (salvo underscore semántico).
   - Fn tipada: `apiClient.<verb>('<path-relativo>', …).json()` → `Schema.parse(...)`. Path SIN
     `/api/v1` (lo añade apiClient). Ej. `apiClient.get('activities/calendar')`.
   - Verifica la **verdad del backend** (lee `../../backend/src/Apps/**`, SOLO LECTURA) o marca
     en cabecera **`FRONTEND-FIRST`** si el backend aún no lo expone (el contrato+mock es la spec).
2. **Mock** `features/<f>/api/mocks/<endpoint>.handlers.ts` + `fixtures/*.json`:
   - `http.<verb>(\`${API}/<mismo-path>\`, …)` devolviendo un fixture que **valida** el response
     schema. `const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api'`. **El path del mock ==
     el de la fn.** Sin claves meta en el fixture (rompen `.strict()`); si las hay, `stripMeta()`.
   - Exporta en el barrel `<feature>Handlers`. **Feature nuevo** → crea `mocks.ts` aggregator y
     **añádelo a `lib/api/mocks/browser.ts`** (import + `...<feature>Handlers` en APP_HANDLERS).
3. **Query hook** `features/<f>/api/queries/use-<thing>.ts`: `useQuery`/`useMutation` envolviendo
   la fn. Barrel + export en el `index.ts` del feature.
4. **Test de contrato** `<endpoint>.contract.test.ts`: el fixture parsea (golden) + `.strict()`
   rechaza clave extra + request válido/ inválido.
5. **Verifica:** `npx tsc --noEmit` (0) · `node scripts/audit-boundaries.mjs --scope=new` ·
   `npx vitest run features/<f>`.

### 4.B — Pantalla nueva (UI)
1. Sus **endpoint(s)** como en §4.A.
2. **`<screen>-view-props.ts`** — props + handlers (el contrato visual). Marcador
   `// figma-frame: <id>` arriba (activa el guard B10).
3. **`<screen>-view.tsx`** — visual **PURO**: solo primitivas `@/shared/ui` + tokens. **NO** importa
   `api/` (guard B8; `import type` sí). **Cero** hex / `text-[Npx]` / `<button>`/`<input>` raw.
   Cada `<Button>` lleva un **`eventId`** registrado.
4. **`<screen>-container.tsx`** — `'use client'`: cablea query/mutations + estado, renderiza el view.
   Sin cross-feature imports (B1): si necesitas datos de otro feature, léelos del cache por su
   queryKey (no importes su feature).
5. **eventIds** — regístralos en `shared/analytics/events.ts` (`'<domain>.<feature>.<action>'`).
6. **`page.tsx`** → `return <XContainer/>` (o `redirect(ROUTES…)` si es índice). Sin literales de
   ruta (B9): usa `ROUTES` de `lib/routes/gen.ts`.
7. **Verifica:** `npm run audit:all` + `npm run build`.

---

## 5. Procedimiento de import v2 desde Figma

### Prerrequisitos (alinear ANTES del export)
- **Mapeo frame → view.** Cada `*-view.tsx` lleva `// figma-frame: <id>`. Hoy usan los códigos
  de los mockups de Martí (`R007`, `R021`…). Hay que ligarlos al **node ID real del Figma de
  Laurent** en `docs/registry.json` (o que Laurent nombre sus frames con esos códigos).
- **Decisión de theme:** v2 como **theme nuevo aplicable** (vía `applyTheme`, como los 19 brand
  themes) → reversible + A/B v1↔v2. (Alternativa: sobreescribir `@theme`, irreversible.)
- Figma: fileKey del proyecto TrainingView en memoria; Figma MCP conectado (`get_variable_defs`,
  `get_design_context`). Lee primero la skill `/figma-use`.

### Capa 1 — Estilo global (tokens)
1. `get_variable_defs` del Figma de Laurent → extrae color / tipo / radio / espaciado / sombra.
2. Mapea a los tokens del `@theme` (mismos nombres: `--color-*`, `--text-*`, `--radius-*`,
   `--shadow-*`). Escríbelos como **theme v2** (o sobre `@theme` si se decidió así).
3. Verifica: `npm run tokens:audit` + `npm run build`, y **visual** (`npm run dev`). Toda la app
   reskinea sin tocar markup.

### Capa 2 — Pantallas (views), por frame
Por cada pantalla (split-on-export, ver `docs/DESIGN_IMPORT_GUIDE.md`):
1. `get_design_context(<node>)` del frame de Laurent.
2. **Reescribe solo el `*-view.tsx`** fiel al diseño: primitivas `@/shared/ui` + tokens, contra
   las **`view-props` estables**. NO toques contrato/container/mock/query/test.
3. Si el diseño exige **datos nuevos** → extiende las `view-props` (cambio explícito) y el
   container los rellena (y, si es red nueva, aplica §4.A).
4. Verifica por pantalla: `npm run audit:all` + `npm run build` + visual.

### Qué SOBREVIVE al import (no se toca)
`api/contracts` · `api/mocks` · `api/queries` · `*-container.tsx` · `*-view-props.ts` · tests ·
rutas · analytics · stores de `lib/data`. Solo cambian **tokens** + **`*-view.tsx`**.

---

## 6. Comandos

```bash
# Verificación (desde apps/app)
npm run audit:all          # routes:gen + sitemap + tokens + boundaries + typecheck + lint
npm run tokens:audit       # cero hex + cero literales de escala (text/radius/tracking/leading)
npm run boundaries:audit   # B1 cross-feature · B4 raw button/input · B8 view-no-api · B9 path · B10 view-props
npx tsc --noEmit           # typecheck
npx vitest run             # tests
npm run build              # (desde frontend/) build de producción

# Codemods literal → token (idempotentes, soportan --dry y paths)
node scripts/codemod-typescale.mjs        [--dry] <paths>   # text-[Npx]  → text-*
node scripts/codemod-radius.mjs           [--dry] <paths>   # rounded-[Npx] → rounded-*
node scripts/codemod-spacing.mjs          [--dry] <paths>   # <prop>-[Npx] → escala (lossless)
node scripts/codemod-tracking-leading.mjs [--dry] <paths>   # tracking/leading-[*] → escala
```

---

## 7. Guards (lo que CI bloquea / avisa)

| Regla | Qué | Severidad |
|---|---|---|
| tokens: hex / bg-white / gradients navy | color hardcoded | ERROR |
| tokens: `tv-no-arbitrary-{text-size,radius,tracking,leading}` | literal de escala | WARNING |
| B1 | import cross-feature (feature A → feature B) | ERROR |
| B4/B5 | `<button>`/`<input>` raw (usa primitivas) | ERROR |
| B8 | `*-view.tsx` importa de `api/` (runtime) | ERROR |
| B9 | literal de ruta en código (usa `ROUTES`) | ERROR |
| B10 | view con `// figma-frame:` sin `*-view-props.ts` propio | ERROR |
| Button | `eventId` obligatorio (typed union de `events.ts`) | typecheck |

---

## 8. Pendientes / coordinación (no olvidar)
- **auth Fase 3** (login/register/sso/2fa/_shared a `.strict()`): toca login en prod + señalización
  2FA → **Pedro (TV-705)**. No tocar unilateralmente.
- **Backend implementa los FRONTEND-FIRST** contra los contratos: **TV-699** (planning/performance)
  + **TV-705** (profile enrich, sessions shape, 2FA, coupons…).
- **Render-source swap** (calendar/sessions/seasons/performance: store local → contrato) cuando el
  backend enriquezca esos contratos.
- **Off-scale**: 15 espaciados arbitrarios (72/120/144px…) y las `h-/w-[Npx]` (dimensiones de
  layout, no skin) se dejan a propósito.

---

## 9. Referencias
- `docs/DESIGN_IMPORT_GUIDE.md` — protocolo split-on-export paso a paso (qué tocar / qué no).
- `shared/design/DESIGN.md` — contrato del design system (tokens, primitivas, motion, a11y).
- `docs/TYPE_SCALE.md` — escala tipográfica + buckets + cómo reskinear.
- `shared/analytics/ANALYTICS.md` — taxonomía de eventos.
- `docs/audits/CONTRACT_AUDIT_2026-06-03.md` — endurecimiento strict de contratos.
- `CLAUDE.md` §10 — split view/container + vertical slicing + anidado por pantalla.
