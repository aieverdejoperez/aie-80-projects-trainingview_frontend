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

**Qué contiene:** 44 variables CSS (`--color-*`, `--radius-*`, `--shadow-*`, `--font-*`, `--motion-*`, `--z-*`) declaradas dentro de `@theme` en `globals.css`. Más tokens TS no-CSS en `shared/design/tokens/` para valores que código JavaScript necesita.

**Qué NO toques al importar un diseño:**

- Los nombres de las variables. Si Figma trae un color que no encaja con ningún token, **pídelo en un PR aparte** que añada el token al `@theme`. Nunca uses hex literales en componentes.
- Las variantes de tema en `lib/theme/themes.ts` salvo que el rebrand explícitamente cambie todos los temas.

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
| Cada `<Button>` declara `eventId: EventId` | Toda la app | TypeScript | Analytics obligatorio en interacciones |

**Si el linter te bloquea, NO lo bypasses con `// biome-ignore` ni `--no-verify`.** Pregunta antes — probablemente el diseño está pidiendo algo que viola la doctrina y hay una alternativa correcta.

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
- [`features/auth/components/login-view.tsx`](../features/auth/components/login-view.tsx) — referencia viva del patrón canónico view/container.
- Repositorio hermano [`TrainingView/handbook`](https://github.com/TrainingView/handbook) — reglas operativas del equipo (Jira, naming, capabilities AI).
- Repositorio hermano [`TrainingView/skills`](https://github.com/TrainingView/skills) — procedimientos operativos (MCP de Figma, MCP de Jira, …).

---

## 12. Branding v2 (2026-05-31)

Existe un nuevo branding extraido de 32 nodos Figma. Vive en `app/branding-v2-tokens.css` (tokens --brand-v2-*) y se aplica pagina-a-pagina segun migracion documentada en [`BRANDING_V2_GUIDE.md`](./BRANDING_V2_GUIDE.md).

Reglas:
- **Paginas ya migradas**: consumen `var(--brand-v2-*)`.
- **Paginas no migradas**: siguen con `var(--color-*)` legacy en `globals.css`. NO tocar.
- Al importar un diseno nuevo desde Figma, asume Branding v2 (consume --brand-v2-*) salvo que el diseno explicitamente sea de pagina legacy aun no migrada.

---

## 11. Histórico de cambios doctrinales

| Fecha | Autor | Cambio |
|---|---|---|
| 2026-05-29 | CS | Versión inicial. Consolida reglas dispersas de `CLAUDE.md`, `DESIGN.md`, `CONTRIBUTING.md` y memoria de sesiones en un único punto de entrada para import de diseños. Añade mapping Figma → primitiva, antipatterns y checklist pre-PR. |
| 2026-05-31 | CS | Anadida §12 Branding v2 con pointer a BRANDING_V2_GUIDE.md |

---

**Última actualización:** 2026-05-29 · Carles Siles (CTO).

Si esta guía contradice algo del [`handbook`](https://github.com/TrainingView/handbook), el handbook gana. Si encuentras una contradicción, abre PR para alinear esta guía al handbook (nunca al revés).
