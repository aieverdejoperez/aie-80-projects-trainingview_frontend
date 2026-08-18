# Guía de importación de diseño · Frontend TrainingView

> **Idioma del documento.** Esta guía se mantiene en español. Cualquier actualización o regeneración debe seguir manteniendo el español. Solo los identificadores técnicos, comandos, paths y nombres propios de tecnologías quedan en inglés.

> **Audiencia.** Este documento es **referencia obligatoria** para cualquier asistente de IA (Claude Code, Codex CLI, Cursor, Aider, …) o ingeniero humano que vaya a **importar un diseño nuevo** al frontend desde:
>
> - Figma (vía MCP de Figma o capturas)
> - HTML/CSS crudo (drop en `html-to-trainingview/_inbox/`)
> - Re-export de un componente externo
> - Cualquier otra fuente visual
>
> Léela **antes** de tocar código. Las reglas son no negociables y los scripts del repo las bloquean en pre-push.

---

## 1. Propósito

Este frontend tiene una arquitectura específica diseñada para que el código sobreviva a **rediseños frecuentes** sin perder datos, contratos ni tests. La intuición es:

- **El diseño cambia mucho** (Figma se re-exporta, marca evoluciona, paleta se ajusta).
- **Los datos y la lógica cambian poco** (contratos HTTP estables, queries con cache, validaciones Zod).

Por eso separamos físicamente las dos capas. Importar un diseño nuevo **debe tocar solo la capa visual**. Si tocas la capa de datos, lo más probable es que estés haciendo algo mal.

---

## 2. Mapa rápido del repo (lo que tienes que conocer)

```text
frontend/
├── app/                                Next.js App Router. Solo orquestadores de ruta.
│   ├── (app)/                          Producto atletas + coaches (auth required)
│   ├── (auth)/                         Login, registro, recovery, 2FA
│   ├── (auth-admin)/                   Backoffice interno TrainingView
│   ├── (landing)/                      Páginas públicas marketing
│   ├── (onboarding)/                   Wizard atleta post-registro
│   ├── globals.css                     @theme + 44 tokens CSS (fuente única)
│   └── loading.tsx                     Streaming fallback root
│
├── features/                           ⭐ Módulos por bounded-context (canónico)
│   └── <feature>/
│       ├── api/                        ❌ NO TOCAR sin entender impacto
│       │   ├── contracts/              Esquemas Zod + funciones tipadas
│       │   ├── mocks/                  Handlers MSW + fixtures
│       │   └── queries/                Hooks TanStack (queries + mutations)
│       ├── components/                 ✅ Tocar aquí los rediseños
│       │   ├── <screen>-view.tsx       Visual puro — props in / events out
│       │   └── <screen>-container.tsx  State + hooks + side effects
│       ├── pages/<screen>-page.tsx     Composición a nivel de ruta
│       ├── store.ts                    Zustand local de la feature
│       └── index.ts                    Barrel público
│
├── shared/                             ⭐ Cross-feature
│   ├── design/
│   │   ├── tokens/                     TS tokens no-CSS (motion, spacing, z-index, …)
│   │   └── DESIGN.md                   Contrato visual completo (leer si no lo conoces)
│   ├── ui/
│   │   ├── primitives/                 Button, Input, Card, Text, Spinner, Label, Alert, …
│   │   └── composites/                 FormField, PasswordField, …
│   ├── analytics/
│   │   ├── events.ts                   Registro tipado de eventIds
│   │   └── ANALYTICS.md                Taxonomía de eventos
│   ├── forms/use-typed-form.ts         ⚠️ ÚNICA entrada permitida a react-hook-form
│   └── utils/cn.ts                     clsx + tailwind-merge
│
├── components/                         ⏳ Legacy — migrándose a features/ + shared/ui/
├── lib/                                ⏳ Legacy — igual
└── html-to-trainingview/               Airlock para HTML crudo a adaptar
```

---

## 3. Capas y responsabilidades (qué vive en cada sitio)

### 3.1 Capa de tokens — `app/globals.css` + `shared/design/tokens/`

**Qué contiene:** las variables CSS del tema (`--color-*`, `--text-*`, `--radius-*`, `--shadow-*`, `--font-*`, `--space-*`, `--size-*`, `--color-on-*`, `--motion-*`, `--z-*`) declaradas dentro de `@theme` en `globals.css` + `brand-tokens.css` (rol/medida). Más tokens TS no-CSS en `shared/design/tokens/`. **Un solo set canónico** — ver §12 para el sistema completo y los valores en runtime (`themes.ts`).

**Qué NO toques al importar un diseño:**

- Los nombres de las variables. Si Figma trae un valor que no encaja con ningún token, **añádelo** a `globals.css @theme` (color base) o `brand-tokens.css` (rol/medida), documentándolo. Nunca uses hex literales ni `text-white` en componentes.
- `lib/theme/themes.ts` salvo que el import sea un **cambio de marca global** (ahí se edita `TV_THEMES[0]`, no las pantallas — ver §12.3).

**Qué SÍ puedes hacer:**

- Consumir tokens vía `var(--color-primary)`, `var(--radius-md)`, etc. directamente en JSX/CSS.
- Si Figma define una variable nueva (ej. `--color-warning-bg`), añadirla a `globals.css @theme` en el mismo PR — pero documentándolo en el commit.

### 3.2 Capa de primitivas — `shared/ui/primitives/` + `shared/ui/composites/`

**Qué contiene:** Componentes UI atómicos que cualquier feature reutiliza:

- **Primitivas atómicas:** `Button`, `Input`, `Checkbox`, `Label`, `Text`, `Card`, `Spinner`, `Alert`, `OtpInput`, `SocialButton`, …
- **Composites:** `FormField`, `PasswordField` (combinaciones canónicas que también se reutilizan).

**Regla crítica:**

- **Nunca uses `<button>`, `<input>` ni `<form>` HTML raw** en componentes feature o page. SIEMPRE primitiva de `@/shared/ui`. El script `audit:boundaries` (regla B4/B5) bloquea cualquier PR que viole esto.
- Si el diseño Figma requiere un Button con variante visual nueva, **extiende la primitiva** (`variant: 'ghost' | 'danger' | …`) — no crees un componente paralelo en la feature.

**Qué SÍ puedes hacer al importar un diseño:**

- Crear una primitiva nueva en `shared/ui/primitives/<name>.tsx` si el componente se va a reutilizar en ≥3 features. Si solo se usa en una pantalla, déjalo como sub-componente dentro de la feature.
- Editar la API de una primitiva existente (añadir `variant`, `size`, `tone`) — pero los cambios deben ser aditivos (no breaking) y actualizar los tests de la primitiva.

### 3.3 Capa de feature — `features/<feature>/components/<screen>-view.tsx`

**Qué contiene:** El JSX puro de cada pantalla. Solo:

- Recibe `props` (datos + handlers).
- Renderiza primitivas de `@/shared/ui`.
- Usa tokens vía clases Tailwind o `var(--*)`.
- Maneja UI state local (qué tab está activa, qué dropdown está abierto, etc.).

**Qué NO contiene (regla B8, bloqueada en pre-push):**

- **NO importa de `../api/`**. Ni contratos, ni mocks, ni queries. Cero.
- **NO llama `fetch` ni `ky` ni nada de red**. Si necesita datos, los recibe por props del container.
- **NO toca cookies, localStorage, ni nada de browser global**. Eso vive en el container o en hooks dedicados.

**Por qué:** un re-export de Figma o un rediseño completo de la pantalla puede regenerar `<screen>-view.tsx` desde cero sin perder nada de la lógica de datos. El container, las queries, los contracts y los tests sobreviven.

### 3.4 Capa container — `features/<feature>/components/<screen>-container.tsx`

**Qué contiene:**

- `useState`, `useEffect` para state local.
- Hooks de TanStack (`useLoginMutation`, `useMeProfileQuery`, …) desde `../api/queries`.
- Side effects: redirects, analytics tracks, query invalidation, toasts.
- Mapping errores backend → mensajes UI.
- Renderiza `<View />` pasando todos los props necesarios.

**Qué NO contiene:**

- Layout ni estilos. Solo wiring. Si tienes JSX más complejo que `<View ...props />`, está mal.
- Tipos visuales (variantes, tamaños). Esos los define el view.

### 3.5 Capa de datos — `features/<feature>/api/`

**⚠️ Solo se toca aquí si el cambio incluye un endpoint nuevo o modificación de schema. NUNCA al importar un diseño.**

```
api/
├── contracts/<endpoint>.contract.ts    Esquema Zod request + response + función tipada
├── mocks/<endpoint>.handlers.ts        Handler MSW + fixtures
└── queries/use-<thing>.ts              Hook TanStack que llama al contract
```

Si un diseño nuevo pide un dato que no existe en el backend:

1. **Primero confirma con el equipo backend** que el endpoint vendrá.
2. Crea el contract Zod con el path real (sin el prefijo `/api/v1`, lo añade `apiClient`).
3. Crea handler MSW con fixture realista.
4. Crea hook TanStack.
5. **Después** consume el hook desde el container.

### 3.6 Capa de ruta — `app/<group>/<route>/page.tsx`

**Qué contiene:** Orquestador delgado de ruta. Mínimo posible:

```tsx
import { LoginPage } from '@/features/auth';

export const metadata = { title: 'Iniciar sesión · TrainingView' };

export default function Page() {
  return <LoginPage />;
}
```

**Qué NO toques al importar diseño:**

- Estructura de carpetas en `app/`. La routing es decisión de producto, no de diseño.
- Middleware (`middleware.ts`). Solo auth/admin/SSO. No es para diseño.
- Layout files (`layout.tsx`) salvo que el rediseño tope explícitamente el shell global.

---

## 4. Workflow paso a paso para importar un diseño

### Paso 0 · Identificar la fuente

| Fuente | Acción |
|---|---|
| URL Figma | Pide al asistente: *"importa el frame X del fileKey `YYxnM1ZL3VM9VXW3c0NPYj`, nodo Y, a feature Z"*. El asistente usa MCP de Figma para extraer tokens + estructura. |
| Drop HTML/CSS | Mueve el archivo a `html-to-trainingview/_inbox/`. Pide al asistente: *"adapta el HTML de `<archivo>` a feature Z"*. El asistente tokeniza y aplica primitivas. Tras procesar, mueve a `_processed/`. |
| Captura de pantalla | Solo si no hay Figma ni HTML. Menos preciso — confirma siempre con el diseñador. |

### Paso 1 · Identificar la feature destino

Pregúntate: ¿esta pantalla pertenece a un bounded context existente?

- Login/registro/recovery → `features/auth/`
- Perfil/settings → `features/account/`
- Backoffice interno → `features/admin/`
- Calendario/planning → `features/r013/` (renombrando a `features/planning/` cuando se haga)
- SIKU AI → `features/r012-siku/`
- Onboarding wizard → `features/onboarding/`

Si **no existe la feature**, créala con el layout estándar (ver §5 de [`CONTRIBUTING.md`](../CONTRIBUTING.md)).

### Paso 2 · Crear o editar `<screen>-view.tsx`

```tsx
'use client';

import { Button, Input, Card, Text } from '@/shared/ui';
import { FormField } from '@/shared/ui/composites';

export interface MyScreenViewProps {
  // Datos visualizados
  user: { name: string; email: string };
  // Estado UI
  isLoading: boolean;
  errorMessage?: string;
  // Handlers
  onSubmit: (data: MyFormData) => void;
  onCancel: () => void;
}

export function MyScreenView(props: MyScreenViewProps) {
  // Solo JSX. Cero lógica de datos. Cero hooks de TanStack.
  return (
    <Card>
      <Text variant="display">Hola {props.user.name}</Text>
      {/* ... */}
    </Card>
  );
}
```

Reglas durante el JSX:

- Componer desde primitivas `@/shared/ui`.
- Tokens vía Tailwind (`bg-[color:var(--color-surface)]`, `rounded-lg`, etc.) o `style={{ color: 'var(--color-text)' }}` para casos puntuales.
- Cada `<Button>` necesita `eventId` registrado en `shared/analytics/events.ts`.
- Cada input necesita `id` + `label` o `aria-label` para accesibilidad.

### Paso 3 · Crear o editar `<screen>-container.tsx`

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { useMeProfileQuery, useUpdateProfileMutation } from '../api/queries';
import { MyScreenView } from './my-screen-view';

export function MyScreenContainer() {
  const router = useRouter();
  const { data: user, isLoading } = useMeProfileQuery();
  const mutation = useUpdateProfileMutation();

  // Mapping de errores backend → UI
  const errorMessage = mutation.error?.message;

  return (
    <MyScreenView
      user={user ?? { name: '', email: '' }}
      isLoading={isLoading}
      errorMessage={errorMessage}
      onSubmit={(data) => mutation.mutate(data, { onSuccess: () => router.push('/inicio') })}
      onCancel={() => router.back()}
    />
  );
}
```

### Paso 4 · Test del view

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MyScreenView } from './my-screen-view';

describe('MyScreenView', () => {
  it('muestra el nombre del usuario', () => {
    render(
      <MyScreenView
        user={{ name: 'Carles', email: 'c@x.com' }}
        isLoading={false}
        onSubmit={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByText(/Hola Carles/)).toBeInTheDocument();
  });
});
```

Los tests del view **NUNCA** usan MSW, ni real network, ni TanStack mock. Solo props directos. Eso es lo que hace que sobrevivan a rediseños.

### Paso 5 · Cablear la ruta

`app/<group>/<route>/page.tsx`:

```tsx
import { MyScreenContainer } from '@/features/<feature>/components/my-screen-container';

export const metadata = { title: 'Mi pantalla · TrainingView' };

export default function Page() {
  return <MyScreenContainer />;
}
```

O preferiblemente, exporta una `Page` desde la feature y consume el barrel:

```tsx
import { MyScreenPage } from '@/features/<feature>';
```

### Paso 6 · Verificación local antes de commit

```bash
npm run audit:all     # tokens + boundaries + typecheck + lint
npm run test          # vitest unit
npm run dev           # smoke visual en localhost:3100
```

Si el diseño es pesado (gráficos, calendar grid, drag&drop, editor de texto), considerar **dynamic import** (ver §6).

### Paso 7 · Commit + PR

- Branch: `task/TV-NNN_<slug>` si hay ticket Jira. Si es meta-doctrina sin ticket (raro en imports de diseño), `docs/<slug>`.
- Commit subject según handbook: `feat: (TV-NNN) implementar pantalla X` o `frontend: rediseñar pantalla X`.
- Body en español, citando frame Figma y decisiones de mapeo.

---

## 4-bis. Protocolo de re-import (view/container con contrato estable)

> ⭐ **Esta es la doctrina canónica de import desde 2026-06-04 (`split-on-export`).** El diseño se re-exporta a menudo; el objetivo es que **importar/re-importar un frame nunca rompa nada** y que un re-export de un frame ya existente **reconecte los endpoints automáticamente**. El export es la **IA leyendo Figma vía MCP** y generando código (no un plugin mecánico). La IA es responsable de preservar el contrato.
>
> El §4 anterior describe los pasos genéricos de import; esta sección los formaliza en la estructura **re-import-safe** de 3 piezas con contrato en archivo propio. Cuando el §4 (paso 2) muestra `MyScreenViewProps` **inline en el view**, considéralo legacy: el contrato va en su **archivo propio** `<screen>-view-props.ts` (ver abajo). Lo enforce el guard **B10**.

### (a) Estructura canónica de una pantalla

Naming **plano** (`hyphen-style`) en `features/<feature>/components/`. Sin subcarpetas por pantalla (churn sin retorno). Lo único nuevo respecto al patrón clásico es **separar el contrato a su propio archivo**:

```text
features/<feature>/components/
  <screen>-view-props.ts   ← CONTRATO (interface <Screen>ViewProps). Archivo propio. El re-import NO lo sobrescribe.
  <screen>-view.tsx        ← visual regenerable. Lleva `// figma-frame: R0XX.C0YY`. Solo JSX + tokens + @/shared/ui. Importa el contrato de ./<screen>-view-props.
  <screen>-container.tsx   ← datos (queries/mutations/state). Renderiza <ScreenView/>. NUNCA lo toca el re-import.
  <screen>-view.test.tsx   ← test por comportamiento (props mock), no DOM.
```

El marcador `// figma-frame:` es el **opt-in del guard B10**; sin las 3 piezas (`-view-props.ts` + `-view.tsx` + `-container.tsx`), CI bloquea (página única monolítica = imposible). El marcador es opt-in: una pantalla legacy sin marcador no se enforce todavía (sale del allowlist al migrarse).

### (b) Algoritmo de re-import (6 pasos que sigue la IA)

1. **Identificar el frame** (ID `R0XX.C0YY`) y buscarlo en `docs/registry.json` (campo `code`).
2. **Si es NUEVO:** crear las piezas desde la plantilla (ver (c)); definir el contrato con los datos visibles en el diseño; wira el container a `api/queries/` (o `placeholder + mock + TODO` si el endpoint no existe); registrar el bloque `code` en el registry; añadir mock MSW; test de comportamiento.
3. **Si YA EXISTE:** leer `<screen>-view-props.ts` + `<screen>-container.tsx` **ANTES de tocar nada**. Regenerar **SOLO** `<screen>-view.tsx` consumiendo el contrato existente.
   - Datos que ya están en el contrato → **se reconectan solos** (el container no se toca).
   - Datos nuevos en el diseño → **añadir prop OPCIONAL** al contrato (diff revisable) + `TODO + placeholder` en el container, **sin tocar `api/`**.
   - Datos que el contrato tiene pero el diseño ya no usa → marcar `@deprecated`, **no borrar**.
4. **NUNCA** escribir en `api/` (contracts/mocks/queries) durante un re-import.
5. **Verificar:** `npm run typecheck` + `npm run test` + `npm run audit:all` (incluye el guard **B10**) + `npm run registry:validate`.
6. **Reportar:** props añadidas / deprecadas + TODOs de endpoint pendientes.

### (c) Plantilla copy-paste (5 archivos)

#### `<screen>-view-props.ts` — el contrato

```ts
// <screen>-view-props.ts — CONTRATO de la pantalla <screen> (frame R0XX.C0YY).
// SSoT de la costura view↔container. El re-import NO sobrescribe este archivo:
// solo puede AÑADIR props (opcionales/con default) vía diff revisable.
// Regla: campos nuevos opcionales; eliminar = deprecar (@deprecated), no borrar.

export interface <Screen>ViewProps {
  // --- datos (in) ---
  readonly title: string;
  readonly loading: boolean;
  readonly errorMessage?: string;
  // --- eventos (out) ---
  readonly onSubmit: () => void;
  // nuevos campos de un re-export entran aquí, opcionales:
  // readonly badgeCount?: number;   // TODO(endpoint): GET /...  (re-import 2026-..-..)
}
```

#### `<screen>-view.tsx` — visual puro (regenerable)

```tsx
'use client';
// figma-frame: R0XX.C0YY   ← marcador de procedencia (la IA lo usa para re-import)
// REGENERABLE por re-import. No añadir lógica de datos, fetch ni hooks de red aquí.
import { Button, Card, Text } from '@/shared/ui';
import type { <Screen>ViewProps } from './<screen>-view-props';

export function <Screen>View(props: <Screen>ViewProps) {
  // Solo JSX + tokens + primitivas. Cero imports de api/.
  return (
    <Card>
      <Text>{props.title}</Text>
      {props.errorMessage ? <Text tone="danger">{props.errorMessage}</Text> : null}
      <Button eventId="<feature>.<screen>.submit" loading={props.loading} onClick={props.onSubmit}>
        Enviar
      </Button>
    </Card>
  );
}
```

#### `<screen>-container.tsx` — datos (estable)

```tsx
'use client';
import { useState } from 'react';
import { use<Thing>Mutation } from '../api/queries';
import { <Screen>View } from './<screen>-view';

export function <Screen>Container() {
  const mutation = use<Thing>Mutation();
  const [/* state */] = useState();
  return (
    <<Screen>View
      title="…"
      loading={mutation.isPending}
      errorMessage={mutation.error?.message}
      onSubmit={() => mutation.mutate(/* … */)}
      // TODO(endpoint): badgeCount — wira GET /... cuando exista. Placeholder:
      // badgeCount={0}
    />
  );
}
```

#### `<screen>-view.test.tsx` — comportamiento, no DOM

```tsx
import { render, screen } from '@testing-library/react';
import { <Screen>View } from './<screen>-view';

it('renderiza y dispara onSubmit', () => {
  const onSubmit = vi.fn();
  render(<<Screen>View title="X" loading={false} onSubmit={onSubmit} />);
  screen.getByRole('button', { name: /enviar/i }).click();
  expect(onSubmit).toHaveBeenCalled();
});
```

#### `pages/<screen>-page.tsx` — solo composición de ruta

```tsx
// pages/<screen>-page.tsx — solo composición de ruta
import { <Screen>Container } from '../components/<screen>-container';
export function <Screen>Page() { return <<Screen>Container />; }
```

### (d) Referencias

- **Decisión completa y razonada:** [`docs/superpowers/specs/2026-06-04-figma-reimport-safe-design.md`](./superpowers/specs/2026-06-04-figma-reimport-safe-design.md) — las 7 invariantes de estabilidad, el guard B10, el bloque `code` del registry y el rollout incremental.
- **Exemplar vivo (compiler-verified):** `features/auth/components/login-*` (`login-view-props.ts` + `login-view.tsx` + `login-container.tsx` + `login-view.test.tsx`). La referencia que el build + tests mantienen honesta.

---

## 5. Reglas no negociables (lo que el linter bloquea)

| Regla | Dónde aplica | Enforcement | Por qué |
|---|---|---|---|
| Solo tokens, cero hex literales | `features/`, `shared/`, `app/`, `components/` | `npm run tokens:audit:full` | Permite cambio de marca global tocando solo `@theme` |
| Sin imports cross-feature | `features/X` no importa de `features/Y` | `boundaries:audit` B1 | Evita acoplamiento entre bounded contexts |
| `app/**` solo importa desde barrels `features/<x>` | No paths internos | `boundaries:audit` B2 | Permite refactorizar la estructura interna de una feature sin romper rutas |
| `shared/**` no importa de `features/` ni `app/` | Primitivas autónomas | `boundaries:audit` B3 | Las primitivas son reutilizables siempre |
| Sin `<button>` / `<input>` raw fuera de primitivas | Toda la app | `boundaries:audit` B4/B5 | Garantiza accesibilidad + estilos consistentes |
| Sin `useForm` directo de `react-hook-form` | Fuera de `shared/forms/use-typed-form.ts` | `boundaries:audit` B6 | Centraliza el manejo de forms y permite añadir telemetría/validación cross-cutting |
| `*-view.tsx` no importa de `api/` | Cualquier view | `boundaries:audit` B8 | View se puede regenerar desde Figma sin perder lógica |
| `<screen>-view.tsx` con marcador `// figma-frame:` exige `<screen>-view-props.ts` + `<screen>-container.tsx` y que el view importe `from './<screen>-view-props'` | Pantallas con el marcador opt-in | `boundaries:audit` B10 | Garantiza el split re-import-safe: contrato en archivo propio, nunca página monolítica (ver §4-bis) |
| Cada `<Button>` declara `eventId: EventId` | Toda la app | TypeScript | Analytics obligatorio en interacciones |

**Si el linter te bloquea, NO lo bypasses con `// biome-ignore` ni `--no-verify`.** Pregunta antes — probablemente el diseño está pidiendo algo que viola la doctrina y hay una alternativa correcta.

### 5.1 Reglas de maqueta (no auto-verificadas, pero OBLIGATORIAS al importar)

El linter no las bloquea, pero son vinculantes — verifícalas a mano (y con build) al importar/maquetar:

- ⭐ **TODO responsive — cero overflow horizontal (320px → 1920px).** El Figma viene a ancho fijo (1280px), pero el código NO se maqueta a ancho fijo. Reglas:
  - Contenedores: NUNCA `w-[Npx]` fijo → usar `w-full max-w-[Npx]` (+ `mx-auto` si centrado). Encoge en pantallas pequeñas, tope en grandes.
  - Filas de tarjetas/columnas: NUNCA anchos fijos en una fila flex → grid responsive (`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-N`) o `flex-wrap`; tarjetas `w-full`/`flex-1 min-w-0`.
  - Padding horizontal: `px-6 md:px-12 lg:px-20` (no `px-20`/`px-80` fijo).
  - Imágenes/mockups: `max-w-full h-auto`. Alturas: `min-h-[…]` si el contenido crece en móvil (no `h-[…]` que corta).
  - Guard global: `overflow-x: clip` en `html,body` (red de seguridad — NO sustituye la maqueta responsive).
  - Comprobar en build + mentalmente a 375px / 768px / 1280px. Nunca debe aparecer scroll horizontal.
- ⭐ **Auth split-hero — móvil: solo el LOGO.** En el split-hero de auth, en pantallas `<lg` se muestra **ÚNICAMENTE el logo** (`BrandLockup` / `BrandBadge`). El panel de marca (eyebrow/`Pill` + titular hero con `--text-display-hero-*` + `AccentLine` + lead/sub) **DEBE ir en un bloque `<div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">`** (`hidden … lg:flex` = oculto en móvil, flex en desktop). El logo va **suelto y SIEMPRE visible**, fuera de ese bloque. Los exports de Figma traen el hero **completo visible** → al re-importar/regenerar una pantalla de auth, **re-aplicar SIEMPRE el `hidden lg:flex`** al bloque de marca y sacar el logo fuera. Exemplar vivo: [`features/auth/components/login-view.tsx`](../features/auth/components/login-view.tsx) (~L116-137). Idealmente la pantalla usa el shell canónico `AuthSplitShell`, que ya encapsula este comportamiento (ver [`CANONICAL_COMPONENTS.md`](./CANONICAL_COMPONENTS.md)).
- ⭐ **Header/footer persistentes + SEO/GEO.** El header y el footer van en el **layout del grupo de ruta** (`app/(landing)/layout.tsx`, `app/(app)/layout.tsx` con AppShell), NO en cada `page.tsx`. Así NO se re-renderizan al navegar (gasto inútil) y el contenido va dentro de un `<main>` dinámico. Para que Google/IA lean la landing: SSR (server components), landmarks semánticos (`<header>`/`<main>`/`<footer>`), `<html lang>` correcto, metadata por página. Cada página devuelve solo su contenido (sin su propio header/footer/main).
- ⭐ **Router Cache — no re-pedir lo ya visto.** `next.config.mjs` → `experimental.staleTimes` (dynamic 180s / static 300s): revisitar una ruta ya vista usa caché de cliente, no toca el servidor ni re-muestra skeleton. No bajar a 0.
- ⭐ **Extracción inteligente — el Figma está generado por AI, NO se copia tal cual.** `get_design_context` (código generado por Figma) da los **valores exactos de layout/spacing/copy** — úsalo para ESO (mejor que screenshot, que solo da el gestalt). `get_screenshot` para ver. PERO los **colores, tipografía y radios SIEMPRE pasan por tokens de marca** — nunca se pega un hex crudo del Figma. El diseño viene de una AI y tiene **drift**: colores off-brand (p.ej. un **oliva `#7d9f00`** donde semánticamente debería ir el **verde de marca** lime), valores sueltos, tipos no canónicos. **Interpretar y normalizar**: si un color no casa con la marca, es un error del generador → usar el **token de marca** que corresponde (el principal/accent), NO copiar el hex ni crear un token nuevo. Toda la web tokenizada y con **un único branding coherente** — pantallas parecidas entre sí, no perder la marca. `get_variable_defs` solo ayuda si el diseño usa variables nombradas (la AI casi nunca lo hace → fills crudos). Resumen: **estructura del Figma, estilo de los tokens.**

---

## 6. Cuándo aplicar dynamic imports

Aplicar `next/dynamic` a componentes que cumplan **al menos una** de estas condiciones:

1. **Renderiza solo tras user action** (modal, drawer, dialog, popover complejo): conditional render + `dynamic()`.
2. **Es una de varias variantes con un default claro** (vistas calendario: week por defecto, otras lazy).
3. **Componente top-level de página > 500 LOC con dependencias pesadas** (charts, drag&drop, editor): `dynamic()` con `loading` spinner.
4. **`'use client'` componente que no necesita SSR para SEO** (calendar, dashboard interno, admin): puede usar `ssr: false`. Si el page.tsx es Server Component, el `ssr: false` falla — extraer wrapper client.

Ejemplo correcto (calendar):

```tsx
const NewSessionModal = dynamic(
  () => import('./new-session-modal').then((m) => ({ default: m.NewSessionModal })),
  { ssr: false },
);

// En el JSX, conditional render:
{creatorOpen && <NewSessionModal onClose={() => setCreatorOpen(false)} />}
```

**No abuses de `dynamic`** en componentes ligeros (< 5 KB) — el wrapper añade overhead que supera el ahorro.

---

## 7. Mapping rápido Figma → primitiva existente

> ⭐ **REGLA "reuse-first" (antes de mapear nada):** consulta el **[registro de
> componentes canónicos](./CANONICAL_COMPONENTS.md)**. Si el elemento ya tiene
> componente bendecido (logo → `BrandLogo`, shell de auth → `AuthSplitShell`,
> shell app → `AppShell`, selector idioma → `LocaleSwitcher`, primitivas…) →
> **reúsalo/adáptalo, NUNCA crees una copia paralela.** Forkar componentes
> "parecidos" es lo que produjo logos distintos, splits de auth descuadrados y
> logos sin enlace a inicio. Un re-export regenera solo el `*-view.tsx` consumiendo
> esos canónicos; no toca `api/` (mocks/contratos).

| Componente Figma típico | Primitiva en `@/shared/ui` |
|---|---|
| Botón primario / secundario / ghost | `<Button variant="primary"\|"secondary"\|"ghost">` |
| Input texto / email / password | `<Input type="text"\|"email"\|"password">` |
| Checkbox | `<Checkbox>` |
| Campo de formulario (label + input + error + help) | `<FormField label="..." error="...">` (composite) |
| Tarjeta / sección | `<Card>` |
| Texto display / body / caption | `<Text variant="display"\|"body"\|"caption">` |
| Loader / spinner | `<Spinner size="sm"\|"md"\|"lg">` |
| Alerta / notification inline | `<Alert tone="success"\|"warning"\|"danger"\|"info">` |
| Etiqueta / chip | `<Label>` |
| Input OTP (códigos verificación) | `<OtpInput length={6}>` |
| Botón social (Google/Apple/Email) | `<SocialButton provider="google">` |

Si el Figma trae un componente nuevo sin equivalente, **propón añadirlo a `shared/ui/primitives/` antes de inlinear el componente en la feature**. Reutilización > duplicación.

---

## 8. Antipatterns frecuentes (errores comunes que NO debes cometer)

- ❌ Pegar HTML/CSS de Figma export directo en una page.tsx sin tokenizar.
- ❌ Importar `react-hook-form` directamente (usa `useTypedForm`).
- ❌ Crear un `<button className="bg-blue-500 ...">` en vez de `<Button>`.
- ❌ Hardcodear `#0d9488` en un componente. Usa `var(--color-training)`.
- ❌ Hacer `fetch('/api/users/me')` desde un view. Crea contract + query.
- ❌ Importar de `@/features/admin` desde `features/account`. Cross-feature prohibido.
- ❌ Duplicar un componente en dos features porque "el diseño es ligeramente diferente". Extrae primitiva común con props de variante.
- ❌ Montar un shell/logo/header propio en una pantalla cuando ya existe el canónico (ver [`CANONICAL_COMPONENTS.md`](./CANONICAL_COMPONENTS.md)). Reusa `AuthSplitShell`, `BrandLogo` (siempre con `<Link>` a inicio), etc. Cuando un elemento ya es correcto en una pantalla, se coge ése — no se crea otro separado.
- ❌ Mover un archivo de `components/` a `features/` sin actualizar imports en toda la app.
- ❌ Añadir un endpoint nuevo en `lib/api/` (legacy). Usa `features/<x>/api/`.
- ❌ Tocar `globals.css @theme` sin documentar el motivo + acordar el nombre del token.
- ❌ Pushear con `--no-verify`. El pre-push es la red de seguridad — si bloquea, hay un motivo.

---

## 9. Verificación pre-PR (checklist)

Antes de abrir un PR de import de diseño, confirma:

- [ ] El `<screen>-view.tsx` no importa nada de `api/`.
- [ ] El `<screen>-view.tsx` no importa nada de otra feature.
- [ ] Todos los colores son tokens (`var(--color-*)`), no hex literales.
- [ ] Todos los botones son `<Button>` con `eventId` registrado.
- [ ] Todos los inputs son primitivas (`<Input>`, `<Checkbox>`, etc.).
- [ ] Si hay forms, usan `useTypedForm` (no `useForm` directo).
- [ ] Tests del view añadidos (props mock, sin MSW).
- [ ] `npm run audit:all` verde.
- [ ] `npm run test` verde.
- [ ] Smoke visual en `npm run dev` confirma que la pantalla renderiza igual que Figma.
- [ ] Si la pantalla es pesada (gráficos, calendar, drag&drop), `next/dynamic` aplicado.
- [ ] Commit body en español, citando frame Figma y decisiones de mapeo.

---

## 10. Referencias internas relacionadas

- [`shared/design/DESIGN.md`](../shared/design/DESIGN.md) — contrato visual completo, tokens detallados.
- [`shared/analytics/ANALYTICS.md`](../shared/analytics/ANALYTICS.md) — taxonomía de eventos analytics.
- [`CONTRIBUTING.md`](../CONTRIBUTING.md) — workflow general de ingeniería + checklist PR.
- [`CLAUDE.md`](../CLAUDE.md) — doctrina frontend completa (SSoT del repo).
- [`html-to-trainingview/README.md`](../html-to-trainingview/README.md) — workflow específico del airlock de HTML.
- [`features/auth/components/login-view.tsx`](../features/auth/components/login-view.tsx) + [`login-view-props.ts`](../features/auth/components/login-view-props.ts) — referencia viva del patrón canónico view/container con contrato en archivo propio (§4-bis).
- [`docs/superpowers/specs/2026-06-04-figma-reimport-safe-design.md`](./superpowers/specs/2026-06-04-figma-reimport-safe-design.md) — spec completa del protocolo re-import (`split-on-export`), invariantes de estabilidad y guard B10.
- Repositorio hermano [`TrainingView/handbook`](https://github.com/TrainingView/handbook) — reglas operativas del equipo (Jira, naming, capabilities AI).
- Repositorio hermano [`TrainingView/skills`](https://github.com/TrainingView/skills) — procedimientos operativos (MCP de Figma, MCP de Jira, …).

---

## 12. Sistema de tokens único + reskin (Figma import → tokens canónicos)

> **Doctrina (el "por qué") vive en el handbook:** [`specs/03-constraints/figma-design-conventions.md`](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/figma-design-conventions.md). Esta sección es la **mecánica** (el "cómo": ficheros, comandos, codemods). Si chocan, gana el handbook.

Desde 2026-06-07 hay **UN solo set de tokens canónicos**. El namespace `--brand-v2-*` se eliminó: sus valores se fusionaron en los tokens canónicos. **No existe ningún token ni nombre con prefijo `v2`/`brand-v2`.**

> ⭐ **REGLA: medir antes de tokenizar — lo ya tokenizado NO se rehace.** Antes de
> "tokenizar" una superficie, COMPRUEBA si ya lo está: `npm run tokens:audit:full`
> (cubre `features/` + `shared/` + legacy `components/`/`app/`). Si sale **sin
> violaciones**, esa superficie YA está tokenizada → **no toques los tokens**, sería
> trabajo redundante. Que el Figma esté bien tokenizado tampoco implica trabajo: es la
> fuente, no una tarea. Lo que sí puede faltar es **maquetar secciones/elementos
> nuevos** del diseño (eso es construir, no re-tokenizar) o **alinear** layout — pero
> los tokens en sí solo se tocan si el audit señala un literal. No re-tokenizar por
> inercia: primero el dato del audit, luego (si hace falta) la acción.

### 12.1 Dónde viven los valores

| Sitio | Rol |
|---|---|
| `lib/theme/themes.ts` (`TV_THEMES[0]`) | **Lever de runtime.** `applyTheme()` inyecta color/tipo/radio/sombra en `:root` desde el tema activo. El tema por defecto = la marca. **Cambio de marca global = editar este tema.** |
| `app/globals.css @theme` | Valores base (fallback SSR) + escala tipográfica (`--text-3xs…7xl`), motion, z-index, colores sport/domain. |
| `app/brand-tokens.css` | Tokens de **rol y medida**: tipografía por uso (`--text-wordmark-*`, `--text-body-*`…), paddings (`--space-*`), tamaños (`--size-*`), `--radius-pill/checkbox/badge`. |

### 12.2 Foreground semántico — NUNCA `text-white`/`text-black` sueltos

El primary/accent es lima: el texto encima debe ser **oscuro**. Usa el token **`--color-on-primary`** (`text-[var(--color-on-primary)]`), nunca `text-white` crudo. Misma idea para futuros `--color-on-danger`/`--color-on-accent`. Así un cambio de marca = 1 línea, no N componentes.

### 12.3 Reskin = swap de VALORES, no reescribir pantallas

Cambiar marca/paleta/tipografía **no** es tocar componentes: es cambiar los **valores** de los tokens (`themes.ts` + `@theme`) y dejar que toda la app (que ya consume `--color-*`/`--text-*`/…) se actualice sola. Si te ves editando muchas pantallas para un cambio de color/tipo, vas mal.

### 12.4 Codemods de tokenización (`scripts/codemod-*.mjs`)

Migraciones **mecánicas** de literales → tokens. **Siempre `--dry` primero**, luego verificar `npm run audit:all` + `npm run build`. Idempotentes.

```bash
node scripts/codemod-typescale.mjs --dry features/<x>   # preview
node scripts/codemod-typescale.mjs features/<x>         # aplica
```

| Script | Qué migra |
|---|---|
| `codemod-typescale.mjs` | `text-[Npx]` → escala `--text-*` |
| `codemod-radius.mjs` | `rounded-[Npx]` → `--radius-*` |
| `codemod-spacing.mjs` | `<prop>-[Npx]` → escala spacing (solo match exacto, lossless) |
| `codemod-tracking-leading.mjs` | `tracking-[Xem]` / `leading-[N]` → tokens |
| `codemod-on-primary-text.mjs` | `text-white`/`text-strong` sobre fondo lima → `--color-on-primary` |
| `codemod-merge-brandv2.mjs` | (histórico) `--brand-v2-*` → canónico |
| `codemod-strip-v2-names.mjs` | (histórico) helpers/atributos con "v2" → limpio |

Patrón para uno nuevo: regex sobre el `className`, tabla `MAP`, flag `--dry`, probar en 1 archivo, verificar `typecheck`+`build` tras cada pasada. Nunca detectar por nº de línea ni substring frágil.

### 12.5 Al importar un frame de Figma

- Consume **siempre tokens canónicos** (`--color-*`, `--text-*`, `--radius-*`, `--space-*`, `--size-*`, `--color-on-*`). **Nunca** inventes un namespace nuevo, ni hex, ni `text-white`.
- Si el frame trae un valor sin token → añádelo a `globals.css @theme` (color base) o `brand-tokens.css` (rol/medida) en el mismo PR, documentándolo en el commit.
- Si el frame implica **cambio de marca global** (toda la paleta) → edita `TV_THEMES[0]` en `themes.ts`, no las pantallas.
- El resto del protocolo (split view/container, re-import-safe) = §4-bis.

---

## 11. Histórico de cambios doctrinales

| Fecha | Autor | Cambio |
|---|---|---|
| 2026-05-29 | CS | Versión inicial. Consolida reglas dispersas de `CLAUDE.md`, `DESIGN.md`, `CONTRIBUTING.md` y memoria de sesiones en un único punto de entrada para import de diseños. Añade mapping Figma → primitiva, antipatterns y checklist pre-PR. |
| 2026-05-31 | CS | Anadida §12 Branding v2 con pointer a BRANDING_V2_GUIDE.md |
| 2026-06-04 | CS | Añadida §4-bis Protocolo de re-import (`split-on-export`): estructura de 3 piezas con contrato en archivo propio (`<screen>-view-props.ts`), algoritmo de re-import de 6 pasos, plantilla copy-paste de los 5 archivos y guard B10 añadido a §5. |
| 2026-06-07 | CS | §12 reescrita: sistema de tokens **único** (eliminado `--brand-v2-*`, fusionado en canónicos), reskin = swap de valores, tabla de codemods, foreground `--color-on-primary`, Figma → tokens canónicos. Borrados `BRANDING_V2_GUIDE.md` + `V2_DESIGN_IMPORT_RUNBOOK.md` (obsoletos). Doctrina movida al handbook (`figma-design-conventions.md`); esta guía = mecánica. |

---

**Última actualización:** 2026-05-29 · Carles Siles (CTO).

Si esta guía contradice algo del [`handbook`](https://github.com/TrainingView/handbook), el handbook gana. Si encuentras una contradicción, abre PR para alinear esta guía al handbook (nunca al revés).
