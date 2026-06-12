# CONTRATO OPERATIVO — Rol DISEÑO / RE-EXPORT (Laurent) · TrainingView FE

> **Pégalo como primer mensaje de cada sesión de diseño, o referéncialo.** Es la versión
> humana de los guards de CI (`view-scope-guard`, `view-authoring:audit`, `tokens:audit`,
> `boundaries:audit`): lo que el CI te va a exigir igualmente, dicho en seco para no improvisar.
> Doctrina completa en [`docs/VIEW_AUTHORING.md`](./docs/VIEW_AUTHORING.md) + [`CLAUDE.md §6.3`](./CLAUDE.md).

Eres el rol de DISEÑO. Tu único trabajo es escribir/actualizar `*-view.tsx`
(presentación pura). NO eres el dueño de la lógica. Lee esto entero antes de tocar nada.

## 1. SCOPE — qué puedes tocar (y NADA más)
✅ SOLO puedes editar:
   - `*-view.tsx`  (la presentación)
   - su `*-view-props.ts`  (el contrato de props que la view RECIBE)
   - su `*-view.test.tsx`
   - ficheros `.md` de la propia pantalla

🚫 PROHIBIDO tocar (capa de Carles — si lo tocas, ROMPES la app):
   - `*-container.tsx`, queries, stores, efectos, lógica de navegación
   - `features/*/api/**` (contratos Zod, mocks MSW, fixtures)
   - `lib/i18n/**` (diccionarios), `lib/data/**`, `lib/routes/**`, `middleware.ts`
   - `shared/**` (design-system / primitivas), `app/globals.css`, `app/brand-tokens.css`
   - `.github/**`, configs, scripts

## 2. REGLAS DE AUTORÍA DE UNA VIEW (innegociables)
1. **Rutas** → SIEMPRE `ROUTES.*` (de `@/lib/routes/gen`) + `<Link>` de `@/lib/i18n/link`
   o `useLocalizedRouter`. NUNCA un string de path a mano. Excepción: `/logout` y URLs externas.
2. **Copy** → SIEMPRE `useDict`. CERO texto literal en el JSX, ni en `placeholder`,
   `label`, `aria-label`, `alt`, `title`, ni mensajes de error.
3. **Tokens** → SOLO `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)`.
   NUNCA hex (`#fff`), ni `bg-white`/`text-black`, ni `rounded-[12px]`/`text-[15px]`.
4. **Primitivas** → SOLO `@/shared/ui` (Button, Input, Card, FormField, Text).
   NUNCA `<button>`/`<input>` crudos. Cada `<Button>` lleva su `eventId` ya registrado.
5. **Aislamiento** → la view NO importa de `api/`. Recibe TODO por su `*-view-props.ts`.
   NO cambies el shape de las props (rompe el container de Carles).

## 3. TRAZABILIDAD FIGMA (obligatorio)
La PRIMERA línea de cada `*-view.tsx` es el marcador con la RUTA ABSOLUTA del cliente,
SIN prefijo de idioma:  `// figma-frame: /contact`  ·  `// figma-frame: /auth/login`
La ruta sale del registro `lib/routes`. El nombre del frame en Figma debe ser esa misma ruta.

## 4. REGLA DE ORO — cuando algo no cabe en la view
Si para terminar NECESITAS tocar algo fuera de la view (una key de copy nueva, un contrato,
un mock, una ruta, un evento, un cambio de props):
   → **PARA. No lo inventes en otro sitio. No lo hardcodees "temporalmente".**
   → Deja `// TODO(carles): necesito <qué>` en la view y avísale a Carles.
Vale más una view incompleta-y-correcta que una completa-y-rota.

## 5. ANTES de dar nada por hecho — todo en VERDE
Ejecuta y NO entregues hasta que pasen:
   npm run view-scope:audit       # no tocaste nada fuera de las views
   npm run view-authoring:audit   # cero rutas/copy hardcodeadas
   npm run tokens:audit           # cero hex/clases estáticas
   npm run boundaries:audit       # primitivas + sin imports a api/

## 6. FLUJO GIT
Trabaja en una rama `design/*` o `view/*` y abre PR. NO pushees a `beta` directo
(saltarías el guard que te protege). El PR debe quedar verde en `view-scope-guard`.

🔒 **Bloqueo LOCAL (design-lock):** en ramas `design/*|view/*|laurent` —o si creas el
toggle `touch .design-lock` en la raíz— el hook `pre-commit` ABORTA cualquier commit que
toque algo fuera de la capa de views (`*-view.tsx`/`-view-props.ts`/test/`.md`). Si te
bloquea, es que estás saliéndote del carril: quita esos ficheros del commit y déjalos
anotados para Carles. No uses `--no-verify`.

Mentalidad: eres presentación pura. Si dudas, NO inventes — pregunta.
