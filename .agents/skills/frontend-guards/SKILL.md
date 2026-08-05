---
name: frontend-guards
description: >-
  Trampas conocidas y guards de CI del frontend de TrainingView que cuestan horas si no se
  saben: Biome ejecutado desde la raiz destroza el formato, el service worker de MSW muere
  a los 30s, los patrones de real-app-modules.ts no estan anclados, un 500 no debe tumbar
  la pantalla, y el registro de rutas es declarativo. Usar antes de ejecutar lint, de tocar
  mocks/MSW, de anadir una ruta nueva, o al depurar un 404/500 fantasma o un fallo de
  npm run verify:all.
---

# Skill · Guards y trampas del frontend

Todo esto ya ha costado horas al equipo. Léelo **antes** de pelearte con el síntoma.

---

## 1. Biome: nunca desde la raíz del monorepo

**No hay `biome.json` en la raíz.** Si ejecutas `biome` desde ahí usa los defaults (tabs,
comillas dobles) y **destroza** el formato de `apps/web`, que usa espacios y comillas
simples. El diff resultante toca cientos de archivos que no son tuyos.

```bash
# MAL
cd frontend && npx biome check --write .

# BIEN
cd frontend/apps/web && npx biome check --write .
# o, desde frontend/
npm run lint
```

---

## 2. MSW y el Service Worker que se muere

En beta, buena parte de la app la sirve MSW desde un Service Worker. El navegador **mata un
SW inactivo (~30 s)** y al revivir su registro de clientes arranca vacío → las peticiones se
escapan al backend real → 404 → *"No se pudo cargar…"*.

**No basta con volver a llamar a `worker.start()`**: MSW guarda su `readyState` en el JS de
la página y sale por la puerta de atrás con *"redundant worker.start()"*. Hay que
re-anunciarse:

```js
(navigator.serviceWorker.controller ?? registration.active).postMessage('MOCK_ACTIVATE')
```

Ver `apps/web/lib/api/mocks/browser.ts`.

---

## 3. Mock vs real es selectivo por módulo

`apps/web/shared/auth/real-app-modules.ts` decide qué rutas van al backend real.

⚠️ **Los patrones no están anclados por defecto.** `season/:id` sin `$` captura también
`season/:id/visibility`. Un patrón mal escrito manda al backend real una ruta que debía
mockearse (o al revés) y produce **404 fantasma**.

Al depurar un 404 raro, mirar aquí antes que en el handler.

---

## 4. Handlers MSW y la URL base

Los handlers deben resolver con **`getApiBaseUrl()`**, nunca leyendo `process.env` directo.
Si no, MSW no intercepta en modo proxy.

---

## 5. Un 500 del backend no debe tumbar la pantalla

Ya pasó: la lista de temporadas devolvió 500, la app se quedó con lista vacía y el layout
entró en **bucle infinito de redirecciones** (React #185).

> Los estados de error tienen que ser **estados**, no excepciones.

Toda pantalla necesita su rama de error renderizable.

---

## 6. El registro de rutas es declarativo

`apps/web/lib/routes/config.ts` es la fuente de verdad. **No se escanea el filesystem.**

```bash
# Ruta nueva:
# 1. declararla en lib/routes/config.ts
# 2. npm run routes:gen
```

- `lib/routes/gen.ts` **NUNCA** se edita a mano.
- Una ruta declarada como `app-screen` **con `slice`** exige el trío
  view / container / contract. Si la pantalla aún no lo tiene, decláralla **sin** `slice`.
- **B9**: nada de rutas literales (`/season/...`). Usa los builders:
  `withSeasonSlug(ROUTES.app.season.bySeason.plan(), slug)`.
  El guard también detecta la ruta escrita **dentro de un comentario**.

---

## 7. Design system: las variantes reales, no las que te suenan

| Componente | Válido | Inválido (aunque exista en otros proyectos) |
|---|---|---|
| `Button` | `primary` · `secondary` · `danger` · `ghost` · `link` | `outline`, `default` |
| `Text` | prop **`tone`** | prop `variant` |
| analytics | `eventId` debe existir en `shared/analytics/events.ts` (unión tipada cerrada) | inventarse un id |

---

## 8. B1 — una feature no importa de otra feature

El cableado entre features va en `components/` (capa de composición).
Ejemplos reales: `components/seasons/siku-plan-chat.tsx`,
`components/seasons/seasons-creator-with-auth.tsx`.

---

## 9. CI ejecuta los scripts desde la raíz

Si añades un script en `apps/web`, añade **también** su passthrough en el `package.json`
raíz o CI morirá con *"Missing script"*.

---

## 10. Orden de comandos para verificar

```bash
cd frontend
npm run typecheck        # 0 errores
npm run lint             # Biome, desde el subproyecto
npm run verify:all       # tokens, boundaries, route-slice, rutas, view-authoring
cd apps/web && npx vitest run
```

El hook de **pre-push** ejecuta `verify:all` sobre **todo el árbol**, incluidos archivos que
no son tuyos. Si falla por trabajo ajeno en curso: **no lo borres ni lo apartes** — dilo, o
trabaja en un worktree (`git worktree add ../tv-<tarea> <rama>`).

---

## 11. Verificar en beta

- App: `https://beta.trainingview.es` (rutas con locale: `/es/...`)
- API: `https://beta-api.trainingview.es`

Playwright con **`py -3`** (no `python`). Haz los fetch **dentro de la página**
(`page.evaluate` + `fetch`): Cloudflare bloquea clientes HTTP externos y devuelve 403
engañosos.

Al probar un endpoint sin sesión:
**401 = existe** · **404 = no desplegado** · **500 = roto**.

Las variables `NEXT_PUBLIC_*` se **hornean en build**: cambiarlas exige redeploy.
