# Auditoría de cuatro frentes — 2026-08-02

Cuatro revisiones en paralelo sobre `apps/web`: datos falsos en las pestañas de sesión,
pestaña Gráfica, pestaña Trayecto, y seguridad + salud de código. Todo verificado leyendo
el código; cada hallazgo lleva `archivo:línea`.

**Lo que hay que entender antes de leer nada más:** de los ~40 hallazgos de contenido, sólo
**cuatro son derivables hoy** con los datos que existen. El resto necesita campos nuevos de
backend (ver `BACKEND_GAPS.md`) o esconder el bloque. No es un problema de maquetación: es
que **no hay datos**.

---

## 1. Lo que impide que cualquier dato real llegue a pintarse

`features/planning/calendar/api/use-session-detail.ts:198`

```ts
return { ...baseMock, sessionId, title, sport, dateFormatted, durationMinutes, durationFormatted, status };
```

Cuando la sesión **existe de verdad** en backend, sólo se sobrescriben 7 campos. `metrics`,
`zones` y `description` **siguen siendo el mock**; `laps`, `weather`, `elevation` y
`comments` ni existen en él → siempre `undefined` → siempre caen al literal del componente.

Consecuencia: expresiones como `session?.metrics.elevationGainM || 552` **nunca protegen
nada**. Con sesión real devuelven 552 y sin ella también. Los "fallbacks" no son fallbacks,
son el único camino.

**Arreglo:** dejar en `undefined` lo que el backend no da y que la UI muestre estado vacío.
Es el primer cambio que hay que hacer: sin él, ningún otro arreglo de datos se nota.

---

## 2. Todo el pack está calibrado a UNA salida ficticia de ciclismo

| Origen | Suma |
|---|---|
| Vueltas del Resumen (41:30 + 39:10 + 38:05 + 41:28) | **2:40:13** |
| Zonas del Social (19:14 + 54:26 + 44:52 + 30:25 + 11:16) | **2:40:13** |
| `MOCK_CYCLING_SESSION.durationFormatted` | **2:40:13** |
| Distancia de las vueltas | **67,9 km** ≈ `distanceKm: 67.97` |

Es internamente coherente hasta el decimal, y **eso lo hace más peligroso** que un
placeholder obvio: un atleta abre una sesión de natación de 45 min y ve cuatro vueltas de
bici sumando 67,9 km en 2h40 que cuadran entre sí.

---

## 3. Lo que puede hacer daño de verdad

| Qué | Dónde | Por qué |
|---|---|---|
| Pauta nutricional cuantificada bajo el sello **"CÁLCULO DE SIKU"** | `session-detail-material-tab.tsx:369` | *"1.790 kcal… 60 g CH/hora → 3 geles + 2 barritas"*. Un atleta con problemas glucémicos puede seguirla. Además contradice las 1840 kcal del Resumen y las 1250 del mock |
| **Nombre real del atleta** en un comentario inventado | `session-detail-resumen-tab.tsx:71,75` | Bajo el rótulo "NOTA DEL ENTRENADOR" se le atribuyen declaraciones que no ha hecho, y a un entrenador con nombre y apellido instrucciones que no dio |
| **Récord personal falso** con `isSelf: true` | `session-detail-social-tab.tsx:323-359` | Le dice al atleta que ha batido su marca en un segmento inexistente, por delante de tres personas con nombre |
| **RPE 7** y "sensación buena" | `session-detail-resumen-tab.tsx:90-91` | Feedback subjetivo que el atleta nunca introdujo |
| Cita entrecomillada del entrenador | `session-detail-material-tab.tsx:347-355` | Atribuida a una persona, en una sesión con otro título |

**Recomendación:** borrar #1 y #5, y **retirar la pestaña Social entera tras un flag**. De un
leaderboard falso no hay versión degradada honesta.

---

## 4. Bugs que corromperán datos REALES cuando lleguen

| # | Dónde | Qué pasa |
|---|---|---|
| B1 | `session-detail-resumen-tab.tsx:502,509,516,523,530` | `zoneDistribution[n] \|\| 15` — un lap real 100 % Z1 llega `[100,0,0,0,0]` y se pinta `100/45/25/10/5`: una barra que suma **185 %**. Debe ser `?? 0` |
| B2 | `session-detail-resumen-tab.tsx:92,96,97` · `grafica-tab.tsx:36,50-56` | `\|\|` sobre kcal, desnivel, altitud, distancia y velocidad: un **0 legítimo** (rodillo, piscina, gimnasio) se sustituye por el literal. Una sesión de fuerza declara 67,97 km a 25,5 km/h |
| B3 | `use-apply-library-session.ts:26-29` | Captura el error de red y hace `return { success: true }` → la UI muestra **"AÑADIDA ✓"** aunque el endpoint no exista |
| B4 | `session-detail-siku-tab.tsx:649` | `match(/([\d.]+)/)` extrae `2000` de `"2000 m"` y lo suma a un acumulador etiquetado en **km**. Causa raíz: `IntervalBlock.distance` es `string` formateado |
| B5 | `session-detail-siku-tab.tsx:804,825` | `Math.round(100 / totalCount)` — con 3 zonas suma 99 %, con 7 suma 98 % |

---

## 5. Seguridad

### Verificado BIEN (no tocar)
- **El token de acceso vive en memoria**, no en storage (`lib/auth/session.ts:17-19`).
- **Cero secretos** en el bundle; todos los `NEXT_PUBLIC_*` son legítimamente públicos.
- **Cero `target="_blank"`** sin `rel="noopener noreferrer"` (8 de 8 correctos).
- `lib/env.ts` (validación Zod con crash en boot) y el anti-path-traversal de
  `app/bff/[...path]/route.ts:53-67` son de lo mejor construido del repo.

### 🔴 Alta

**S1 · `dangerouslySetInnerHTML` con un `biome-ignore` que miente.**
`shared/ui/primitives/sport-glyph.tsx:281`

```tsx
// biome-ignore lint/security/noDangerouslySetInnerHtml: custom SVGs from DB are expected and sanitized
```
**No hay ninguna sanitización en el archivo.** Hoy es código muerto (ningún callsite pasa
`customIconSvg`), pero es un XSS almacenado esperando a que alguien lo cablee: el backoffice
ya gestiona iconos de deporte, y un `<svg onload=…>` ejecutaría en el navegador de cada
atleta con acceso a `getAccessToken()`.
**Arreglo (XS):** borrar la rama `if (customIconSvg)` (líneas 269-286) y la prop. Si se
quiere conservar, `DOMPurify.sanitize(..., { USE_PROFILES: { svg: true } })` y reescribir el
comentario para que diga la verdad.

**S2 · CSP en `Report-Only` desde hace más de un año y con la allowlist desincronizada.**
`next.config.mjs:40,43,47`
`connect-src` **no incluye** `api.trainingview.es` ni `beta-api` ni el servicio SIKU, pero sí
`https://*.supabase.co` (no se usa) y dos `localhost`. Promoverla tal cual **rompe
producción** — por eso nadie la promueve. Mientras siga en Report-Only, un XSS (S1) no
encuentra ningún freno.
**Arreglo:** corregir `connect-src` con los orígenes reales, quitar `'unsafe-eval'`, migrar
`'unsafe-inline'` a nonce, y promover con fecha y ticket.

### 🟡 Media
- **S3** · La cookie `tv_session` se reescribe desde cliente **sin `Secure`**
  (`lib/auth/session.ts:102,113`), degradando lo que el middleware sí marca bien
  (`middleware.ts:89`). Cada login la deja viajando por HTTP plano.
- **S4** · PII persistente sin purgar en logout: `tv_onboarding_v1`, `tv:planning:v1`,
  temporadas y deviceId. `clearAuthSession()` sólo limpia el token → en un equipo compartido
  el siguiente usuario hereda el plan de entrenamiento del anterior. **RGPD.**
- **S5** · El Bearer se manda a `NEXT_PUBLIC_SIKU_SERVICE_URL` desde **6 callsites** con el
  literal copiado, y `lib/env.ts:89-94` sólo valida que no sea localhost. Una variable mal
  puesta manda el token de todos los usuarios a ese host.
- **S6** · `/api/csp-report` sin rate limit ni cap de body (`app/api/csp-report/route.ts:14`),
  cuando `/api/client-error` **ya tiene** el limitador hecho y reutilizable.
- **S7** · `redirect_url` de OAuth sin validar (`integrations-container.tsx:27`).
- **S8** · Retorno post-login **roto**: el middleware escribe `?from=` y el login lee
  `?next=` (`middleware.ts:216` ↔ `login-container.tsx:92`). Siempre cae al fallback.

---

## 6. Por qué CI no vio nada de esto

Los dos guards tienen agujeros que explican el resto del documento:

1. `scripts/audit-theme-tokens.mjs` **no detecta clases de paleta Tailwind**
   (`bg-emerald-50`, `bg-purple-600`), sólo hex y `bg-white`. Y su docstring promete una
   regla `text-white` **que no está implementada** en el array `RULES`.
2. `scripts/audit-view-authoring.mjs` **sólo escanea `*-view.tsx`**. Todos los `*-tab.tsx`
   quedan fuera de todo guard — incluido `session-detail-siku-tab.tsx`, que son **2.673
   líneas**. Ahí caben cientos de líneas de copy a pelo y color crudo sin que CI chiste.
3. `semgrep.yml:12-30` (`tv-no-inline-mocks`) detecta `const mockData = …` pero **no**
   `useState([…])` con datos semilla, que es justo como los mete el tab de SIKU (`:90`).

**Arreglar los guards es lo que impide que todo esto vuelva a entrar.**

---

## 7. Render: lo que se ve mal y por qué

- **Trayecto**: el trazado del mapa es `--color-primary` (#ccff00) sobre
  `--color-surface-muted` (#f5f3f3) → **contraste 1,06:1, invisible**. El propio
  `theme.css:41` ofrece `--color-olive` (~7:1) para exactamente esto.
- **Trayecto**: `preserveAspectRatio="none"` sobre un **mapa** (`:71`). Deformar la geometría
  de un trazado geográfico es representar mal el dato; los pines salen elípticos.
- **Gráfica**: mismo `preserveAspectRatio="none"` en 4 SVG → el texto de las vueltas sale
  aplastado, y **empeora cuanto más estrecho** es el panel.
- **Gráfica**: `text-black` sobre `--color-primary` (`:500,807`) → **negro sobre negro** en
  los temas Eclipse y Editorial.
- **Performance**: `text-white` sobre `--color-surface-inset` (`:9`) → pestaña ilegible en
  tema claro. Detalle completo en `REVISION_PESTANA_PERFORMANCE.md`.
- Las rejillas usan breakpoints de **viewport** (`sm:`, `lg:`) dentro de paneles de ancho
  propio: con el chat de SIKU abierto el contenido cae a ~600 px y se aplican 5 columnas.
  Necesitan container queries.

---

## 8. Salud de código

**Los 6 monolitos de UI:** `session-detail-siku-tab.tsx` (2.673), `performance-view.tsx`
(1.884), `weekly-planner-view.tsx` (1.487), `new-session-modal.tsx` (1.403),
`session-block-tree.tsx` (1.161), `home-view.tsx` (1.146). Cada informe trae su división
propuesta, archivo a archivo.

**~1.670 líneas duplicadas y DIVERGENTES** entre `components/` y `features/`:
`planning-editor` (800 vs 826), `micro-day-board` (261 vs 311), `planning-chart-frame`
(381 vs 332), `reorderable-panel` (228 vs 251). Los tamaños no coinciden: **no son copias,
son forks**. Un bug corregido en una no llega a la otra.

**Lógica de negocio dentro de componentes**, con destino propuesto en cada informe. El más
serio: los umbrales **ACWR de riesgo de lesión** viven dentro de un componente SVG
(`performance-view.tsx:689`) junto a una regresión lineal inline (`:1068`), **sin un solo
test**. Eso es criterio médico-deportivo.

---

## 9. Orden recomendado

1. **`use-session-detail.ts:198`** — sin esto ningún dato real llega a pintarse.
2. **B1-B5** — los cinco bugs de arriba corromperán datos verdaderos en cuanto existan.
3. **S1 y S2** — el sink de XSS (XS, es código muerto) y la CSP.
4. **Borrar la pauta nutricional y la cita del entrenador**; Social entera tras flag.
5. **Arreglar los dos guards** (§6) — es lo que evita la recaída.
6. **S3-S8** — sprint de higiene, todos XS/S.
7. Contratos nuevos (`session-track`, streams, laps, material, social) — ver `BACKEND_GAPS.md`.
8. Splits de monolitos y forks duplicados, como épica aparte.
