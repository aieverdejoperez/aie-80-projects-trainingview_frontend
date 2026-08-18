# Sincronizar beta: 37 endpoints que ya existen y la app sigue mockeando

**Para:** Carles · **De:** Laurent · **Fecha:** 2026-08-10
**Verificado contra:** `https://beta-api.trainingview.es/swagger/v1/swagger.json` (128 rutas, 147 operaciones) y `origin/beta` @ `797d129d`.

---

## 0. El diagnóstico, en una frase

**No falta código. Falta enchufarlo.**

Antes de escribir esto comprobé lo que creía que era el problema y resultó no serlo:

- Todo lo que hemos diseñado **está mergeado en `beta`**. Verifiqué commit a commit: los rediseños de sesión, biblioteca, mis coaches, mi equipo, material — todos son ancestros de `origin/beta`.
- El backend **tiene mucho más de lo que el frontend cree**. El OpenAPI que teníamos commiteado iba por 95 rutas; el AppApi desplegado sirve **128**.

Lo que pasa es que la app llega a beta con casi todo resuelto por **MSW**, no por el backend. Por eso se ve "a medias": las pantallas están, pero enseñan datos inventados o estados vacíos en vez de los datos reales que el backend ya sabe dar.

La palanca es `NEXT_PUBLIC_REAL_APP_MODULES`. Hoy beta hornea (`docker-compose.yml` en `origin/beta`):

```
auth, onboarding, user-profile, user-contracts, training-session, planning, user-relations
```

Siete módulos de los ocho declarados — sólo `siku` queda fuera, y con motivo (va por su propio servicio).

Todo lo que no esté en esa lista —y todo endpoint que no esté declarado en `shared/auth/real-app-modules.ts`— sale de un mock.

---

## 1. Hecho ya (no lo repitas)

Commit **`3154d99a`** en `laurent`, pendiente de que lo subas:

- **`api-spec/app-api.json` al día**: de 95 a 128 rutas. Ese fichero es, según su propia cabecera, *la fuente de verdad de qué es real*. Mientras estuvo desfasado, cualquiera que preguntara "¿esto ya tiene backend?" recibía un **no que era mentira** — y por eso hay contratos nuestros que dicen "⚠️ GAP BACKEND" sobre endpoints que llevan semanas funcionando.
- **`lib/api/generated/` regenerado**. Esto además arregla un CI que ya estaba en rojo: `api:gen:check` regenera y compara byte a byte, y el generado commiteado no era lo que produce su propio spec. Los ficheros de back-office venían con tabuladores y comillas dobles — Biome ejecutado desde la raíz del monorepo, la trampa de CLAUDE.md §3. Su spec no lo toqué y aun así el generado cambiaba: llevaba tiempo derivado.

---

## 2. Cómo se enchufa un módulo (el procedimiento, una vez)

Para cada apartado de abajo, el trabajo es siempre el mismo:

1. **Ver la forma real.** El spec no publica el esquema de respuesta de varios de estos endpoints (van sin metadata de tipo), así que hace falta una llamada autenticada:
   ```
   GET https://beta-api.trainingview.es/api/v1/<ruta>   con sesión
   ```
2. **Alinear el contrato Zod** de `features/<x>/api/contracts/` con esa forma. Son `.strict()`: un campo de más revienta el parseo, y ése es justo el fallo que queremos que salte en dev y no en producción.
3. **Declarar las rutas** en `MODULE_REAL_PATHS` de `shared/auth/real-app-modules.ts`. Ancla con `$` y cualifica por método cuando el prefijo mezcle rutas reales y frontend-first — `activities` a secas también casa `activities/catalog`, que **no** existe.
4. **Añadir el módulo** a `NEXT_PUBLIC_REAL_APP_MODULES` en `docker-compose.yml`.
5. **Verificar en beta**: `401` = existe · `404` = no desplegado · `500` = roto. Los fetch, **dentro de la página** (`page.evaluate` + `fetch`): Cloudflare devuelve 403 a los clientes HTTP externos.

> **Regla de oro:** un módulo a la vez, con su commit. Si algo se rompe, se sabe qué lo rompió y se revierte una línea del env, no un merge.

---

## 3. Lo que falta, por apartados

### 3.1 · Perfil de atleta — **PRIORIDAD 1**

Es lo que más se nota vacío y es lo que más completo tiene el backend.

| Método | Endpoint |
|---|---|
| GET | `/api/v1/users/me/athlete-profile` |
| POST | `/api/v1/users/me/athlete-profile/disciplines` |
| DELETE | `/api/v1/users/me/athlete-profile/disciplines/{id}` |
| PUT | `/api/v1/users/me/athlete-profile/disciplines/{id}/zones` |
| PUT | `/api/v1/users/me/athlete-profile/disciplines/{id}/exercise-configurations` |
| POST | `/api/v1/users/me/athlete-profile/disciplines/{id}/keep-as-custom` |
| POST | `/api/v1/users/me/athlete-profile/disciplines/{id}/update-from-system` |

**Qué tenemos:** `features/user-profile/` con 3 contratos y 4 mocks, y **0 views**. `features/account/` tiene `athlete-profile-container.tsx`. O sea: el cableado empezado, la pantalla no.

**Qué falta:**
- La pantalla del perfil de atleta: **disciplinas** que practica y, por cada una, sus **zonas** de entrenamiento.
- Las zonas son editables (`PUT .../zones`) y tienen dos orígenes: las del sistema y las personalizadas. De ahí `keep-as-custom` y `update-from-system` — cuando el catálogo cambia sus zonas, el atleta decide si se queda las suyas o adopta las nuevas. **Eso es una pantalla con una decisión real y hoy no existe.**
- `exercise-configurations`: la configuración por ejercicio dentro de una disciplina.

**Ojo:** `user-profile` ya está activo en beta, pero sólo declara `users/me/profile` y `users/me/sports`. **`users/me/athlete-profile` no casa con ninguno de los dos** — hay que añadirlo a mano al módulo.

---

### 3.2 · Apartado de entrenador — **PRIORIDAD 1**

| Método | Endpoint | Estado |
|---|---|---|
| GET | `/api/v1/coach/roster` | sin declarar |
| GET | `/api/v1/coach/templates` | sin declarar |
| GET | `/api/v1/planning/my-team` | sin declarar |
| GET | `/api/v1/planning/my-coaches` | sin declarar |

**Qué tenemos:** `/season/[slug]/my-team` y `/season/[slug]/my-coaches` rediseñadas enteras la semana pasada, con contrato estricto, mocks con estado y todas las acciones cableadas (invitar, reenviar, cancelar, permisos, aceptar/rechazar, finalizar relación).

**El detalle incómodo:** los dos contratos llevan escrito en la cabecera *"⚠️ FRONTEND-FIRST · GAP BACKEND: el AppApi NO expone hoy ningún endpoint de equipo/roster"*. **Es falso.** Lo era cuando se escribió; hoy los dos endpoints responden 401, o sea que existen. Hay que corregir esa cabecera y alinear los contratos con la forma real.

**`coach/roster` y `coach/templates` no los consume nadie todavía.** Es el roster del entrenador servido por backend — probablemente lo que debería alimentar `/athletes`, que hoy va 100% de mocks (`athletes` da 404: ese prefijo no existe, el bueno es `coach/roster`).

---

### 3.3 · Relaciones atleta↔coach — **PRIORIDAD 1** (esto ya lo hiciste tú, y yo no me enteré)

| Método | Endpoint | Estado |
|---|---|---|
| GET, POST | `/api/v1/user-relations` | **real y activo** |
| GET | `/api/v1/user-relations/{relationId}` | **real y activo** |
| POST | `/api/v1/user-relations/{relationId}/accept` | **real y activo** |
| POST | `/api/v1/user-relations/{relationId}/reject` | **real y activo** |
| GET | `/api/v1/users/search` | **real y activo** |

El módulo `user-relations` está declarado en `MODULE_REAL_PATHS` **y** encendido en `docker-compose.yml`. Funciona hoy en beta.

**El problema es mío, no tuyo.** En `my-coaches` modelé a mano las solicitudes entrantes de coach —con aceptar y rechazar— contra un contrato inventado (`planning/my-coaches/requests/{id}/decision`) que no existe en ninguna parte. El modelo bueno es `user-relations`, con su búsqueda de usuarios incluida.

**Qué hacer:** tirar mi modelo de solicitudes y reconstruir esa parte de `my-coaches` sobre `user-relations`. Si prefieres, lo hago yo — es código mío y sé exactamente qué hay que quitar.

---

### 3.4 · Permisos: qué ve cada coach de ti — **PRIORIDAD 2**

| Método | Endpoint |
|---|---|
| POST | `/api/v1/training-access-contracts` |
| GET | `/api/v1/training-access-contracts/{contractId}` |
| POST | `/api/v1/training-access-contracts/{contractId}/rules` |
| POST | `/api/v1/training-access-contracts/{contractId}/rules/{ruleId}/confirm` |

En `my-coaches` inventé un modelo de acceso de cuatro permisos (plan · actividades · métricas · salud) porque no había backend. **Lo hay, y es más rico:** contratos de acceso con reglas y confirmación de la otra parte, que es lo correcto — ceder tus datos de salud debería requerir que las dos partes lo confirmen, no una casilla unilateral.

Mi modelo de cuatro booleanos **hay que tirarlo** y sustituirlo por éste. Cuanto antes se haga, menos código escrito encima de una invención.

---

### 3.5 · Inicio / dashboard — **PRIORIDAD 2**

`GET /api/v1/home/dashboard` — existe, sin declarar.

**Qué tenemos:** `features/home/` con el dashboard del entrenador rediseñado contra Figma (`19681:28040`), 2 contratos y 3 mocks. La pantalla está; los datos son inventados.

---

### 3.6 · Rendimiento y métricas — **PRIORIDAD 2**

| Método | Endpoint |
|---|---|
| GET | `/api/v1/performance/summary` |
| GET | `/api/v1/metrics/{ownerUserId}` |
| GET | `/api/v1/sports-catalog/metrics/volume` |

`features/performance/` tiene 1 view, 1 contrato y 3 mocks. `metrics/{ownerUserId}` es interesante: métricas **de otro usuario**, o sea el entrenador mirando a su atleta.

---

### 3.7 · Catálogo de ejercicios — **PRIORIDAD 2**

`GET /api/v1/sports-catalog/exercises` — existe, sin declarar.

El catálogo de deportes y disciplinas ya es real (`training-session` los declara). Los **ejercicios** no. Es lo que debería alimentar el editor de sesión y la biblioteca, que hoy se los inventan.

---

### 3.8 · Integraciones — **PRIORIDAD 3**

| Método | Endpoint |
|---|---|
| GET | `/api/v1/integrations` |
| GET | `/api/v1/integrations/{provider}/auth-url` |
| POST | `/api/v1/integrations/{provider}/link` |
| DELETE | `/api/v1/integrations/{provider}` |

`/settings/integrations` existe con su contrato y sus mocks. El OAuth completo está en backend: pedir URL, enlazar, desenlazar.

---

### 3.9 · Monitorización en directo — **PRIORIDAD 3**

| Método | Endpoint |
|---|---|
| GET, DELETE | `/api/v1/monitoring/live/{pin}` |
| POST | `/api/v1/monitoring/live/{pin}/telemetry` |

`features/monitoring/` es de lo más grande que tenemos sin conectar: **6 views, 6 contratos, 16 mocks**. El backend sirve sesión en directo por PIN y telemetría.

---

### 3.10 · Facturación — **PRIORIDAD 3**

`POST /api/billing/checkout` · `POST /api/billing/portal` · `POST /api/billing/webhook`

Ojo al prefijo: **`/api/billing/...`, sin `/v1`**. Si se declara con `/v1` no casa nunca.

`features/business/` tiene 6 views y 16 mocks, y hay un commit reciente tuyo de cobro. Esto es lo que lo hace real.

---

### 3.11 · Visibilidad

`GET /api/v1/visibility` — existe y no está declarado, aunque los `PUT visibility/*` sí lo están en `user-contracts`. Falta el GET: se puede escribir la visibilidad pero se lee de un mock. **Eso se contradice solo** y es el tipo de cosa que produce el bug de "lo guardo y al recargar vuelve a lo de antes".

---

## 4. Lo que NO tiene backend (que siga en mock, y sin disimular)

Para que nadie pierda el tiempo buscándolos — comprobado, dan **404**:

`activities/catalog` · `athletes`, `athletes/groups`, `athletes/requests` · `messaging/threads` · `seasons` y `plans` a secas (los buenos son `training/seasons` y `training/planifications`) · `profile` y `account/profile` (el bueno es `users/me/profile`).

Estas pantallas seguirán siendo maqueta. **Está bien que lo sean**, pero conviene que el contrato lo diga de verdad, que es justo lo que a mí me falló: escribí "no hay backend" y lo había.

---

## 5. Orden recomendado

| # | Apartado | Coste | Por qué en ese orden |
|---|---|---|---|
| 1 | Perfil de atleta + zonas | Alto | Es lo que se ve vacío y lo que más pide Laurent |
| 2 | `home/dashboard` | **Bajo** | Pantalla hecha; sólo faltan los datos. Victoria rápida y muy visible |
| 3 | `my-team` / `my-coaches` | Medio | Contratos ya escritos, sólo alinear la forma |
| 4 | Solicitudes sobre `user-relations` | Medio | Quitar mi modelo inventado antes de que crezca encima |
| 5 | `training-access-contracts` | Medio | Ídem: cuanto antes, menos código sobre una invención |
| 6 | `coach/roster` → `/athletes` | Alto | Hoy 100% inventado |
| 7 | Ejercicios, rendimiento, integraciones | Medio | |
| 8 | Monitorización, facturación | Alto | Lo más grande y lo menos urgente |

---

## 6. Comprobaciones que no te puedes saltar

- **`npm run api:gen:check`** antes de subir. Ya te lo dejo en verde; si vuelves a hacer `api:spec:pull`, regenera con `npm run api:gen` o CI se cae.
- **`npm run verify:all`** desde `frontend/`.
- **Biome siempre desde el subproyecto** (`apps/web`), nunca desde la raíz del monorepo. La deriva del generado que arreglé venía justo de ahí.
- **Un módulo, un commit.** Revertir tiene que ser una línea del env.

---

## 7. Lo que necesito de vosotros

**Un usuario de prueba de beta.** Sin sesión sólo veo la landing: no puedo auditar ni una pantalla autenticada ni leer la forma real de las respuestas. Es el bloqueo de los pasos 2 y 3 de §2 para todos los apartados.

Y un aviso de higiene: hay **9 líneas sin commitear en `apps/web/app/theme.css`** en el árbol compartido. Beta también toca ese fichero, así que nadie puede actualizar su rama sin arriesgarse a llevárselas por delante. Que quien las tenga las commitee o las aparte.
