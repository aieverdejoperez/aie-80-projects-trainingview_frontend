# Performance · Doctrina frontend

> **Estado**: viva. Owner: Carles (CTO). Promovible a `handbook/specs/03-constraints/performance.md` cuando madure.
>
> **Ticket raíz**: [TV-566](https://aieverdejoperez.atlassian.net/browse/TV-566) (Necesidad · Resolver lentitud del dev server) + [TV-567](https://aieverdejoperez.atlassian.net/browse/TV-567) (auditoría + quick wins).

Este documento fija las reglas que mantienen el dev server frontend y el bundle inicial **rápidos y escalables** a medida que el codebase crece. Toda excepción debe documentarse con su rationale (link a ticket).

---

## 1. Objetivos medibles

| Métrica | Presupuesto |
|---|---|
| Time to interactive `npm run dev` boot (cold, sin caché) | ≤ 6 s |
| Time to interactive (warm, con `.next/cache`) | ≤ 2 s |
| First contentful paint `/inicio` en localhost | ≤ 500 ms |
| HMR para cambio en un view | ≤ 300 ms |
| Bundle JS inicial (route `/`) | ≤ 200 KB gzip |
| Bundle JS inicial (route `/admin/dashboard`) | ≤ 350 KB gzip |
| MSW worker boot | ≤ 150 ms |

Reportes manuales se anotan en el comentario activo de TV-566 al final de cada ronda de optimización.

---

## 2. Reglas vinculantes

### 2.1 Carga del bundle inicial

1. **Sin mocks pesados en el chunk del layout root.** Las superficies admin/legacy se cargan dinámicamente (`await import(...)`) cuando se necesitan. Patrón canónico en [`lib/api/mocks/browser.ts`](../lib/api/mocks/browser.ts): `getWorker()` + `ensureAdminHandlers()`.
2. **Devtools detrás de `process.env.NODE_ENV === 'development'`** y siempre vía `next/dynamic`. Patrón en [`components/providers.tsx`](../components/providers.tsx).
3. **Fixtures grandes en JSON** (no en módulos TS). Importables on-demand desde el handler MSW correspondiente — nunca al boot. Migración pendiente de `lib/data/*-mocks.ts` rastreada en TV-568.
4. **Una sola pantalla nunca importa el árbol `features/<x>/api/mocks/`.** Los mocks son responsabilidad exclusiva del worker MSW.

### 2.2 Middleware

5. **El `matcher` excluye `/_next/*` completo** y todos los assets estáticos comunes (svg, png, woff2, etc). Cada request a un chunk JS o HMR NO debe ejecutar `middleware.ts`. Referencia: [`middleware.ts`](../middleware.ts) `export const config`.
6. **El middleware no hace I/O ni `await`** — solo cookie reads + redirects. Cualquier excepción requiere ticket dedicado.

### 2.3 Next.js config

7. **`experimental.typedRoutes` desactivado en dev** (`NODE_ENV === 'development'`). En CI/build sigue activo. Justificación: 100+ rutas regenerando tipos en cada HMR.
8. **CSP en `Content-Security-Policy-Report-Only`** durante staging (no usar la cabecera enforcing hasta cerrar el inventario de dominios — ver `next.config.mjs` §F-3).
9. **`reactStrictMode: true`** sí o sí. Cualquier flake derivado se debuggea, no se desactiva.

### 2.4 Estado y queries

10. **`QueryClient` instanciado una sola vez por sesión** (via `useState(() => new QueryClient(...))`). Nunca crear clientes nuevos en re-renders.
11. **`staleTime` por defecto 60 s** y `refetchOnWindowFocus: false`. Cada query que necesite frescura agresiva lo declara explícito en su hook.
12. **Zustand stores fuera del bundle inicial** si son específicos de una superficie poco visitada (ej. admin, performance). Usar lazy state init dentro de la feature, no imports top-level desde layouts.

### 2.5 CSS y tokens

13. **`@theme` se mantiene en `app/globals.css`**. Themes runtime se inyectan via `applyTheme()` cambiando `:root` style, NO recargando CSS.
14. **No añadir `@import` extra en `globals.css`** — cada `@import` adicional cuesta una pasada PostCSS.
15. **Tailwind v4 beta es un coste asumido**. Si la build dev supera 8 s en frío con `.next/cache` limpio, abrir ticket de regresión.

### 2.6 Imports y boundaries

16. **Prohibido importar `lib/data/*-mocks.ts` desde componentes de feature.** Esos archivos quedan reservados a transición. Toda nueva feature va con su MSW handler + fixture JSON desde el día 0. Enforcement futuro: regla boundaries `B9` (TV-568).
17. **Prohibido imports estáticos de archivos > 500 LOC desde un layout o `(group)/layout.tsx`.** Romperlos en módulos pequeños o cargarlos dinámicos.
18. **Una feature no importa otra**. Si dos features comparten, el target es `shared/` (primitivas, utils, design, analytics). Enforcement actual: `npm run boundaries:audit`.

### 2.7 Test pyramid (no es solo correctness — es velocidad)

19. **Tests vitest unit < 200 ms por suite**. Cualquier suite que supere se documenta o se divide.
20. **No iniciar MSW en tests de view.** El view recibe props mock directas (regla §6 doctrina frontend).

---

## 3. Quick wins aplicados (TV-567)

| Win | Cambio | Archivo |
|---|---|---|
| A | Admin mocks lazy via `ensureAdminHandlers()` | `lib/api/mocks/browser.ts` |
| B | MSW deja de bloquear render con `return null`; ahora hay splash mínimo | `components/providers.tsx` |
| C | `experimental.typedRoutes` desactivado en dev | `next.config.mjs` |
| D | Matcher middleware excluye `/_next/*` + assets | `middleware.ts` |
| E | `ReactQueryDevtools` lazy + gated por `NODE_ENV` | `components/providers.tsx` |

---

## 4. Pendiente (subtareas hijas de TV-566)

| Ticket | Trabajo |
|---|---|
| TV-568 | Migrar `lib/data/*-mocks.ts` (6 492 LOC) a fixtures JSON cargados on-demand desde handlers MSW. Eliminar 87 imports `lib/data/*` actuales. |
| TV-569 | Evaluar Turbopack vs webpack dev. `.next/cache` no persiste entre arranques (2 KB) — investigar root cause antes de decidir downgrade. |
| TV-570 (futura) | Promover esta doctrina al handbook (`specs/03-constraints/performance.md`) cuando madure. |

---

## 5. Cómo medir antes/después

```bash
cd c:/repos/TRAININGVIEW/frontend
rm -rf .next/cache .next/server .next/static
time npm run dev   # cold boot (Ctrl+C cuando aparezca "Ready in")
time npm run dev   # warm boot
```

Para bundle:

```bash
npm run build
npx next build --profile  # opcional
```

Para HMR: abrir DevTools Network, editar un `*-view.tsx`, medir tiempo `HMR` → `applied`.

Resultados se anotan en el comment activo de TV-566.
