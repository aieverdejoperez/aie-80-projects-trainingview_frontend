# Componentes canónicos — registro y regla "reuse-first"

> **Fuente única de verdad** de QUÉ componente se reusa para cada elemento de UI.
> Antes de crear cualquier componente (sobre todo al importar de Figma), **consulta
> esta tabla**. Si el elemento ya tiene componente canónico → **reúsalo / adáptalo**.
> **Prohibido crear una copia paralela divergente.** Eso es lo que produjo logos
> distintos, shells de auth descuadrados y enlaces rotos.

## La regla (reuse-first)

1. **Si existe componente canónico para un elemento → se usa ése.** No se crea uno nuevo "parecido".
2. **Adaptar ≠ forkar.** Un re-export de Figma regenera solo el `*-view.tsx` (visual), que **consume** los componentes canónicos (shells + primitivas) y los **tokens**. Nunca duplica un shell, un logo, un botón, etc.
3. **No se toca `api/`** (contratos Zod ni mocks MSW) al importar diseño — eso ya lo garantiza el split view/container (B8/B10). → un import **no rompe mocks ni datos**.
4. **Solo tokens + primitivas** para estilo (`var(--color-*)`, `var(--radius-*)`, etc.). Cero hex/`text-white`/clases estáticas (lo bloquea `tokens:audit`).
5. **Si un elemento NO está en la tabla y crees que es reutilizable → se añade aquí primero** (y se crea en `shared/ui` o el feature correcto), no inline en una pantalla.

## Registro canónico

| Elemento de UI | Componente canónico | Import | Regla de uso |
|---|---|---|---|
| **Logo** | `BrandLogo` | `@/shared/ui` | SIEMPRE dentro de `<Link href={ROUTES.app.home()` (o `landing.home()`)}>` → **clic va a inicio**. Mismo componente en TODAS las superficies. *(legacy `@/components/ui/logo` en consolidación → ver abajo.)* |
| **Shell de pantalla de auth** (login, sign-up, recovery, magic-link, 2FA, SSO) | `AuthSplitShell` | `@/features/auth` | Split 50/50 + topbar (logo+locale) + brand panel. Toda pantalla de auth lo envuelve; NO montar un split propio. **Móvil (`<lg`) = solo el LOGO**: el panel de marca (eyebrow/`Pill` + titular hero + `AccentLine` + lead) va en un bloque `hidden lg:flex`; el logo (`BrandLockup`/`BrandBadge`) va suelto y SIEMPRE visible. Los exports de Figma traen el hero completo → re-aplicar SIEMPRE el `hidden lg:flex` (exemplar: `login-view.tsx`). |
| **Shell del área app** (sidebar + header) | `AppShell` | `@/components/nav/app-shell` | Rutas protegidas `(app)`. |
| **Shell del wizard onboarding** | `WizardShell` | `@/features/onboarding` | Pasos del onboarding. |
| **Selector de idioma** | `LocaleSwitcher` | `@/shared/i18n` | Cross-feature; no recrear. |
| **Botón** | `Button` | `@/shared/ui` | Variantes primary/secondary/ghost/danger/link. `eventId` obligatorio. Nunca `<button>` crudo. |
| **Input / campo de formulario** | `Input`, `FormField`, `Checkbox`, `OtpInput` | `@/shared/ui` | Formularios vía `useTypedForm` (`@/shared/forms`). Nunca `<input>` crudo ni `useForm` directo. |
| **Card / Texto / Etiqueta / Alert / Pill / Badge** | `Card`, `Text`, `Heading`, `Label`, `Alert`, `Pill`, `BrandBadge` | `@/shared/ui` | — |
| **Sección de marketing (shell + cabecera)** | `SectionShell`, `SectionHeader`, `Eyebrow` | `@/shared/ui` | Toda sección de landing/marketing usa `SectionShell` (padding `px-6 md:px-12 lg:px-20` + `py-20` + `max-w-[1280px]` + ritmo) + `SectionHeader` (eyebrow plano + H2 display + subhead). NUNCA repetir ese markup inline. Gramática + mapa Figma→token en [`DESIGN.md §13-14`](../shared/design/DESIGN.md). |
| **Loading / Skeleton** | `Skeleton`, `Spinner` + `loading.tsx` por grupo de ruta | `@/shared/ui` | Estado de carga = skeleton del contenido, no spinner suelto (salvo dentro de Button). |
| **Tokens** (color, radius, shadow, spacing, tipografía) | variables CSS | `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)`, `var(--space-*)` | Único modo de estilar. Reskin = swap de valores (ver `DESIGN_IMPORT_GUIDE.md §12`). |

> Excepción `<button>`/`<input>` nativo: solo para triggers de Radix (asChild) que no
> mapean a la primitiva (p.ej. `LocaleSwitcher`, `promo-toggle`, `register-view`). Van
> con exención **documentada** en `scripts/audit-boundaries.mjs`. No es vía libre.

## Flujo al importar un frame de Figma (Laurent → Claude)

1. Identificar la pantalla y su **feature** destino.
2. **Consultar este registro**: ¿qué shell/logo/primitivas canónicas aplican? Reusar ESOS.
3. Regenerar solo el `<screen>-view.tsx` contra `<screen>-view-props.ts` (contrato estable). NO tocar container ni `api/`.
4. Estilo = tokens + primitivas. Cero hex / `text-white` / clases estáticas.
   - ⭐ **Medir antes de tokenizar:** si `npm run tokens:audit:full` sale sin violaciones, esa superficie YA está tokenizada — **no re-tokenizar** (sería trabajo redundante). Solo se tocan tokens si el audit señala un literal. Lo que falte suele ser **maquetar secciones nuevas** del diseño, no re-tokenizar. Detalle: [`DESIGN_IMPORT_GUIDE.md §12`](./DESIGN_IMPORT_GUIDE.md).
5. Verificar: `npm run audit:all` (tokens+boundaries+typecheck+lint) + tests verdes.

Detalle del protocolo de re-import: [`DESIGN_IMPORT_GUIDE.md §4-bis`](./DESIGN_IMPORT_GUIDE.md). Mecánica de tokens: §12.

## Antipatterns (lo que produjo los bugs actuales)

- ❌ Montar un split de auth propio en una pantalla en vez de usar `AuthSplitShell`.
- ❌ Usar un componente de logo distinto por pantalla (`BrandLogo` vs `Logo` legacy), con tamaños/tonos distintos.
- ❌ Logo sin `<Link>` a inicio (clic no navega).
- ❌ Copiar-pegar un componente "parecido" en otra pantalla en vez de reusar el canónico.
- ❌ Hardcodear estilos en el view en vez de tokens/primitivas.
- ❌ Maquetar a ancho fijo (`w-[1280px]`) en vez de responsive (`w-full max-w-[1280px]` + grids responsive). Provoca scroll horizontal. **Todo responsive 320→1920px** — ver `DESIGN_IMPORT_GUIDE.md §5.1`.
- ❌ Poner header/footer en cada `page.tsx` en vez de en el layout del grupo (se recargan + mal SEO). Van en el layout; el contenido en `<main>` — ver §5.1.
- ❌ Texto de UI hardcoded en español. Todo texto visible va por `useDict` + diccionario (es+en mínimo; `Record<Locale>` exige los 7 locales — usar fallback `en` para los no traducidos).

## Consolidaciones en curso (deuda detectada 2026-06-07)

- **Logo:** unificar a `BrandLogo` (el de `/login`, el correcto) en todas las superficies + enlace a inicio; retirar el legacy `@/components/ui/logo`. *(tarea B1 del plan de canonización)*
- **Shell de auth:** migrar login + magic-link + recovery + 2fa + register-sso a `AuthSplitShell` (hoy montan splits propios). *(tarea B2)*

## SSoT / dónde encaja esto

- **Este doc** = registro canónico (qué reusar). Fuente única.
- Doctrina de diseño Figma: [`handbook` figma-design-conventions](https://github.com/TrainingView/handbook/blob/main/specs/03-constraints/figma-design-conventions.md).
- Mecánica de import paso a paso: [`DESIGN_IMPORT_GUIDE.md`](./DESIGN_IMPORT_GUIDE.md).
- Contrato del design system (tokens/primitivas): [`shared/design/DESIGN.md`](../shared/design/DESIGN.md).
- Regla SSoT general (Carles): handbook `single-source-of-truth.md`.
