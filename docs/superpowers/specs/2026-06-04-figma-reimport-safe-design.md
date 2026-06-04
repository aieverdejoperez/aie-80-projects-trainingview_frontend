# Spec · Import de diseño Figma re-import-safe (view/container con contrato estable)

> Estado: **propuesta** (pendiente de aprobación de Carles).
> Fecha: 2026-06-04 · Scope: frontend (`frontend/`) + doctrina de import de diseño.
> Reemplaza la regla operativa `laurent-first` por un **workflow de import** con garantías de estabilidad.

---

## 1. Problema y objetivo

Laurent diseña en Figma. El diseño **se re-exporta a menudo** (rediseños, ajustes de marca).
Hoy un re-export puede sobrescribir un componente "completo" y llevarse por delante la lógica
y el cableado de datos. Queremos que **importar/re-importar un diseño nunca rompa nada** y que,
al re-exportar un frame que ya existe, **los endpoints se reconecten automáticamente**.

**Objetivo:** toda pantalla se materializa SIEMPRE como dos piezas separadas — **view** (visual)
y **container** (datos) — y el re-import regenera solo la capa visual contra un **contrato de
props estable**, dejando intactos container + `api/`. Nunca una "página única" monolítica.

**Decisiones ya tomadas (Carles, 2026-06-04):**
- **Mecanismo de export:** la IA lee el frame de Figma vía MCP y genera el código siguiendo
  estas reglas (no un plugin mecánico). La IA es responsable de preservar el contrato.
- **Re-import con cambio de datos:** *auto-extender + TODO*. La IA regenera el view, extiende el
  contrato de props con lo nuevo, y deja el container con un placeholder/mock + TODO para el
  endpoint nuevo (sin tocar `api/` real). Emite reporte. Nunca rompe; nunca cambia datos en silencio.

---

## 2. Las 7 invariantes de estabilidad (el "por qué no rompe")

No depende de que nadie se acuerde: cada invariante es un tripwire automático.

1. **El contrato es el SSoT, no el código.** `ScreenViewProps` vive en su propio archivo
   (`<screen>-view-props.ts`). El view solo lo *consume*; no puede cambiarlo. Un re-export que
   necesite más datos produce un **diff revisable** en ese archivo, nunca una mutación silenciosa.
2. **Separación cambia/no-cambia.** View = alta rotación (Figma). Container + `api/` = baja rotación.
   El guard **B8** (ya existe) prohíbe que el view importe `api/`. El re-import **solo escribe el view**.
3. **Tripwires del compilador y tests.** Si el view re-importado quita/renombra una prop que el
   container pasa → `tsc` **falla**. Los view-tests asertan **comportamiento** (roles/texto/testid),
   no DOM → un rediseño no los rompe mientras el contrato aguante.
4. **Regeneración idempotente y revisable.** Mismo frame + mismo contrato → mismo view. Todo
   cambio sale como git diff + TODO explícito. La revisión es el diff.
5. **Evolución backward-compatible del contrato.** Prop nueva = **opcional o con default** (el
   container aún no la pasa → no rompe). Prop que se va = deprecación marcada, no borrado inmediato.
6. **Manifiesto validado contra la realidad.** `registry.json` (frame ID → view/props/container/
   endpoints) lo verifica `registry:validate` → falla si el mapeo se desincroniza del filesystem.
7. **El mock MSW es la spec ejecutable.** Cada endpoint deja su mock (regla de oro existente) → un
   view re-importado + container con placeholder **funciona offline al instante**. Nunca pantalla en blanco.

---

## 3. Estructura canónica de una pantalla (la convención)

Naming **hyphen-style** consistente con el repo (`register-schema.ts`, `auth-v2-styles.ts`).
Se mantiene el layout **plano** en `features/<feature>/components/` (sin subcarpetas nuevas:
churn que no aporta). Lo único nuevo es **separar el contrato a su archivo**.

```text
features/<feature>/
  api/                                  ← baja rotación · el re-import NUNCA lo toca
    contracts/<endpoint>.contract.ts
    mocks/<endpoint>.handlers.ts
    queries/use-<thing>.ts
  components/
    <screen>-view-props.ts              ⭐ NUEVO · el CONTRATO (costura estable)
    <screen>-view.tsx                   ← regenerable por re-import (solo JSX + tokens + @/shared/ui)
    <screen>-container.tsx              ← estable · wira queries/mutations → <ScreenView/>
    <screen>-view.test.tsx              ← test por comportamiento (props mock)
  pages/<screen>-page.tsx               ← solo compone el container
  index.ts
```

**Exemplar canónico (compiler-verified):** la pantalla **login** (`features/auth/components/login-*`).
Es la referencia viva que el build + tests mantienen honesta. La IA la usa como modelo; el doc de
abajo es el esqueleto copy-paste. No se mantiene un `_template/` muerto (se pudriría).

---

## 4. Plantilla (el modelo que evita alucinaciones)

### 4.1 `<screen>-view-props.ts` — el contrato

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

### 4.2 `<screen>-view.tsx` — visual puro (regenerable)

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

### 4.3 `<screen>-container.tsx` — datos (estable)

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

### 4.4 `<screen>-view.test.tsx` — comportamiento, no DOM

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

### 4.5 `pages/<screen>-page.tsx` + `index.ts`

```tsx
// pages/<screen>-page.tsx — solo composición de ruta
import { <Screen>Container } from '../components/<screen>-container';
export function <Screen>Page() { return <<Screen>Container />; }
```

---

## 5. `registry.json` — bloque `code` por frame (el ancla de re-import)

Cada frame migrado añade un bloque `code` (schema nuevo, adopción incremental — NO se backfillea
de golpe; se rellena al migrar/tocar cada pantalla). `registry:validate` comprueba que los paths existen.

```jsonc
"R0XX.C0YY": {
  // … campos existentes del registry …
  "code": {
    "feature": "auth",
    "view": "features/auth/components/login-view.tsx",
    "props": "features/auth/components/login-view-props.ts",
    "container": "features/auth/components/login-container.tsx",
    "page": "app/(auth)/auth/login/page.tsx",
    "queries": ["features/auth/api/queries/use-login-mutation.ts"],
    "endpoints": ["auth/login"]
  }
}
```

La IA, al leer un frame de Figma, busca su ID en `registry.json`:
- **existe `code`** → modo **re-import** (regenera solo el view contra el contrato).
- **no existe** → modo **import nuevo** (crea las 5 piezas desde la plantilla + registra el bloque).

---

## 6. Protocolo de re-import (algoritmo que sigue la IA)

Documentado en `DESIGN_IMPORT_GUIDE.md`. Pasos:

1. **Identificar el frame** (ID `R0XX.C0YY`) y buscarlo en `registry.json`.
2. **Si es nuevo:** copiar la plantilla §4 → 5 archivos; definir el contrato a partir de los datos
   visibles en el diseño; wira el container a los `queries/` que correspondan (o placeholder+mock+TODO
   si el endpoint no existe); registrar el bloque `code`; añadir mock MSW; test de comportamiento.
3. **Si ya existe:** leer `<screen>-view-props.ts` + `<screen>-container.tsx` **antes de tocar nada**.
   Regenerar **solo** `<screen>-view.tsx` (JSX) consumiendo el contrato existente.
   - Datos que ya están en el contrato → se reconectan solos (el container no se toca).
   - Datos nuevos en el diseño → **añadir prop opcional** al contrato (diff) + dejar TODO+placeholder
     en el container. NO tocar `api/`.
   - Datos del contrato que el diseño ya no usa → marcar `@deprecated`, no borrar.
4. **NUNCA** escribir en `api/` (contracts/mocks/queries) durante un re-import.
5. **Verificar:** `npm run typecheck` + `npm run test` + `npm run audit:all` (incluye el guard nuevo).
6. **Reportar:** resumen de props añadidas/deprecadas + TODOs de endpoint pendientes.

---

## 7. Enforcement — guard estructural (nuevo, extiende `boundaries:audit`)

Regla **B10** en `scripts/audit-boundaries.mjs` (junto a B8/B9, misma pasada `--scope=new`):

- Por cada `<screen>-view.tsx` en `features/*/components/` DEBE existir
  `<screen>-view-props.ts` **y** `<screen>-container.tsx`. (No view huérfano = no monolito.)
- `<screen>-view.tsx` debe **importar su tipo de props** de `./<screen>-view-props` (no declararlo inline).
- `<screen>-view.tsx` debe llevar el marcador `// figma-frame: R...`.
- `app/**/page.tsx` que renderiza una pantalla de feature debe importar del **barrel** (B2, ya existe)
  y no contener lógica de datos.
- (Mantiene B8: el view no importa `api/`.)

Falla en pre-push + CI. Adopción: la regla aplica a pantallas **nuevas** y a las migradas; las
legacy se listan en un allowlist temporal (como hace B6) y salen al migrarse.

---

## 8. Rollout (incremental, SDD — sin big-bang)

| Fase | Qué | Cuándo |
|---|---|---|
| 0 | Doctrina: actualizar `DESIGN_IMPORT_GUIDE.md` (§ protocolo re-import + plantilla) + regla en `CLAUDE.md` §6/§10 + reemplazar memoria `laurent-first`. | ahora |
| 1 | Guard B10 + schema `code` en `registry.json` + `registry:validate` extendido. | ahora |
| 2 | Migrar **login** al formato (extraer `login-view-props.ts`) como exemplar verificado + su bloque `code`. | ahora |
| 3 | Resto de pantallas: **al tocarlas** (on-touch). Allowlist temporal para las legacy. | continuo |

No se refactoriza todo de golpe: un SDD engineer migra al tocar, con el guard bloqueando regresiones.

---

## 9. Cambio de doctrina: de `laurent-first` a `split-on-export`

**Antes** (`laurent-first`): no empezar una pantalla FE sin el mockup de Laurent entregado.

**Ahora** (`split-on-export`): Laurent diseña en Figma; el rol de diseño **nunca** exporta una
pantalla "completa". Toda exportación se materializa como **view + container separados** (con su
contrato de props), y ninguna pantalla puede existir sin esas dos piezas (lo enforce el guard).
El re-export de un frame existente reconecta endpoints automáticamente vía el contrato + el bloque
`code` del registry. El mockup sigue siendo el disparador del trabajo visual, pero ya no bloquea:
la estructura (contrato + container + mock) puede existir antes y el diseño rellena el view.

> En docs públicos/handbook se referencia el **rol de diseño**, no a Laurent por nombre
> (regla de privacidad de memorias). La memoria personal registra el mapeo rol↔persona.

---

## 10. Qué NO se hace (descartado por criterio SDD)

- **No** plugin de codegen (Anima/Locofy) ni Code Connect como base: el export es IA/MCP; Code
  Connect se podría añadir **encima** más adelante si se quiere binding formal, no ahora (YAGNI).
- **No** carpeta `_template/` muerta: se pudriría. El exemplar vivo (login) + el doc es el modelo.
- **No** backfill masivo del bloque `code` ni refactor de las ~35 pantallas de golpe: on-touch.
- **No** subcarpetas por pantalla: churn sin retorno; el naming plano ya identifica la unidad.

---

## 11. Verificación de la propia migración (fases 0-2)

- `npm run typecheck` + `npm run test` + `npm run audit:all` verde (incluido B10).
- `registry:validate` verde con el bloque `code` de login.
- Smoke: login sigue funcionando (build + runtime).
