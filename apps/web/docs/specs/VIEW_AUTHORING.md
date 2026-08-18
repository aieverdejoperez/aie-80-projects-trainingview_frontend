# Cómo autorar un `*-view.tsx` (reglas estrictas para diseño / re-export)

> **Para cualquier sesión de Claude que haga diseño o re-export de pantallas (rol Laurent/diseño).** Esta es la spec OBLIGATORIA de cómo se escribe un `*-view.tsx`. Léela antes de tocar una view. Complementa el límite de scope de [`CLAUDE.md §6.3`](../CLAUDE.md) (el rol de diseño edita SOLO `*-view.tsx`). Enforcement de scope: el check CI `view-scope-guard`.

Un `*-view.tsx` es **presentación pura**: JSX + tokens + primitivas. Recibe TODO por props (su `*-view-props.ts`). No tiene estado de datos, no llama a la red, no decide lógica.

---

## 1. Rutas → SIEMPRE por el helper, NUNCA strings

Las URLs internas se declaran en `lib/routes/config.ts` y se consumen por `ROUTES.*` (de `@/lib/routes/gen`). La navegación pasa por el `<Link>` i18n y `useLocalizedRouter` (anteponen el prefijo de locale). **Prohibido** escribir paths a mano.

```tsx
// ✅ BIEN
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
<Link href={ROUTES.auth.login()}>{t.cta.login}</Link>

// ❌ MAL — string de ruta hardcodeado + next/link directo (se salta el locale)
import Link from 'next/link';
<Link href="/auth/login">Iniciar sesión</Link>
```

- Navegación imperativa: `const router = useLocalizedRouter()` (de `@/lib/i18n/navigation`), nunca `useRouter` de `next/navigation` con un path literal.
- Única excepción permitida: `/logout` (server-route de salida única) y enlaces externos (`https://…`).

## 2. Copy → SIEMPRE por i18n (`useDict`), NUNCA texto hardcodeado

Todo el texto visible al usuario sale de un diccionario tipado vía `useDict`. **Prohibido** escribir literales de copy en el JSX, en `placeholder`, `label`, `aria-label`, `alt`, `title`, ni en mensajes de error.

```tsx
// ✅ BIEN
import { useDict } from '@/lib/i18n/provider';
import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
const t = useDict(AUTH_DICTIONARIES);
<h1>{t.login.headline}</h1>
<input placeholder={t.login.email_placeholder} aria-label={t.login.email_label} />

// ❌ MAL — copy hardcodeada
<h1>Supera tus límites.</h1>
<input placeholder="usuario@trainingview.com" aria-label="Email" />
```

- ¿Necesitas copy nueva? **Añade la key al diccionario** (`lib/i18n/dictionaries/<x>.ts`) en los 7 locales, y úsala con `t.…`. **Nunca** la dejes hardcodeada "temporalmente".
- ⚠️ Editar `lib/i18n/dictionaries/*` es capa de Carles ([§6.3](../CLAUDE.md)). Si una view nueva necesita keys nuevas, **NO reestructures** las secciones existentes (rompe otras pantallas): solo **añade** keys, y avisa a Carles para que valide. No borres ni renombres keys que ya existen.
- Radar opcional: `npm run view-authoring:audit` lista rutas/copy hardcodeadas en las views (advisory, no bloqueante).

## 3. Tokens → SIEMPRE variables de marca, NUNCA hex/clases estáticas

```tsx
// ✅ BIEN — tokens semánticos
className="bg-[color:var(--color-surface)] text-[color:var(--color-text)] rounded-[var(--radius-md)]"
// ❌ MAL — hex / color estático / sombra a mano
className="bg-white text-[#0f172a] shadow-[0_2px_8px_rgba(0,0,0,.1)]"
```

Enforced por `npm run tokens:audit` (CI). Cero hex literales, cero `bg-white`/`text-black`, cero `rounded-[12px]`.

## 4. Primitivas → SIEMPRE `@/shared/ui`, NUNCA HTML crudo

```tsx
// ✅ BIEN
import { Button, Input, FormField, Card, Text } from '@/shared/ui';
<Button eventId="auth.login.submit">{t.login.cta}</Button>
// ❌ MAL
<button className="...">Entrar</button>
<input className="..." />
```

Enforced por `npm run boundaries:audit` (B4/B5). Cada `<Button>` declara su `eventId` registrado en `shared/analytics/events.ts` (capa de Carles → si falta uno, avisa, no lo inventes en otro sitio).

## 5. Aislamiento de la view (split-on-export)

- El `*-view.tsx` **NO importa de `api/`** (ni de su feature ni de otra). Enforced por `boundaries:audit` (B8).
- Recibe sus datos/handlers por props tipadas en `*-view-props.ts` (contrato estable). El marcador `// figma-frame:` activa la regla B10. **No cambies el shape de las props sin avisar** (rompe el container, que es de Carles).
- El estado, las queries, los efectos y la navegación viven en el `*-container.tsx` (capa de Carles). La view solo pinta y emite eventos por callbacks.

## Checklist antes de dar una view por lista

- [ ] Cero strings de ruta: todo por `ROUTES.*` + `<Link>` i18n / `useLocalizedRouter`.
- [ ] Cero copy hardcodeada: todo por `useDict` (incl. placeholder/label/aria/alt/title/errores).
- [ ] Cero hex/clases estáticas: solo tokens `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)`.
- [ ] Cero HTML crudo: solo primitivas `@/shared/ui`; cada Button con `eventId`.
- [ ] La view NO importa de `api/`; recibe todo por `*-view-props.ts`.
- [ ] No toqué dicts/contratos/mocks/rutas/containers más allá de **añadir** (nunca reestructurar/borrar). Lo que necesite cambio fuera de la view → anotado para Carles.
