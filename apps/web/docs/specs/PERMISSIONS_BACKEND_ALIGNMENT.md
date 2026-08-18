# Invitaciones y permisos — auditoría y guía de conexión con backend

**Para:** quien implemente autorización y consentimiento en el AppApi, y quien decida el
producto.
**Estado:** frontend con contrato + mock + tests. Backend: **cero endpoints**.
**Ámbito:** todas las vías por las que alguien entra en la vida de otro, y todo lo que
regula qué ve de quién.

Este documento tiene dos mitades. La primera es una **auditoría honesta de lo que hay
hoy** — incluido lo que está roto o es mentira. La segunda es el **modelo de permisos**
que se ha declarado para taparlo, con sus endpoints y lo que el backend tiene que validar.

---

## 1. Resumen en cinco frases

1. **Ningún permiso gobierna nada hoy.** El atleta puede declarar qué cede a cada coach
   (`CoachAccess`: plan, actividades, métricas, salud), pero **ese dato no lo lee ningún
   consumidor**: ni el roster, ni el calendario, ni el plan, ni el rendimiento, ni las
   facturas. Es un formulario decorativo.
2. **El entrenador ve a cualquiera escribiendo `?athlete=<id>` en la URL.**
   `lib/coaching/subject.ts` lee ese parámetro y lo reenvía al servidor sin comprobar
   nada. No hay una sola comprobación de relación en el cliente.
3. **La única "puerta" del cliente se abre desde `localStorage`.**
   `lib/coaching/use-viewer-role.ts` decide `isCoach` dando prioridad a
   `localStorage['tv_active_role_v1']` sobre el rol del backend. Editar esa clave basta.
4. **No existe rastro de acceso a datos de salud.** Ni un campo, ni un endpoint, ni una
   mención en ningún contrato. Un entrenador puede leer el peso, el sueño y las lesiones
   de un atleta y no queda constancia en ninguna parte.
5. **Las invitaciones no eran simétricas.** Las de coaches y equipo caducan, se reenvían
   y se cancelan; las de deportistas no tenían ninguna de las tres, y ninguna decía qué
   acceso concedía al aceptarse.

> **Lo importante:** nada de lo anterior es un fallo de UI. Es un hueco de modelo. La
> autorización de verdad la hace el backend, y hoy el frontend ni siquiera le dice qué
> tiene que exigir. Este documento es ese encargo.

---

## 2. Auditoría — vías de alta (quién entra en la vida de quién)

Once vías. Marcadas ✅ lo que ya estaba bien, ⚠️ lo incompleto, ❌ lo roto.

| # | Vía | Dónde | ¿Declara destino? | ¿Declara permiso? | Caduca / reenvía / cancela |
|---|---|---|---|---|---|
| 1 | Atleta invita a un **coach** | `features/planning/my-coaches/components/invite-coach-modal.tsx` → `POST planning/my-coaches/invitations` | ✅ **arreglado en esta entrega** (`target`: `coaching` \| `season`) | ✅ `access` (ya existía) | ✅ / ✅ / ✅ |
| 2 | Atleta acepta **solicitud de coach** | `my-coaches-view.tsx` → `POST planning/my-coaches/requests/{id}/decision` | ⚠️ sin destino | ✅ **arreglado** (`requestedScopes`; antes el mock lo fijaba a mano) | — / — / ⚠️ no caduca |
| 3 | Coach invita a un **deportista** | `features/athletes/components/athlete-invite-dialog.tsx` → `POST athletes/invitations` | ✅ ya lo hacía (`target`: `coaching` \| `group`) — **es el patrón que se ha replicado** | ✅ **arreglado** (`requestedScopes`) | ✅ **declarados** (`expiresAtUtc`, `/resend`, `DELETE`) |
| 4 | Coach invita **a un grupo** | mismo diálogo con `initialGroupId` | ✅ | ✅ | ✅ (mismo endpoint) |
| 5 | Coach invita **a su equipo** | `features/planning/my-team/components/invite-member-modal.tsx` → `POST planning/my-team/invitations` | ❌ **la cabecera dice "al equipo de la temporada" pero el cuerpo NO lleva `seasonId`** | ⚠️ `role` + `permission` (`edit`\|`view`), vocabulario propio y distinto | ✅ / ✅ / ✅ |
| 6 | **Unirse a un grupo** | `athlete-groups-view.tsx:235` `athletes.groups.join` | ❌ **BOTÓN MUERTO**: sin `onClick` y sin endpoint. Emite analítica igualmente | — | — |
| 7 | **Mensaje al grupo** / **Ajustes** | `athlete-group-detail-view.tsx` | ❌ dos botones muertos → ✅ **arreglados en esta entrega** | — | — |
| 8 | **Onboarding pro**: invitar al primer deportista | `features/onboarding/components/pro-invite-view.tsx` → `POST onboarding/coach/invite-link` | ❌ **enlace abierto** (`/inv/{code}`): cualquiera con el enlace entra, sin grupo, sin temporada, sin permiso | ❌ ninguno | ⚠️ `expires_at` existe; **no hay revocación, regeneración ni listado**. "Gestionar enlace", "Descargar QR" y los dos botones de compartir están **muertos**. **Y la ruta `/inv/{code}` NO EXISTE en `app/`**: el enlace que se copia no lleva a ninguna parte |
| 9 | **Social Training**: unirse a grupo / reto / evento | `features/social-training/*` | ⚠️ el destino es el propio recurso | ❌ ninguno: unirse es inmediato, sin aprobación | ❌ retos sin "leave" |
| 10 | **Train-Link**: propuestas | `features/train-link/proposals` | ✅ `coachId` + `athleteId` | ❌ ninguno | ⚠️ estado `expired` **sin ningún campo ni mecanismo que lo produzca**. El container envía `'coach-placeholder'` y `priceCents: 0` |
| 11 | **Visor en vivo por PIN** | `features/monitoring/live/api/contracts/live-telemetry.contract.ts` | — | ❌ **endpoint PÚBLICO sin auth**: cualquiera con el PIN ve frecuencia cardíaca en directo | ❌ **no hay endpoint para rotar ni revocar un PIN** |

### 2.1 Lo que se ha arreglado en esta entrega

- **#1** — el destino de la invitación a un coach (`CoachInvitationTarget`) y su UI.
- **#2** — `CoachRequest.requestedScopes`: aceptar concede lo que la solicitud pedía, no
  lo que estaba escrito a mano en el mock.
- **#3/#4** — `requestedScopes` en la invitación a deportistas + la UI que lo declara, y
  el ciclo de vida que faltaba (`expiresAtUtc`, reenviar, cancelar).
- **#7** — los dos botones muertos del detalle de grupo.
- Y el **modelo de permisos** de la §3, que es lo que hace que todo lo anterior signifique
  algo.

### 2.2 Lo que sigue roto y NO se ha tocado

Se dice aquí porque vale más saberlo que arreglar la mitad en silencio:

- **#6 · Unirse a un grupo es un botón muerto** que además emite analítica. Falta
  `POST athletes/groups/{id}/join` y decidir si un grupo público admite entrada directa o
  requiere aprobación del propietario.
- **#8 · El enlace de invitación del onboarding no lleva a ninguna parte.** No existe la
  ruta `/inv/{code}` en la aplicación, y no hay forma de revocar un enlace ya repartido.
  Es la vía de alta más abierta del producto y la menos gobernada.
- **#5 · La invitación al equipo no transporta la temporada** a la que dice invitar.
- **#10 · Train-Link manda identificadores de relleno** al servidor.
- **#11 · El visor en vivo expone frecuencia cardíaca sin autenticación** y su PIN no se
  puede revocar.
- **Vocabularios paralelos**: `CoachAccess` (4 booleanos), `TeamPermission`
  (`edit`\|`view`), `GroupMemberRole`, `season-visibility`, `activity-visibility`. Sólo el
  primero se ha unificado con `shared/permissions`; los demás siguen sueltos.

---

## 3. El modelo de permisos

### 3.1 Vocabulario — `shared/permissions/access-scopes.ts`

Cuatro ámbitos, en orden de sensibilidad: `plan` · `activities` · `metrics` · `health`.

Vive en `shared/` **a propósito**: es lo único que permite que la feature que concede el
permiso y las features que exponen los datos hablen del mismo concepto sin importarse
entre ellas (guard B1). Mientras estuvo encerrado en `planning/my-coaches`, el resto de la
aplicación **no podía ni nombrarlo**, y por eso nadie lo leía.

- `DEFAULT_ACCESS_SCOPES` = `['plan', 'activities']`. **La salud nunca entra por omisión.**
- `SENSITIVE_SCOPES` = `['health']`. Categoría especial (RGPD art. 9): sobre estos ámbitos
  hay que registrar quién accedió y cuándo.
- `SCOPE_BY_READ` traduce cada lectura de datos ajenos al ámbito que consume. Es la tabla
  que el backend necesita para saber qué exigir en cada endpoint sin que cada feature se
  lo invente.

### 3.2 La concesión — `features/permissions/api/contracts/access-grants.contract.ts`

Una **concesión** responde a las cinco preguntas: **qué** se concede (`scopes`), **a
quién** (`granteeId` + `granteeRole`), **sobre quién** (`subjectId`), **desde cuándo**
(`grantedAtUtc`) y **hasta cuándo** (`expiresAtUtc`). Más `origin`/`originRef` (de dónde
nació, para que muera cuando muera su causa) y `lastAccessAtUtc` (la última vez que se
usó, que es lo que convierte la pantalla en una decisión y no en un inventario).

| Método | Ruta | Para qué | Códigos |
|---|---|---|---|
| `GET` | `access/grants` | Quién me ve (`granted`) y a quién veo (`received`) | 200 |
| `POST` | `access/grants` | **Conceder** | 201 · **409** si ya hay una activa para (sujeto, destinatario, origen) |
| `PATCH` | `access/grants/{id}` | Recortar ámbitos o poner caducidad | 200 · **403** si no eres el sujeto · 404 |
| `DELETE` | `access/grants/{id}` | **Revocar** (idempotente) | 204 · 404 |
| `GET` | `access/grants/{id}/audit` | Rastro de lecturas sensibles | 200 · **403** si no eres el sujeto |

Reglas que la batería de aceptación
(`features/permissions/api/mocks/access-grants.handlers.test.ts`, 14 tests) fija:

1. **Unicidad por (sujeto, destinatario, origen).** Sin ella, aceptar dos veces la misma
   invitación deja dos concesiones y revocar una parece no hacer nada.
2. **Revocar no borra**: marca `revoked`, vacía `scopes` y conserva el registro, porque el
   rastro de accesos apunta a él. Borrarlo haría desaparecer la prueba.
3. **Idempotencia de la revocación**: dos `DELETE` seguidos no cambian `revokedAtUtc`.
4. **El estado lo calcula el servidor.** Deducir "caducada" comparando en el cliente
   significa que un reloj mal puesto concede acceso.
5. **`expiresAtUtc` es nullable pero nunca opcional**: "no caduca" tiene que poder decirse
   con palabras en la interfaz, y con el campo opcional sería indistinguible de "el
   backend no lo mandó".
6. **El rastro es del sujeto**, no del que mira: 403 para el destinatario.

### 3.3 Las invitaciones transportan el permiso

Aceptar **es** el momento en que se otorga. El servidor debe crear la concesión al aceptar:

| Al aceptar… | El servidor crea | `origin` | `originRef` | `scopes` |
|---|---|---|---|---|
| `POST athletes/requests/{id}/decision` con `accept` | 1 concesión | `invitation` o `request` | id de la solicitud | `AthleteRequest.requestedScopes` |
| invitación de coach aceptada | 1 concesión | `invitation` | id de la invitación | `InviteCoachRequest.access` traducido al vocabulario |
| `POST planning/my-coaches/requests/{id}/decision` con `accept` | 1 concesión | `request` | id de la solicitud | `CoachRequest.requestedScopes` |

Y debe **revocarla** cuando muera su causa: terminar la relación
(`DELETE planning/my-coaches/{id}`), salir del grupo, salir del equipo.

**Con `target.kind = 'season'`, el acceso al plan alcanza SÓLO esa temporada.** Si no, el
selector de destino es decorativo y "Plan" concede el plan de todas.

---

## 4. Lo que el backend TIENE que validar (el encargo)

Esta es la parte que no puede quedarse en el cliente. Un permiso comprobado en el
navegador se salta editando `localStorage`.

### 4.1 Regla general

> **Todo endpoint que devuelva datos de una persona distinta del usuario autenticado debe
> exigir una concesión activa que cubra el ámbito de esa lectura.** No basta con que el
> id exista. No basta con que el peticionario sea "entrenador". Tiene que ser
> entrenador **de esa persona**, con **ese ámbito**, **ahora**.

El parámetro `?athleteId=` **filtra, no autoriza**. Hoy es la llave maestra del producto.

### 4.2 Endpoint a endpoint

| Endpoint | Expone de otro | Ámbito exigido | Hoy dice algo sobre autorización |
|---|---|---|---|
| `GET athletes` | Roster: carga, cumplimiento, impagos | relación de coaching | ❌ **no** |
| `GET athletes/{id}` | Ficha: temporada, pagos, ingresos | `activities` | ❌ **no** |
| `GET athletes/{id}/week` | Semana con sesiones | `plan` | ❌ **no** |
| `GET season/plan-detail?athleteId=` | Plan completo | `plan` | ✅ sí (3 líneas de comentario) |
| `GET season/plan-versions?athleteId=` | Versiones del plan | `plan` | ❌ **no** |
| `GET planning/sessions?athleteId=` | Sesiones | `plan` | ❌ **no** |
| `GET planning/calendar-view?athleteId=` | Calendario | `plan` | ❌ **no** |
| `GET session-scope` | Ámbito atleta/grupo | `plan` | ✅ sí (dos 403 documentados) |
| `GET performance` | KPIs, PMC, zonas | `metrics` | ❌ **no** |
| `GET business/invoices?clientId=` | Facturas con datos fiscales | propiedad del coach | ❌ **no** |
| `GET business/clients` | LTV, riesgo de fuga | propiedad del coach | ❌ **no** |
| `GET planning/my-team` | Cumplimiento de cada miembro | `activities` | ❌ **no** |
| wellness / salud | Peso, sueño, fatiga, lesiones | `health` **+ registro de auditoría** | ❌ **no** |
| `GET monitoring/live/{pin}` | Frecuencia cardíaca en vivo | **hoy: NINGUNO, es público** | declara que no hay auth |

Nótese la escala: antes de esta entrega había **tres líneas de comentario** en dos
contratos pidiendo autorización, y **ninguna de las tres mencionaba `CoachAccess`**. El
modelo de consentimiento del atleta y el de autorización del backend no se citaban en
ningún fichero del repositorio.

### 4.3 Auditoría de datos sensibles

Cada lectura que consuma un ámbito de `SENSITIVE_SCOPES` debe escribir una entrada:
`grantId`, `scope`, `actorId`, `accessedAtUtc`, `resource`. Se sirve por
`GET access/grants/{id}/audit` **sólo al sujeto**.

No es una funcionalidad "nice to have": es lo que permite contestar "¿quién ha mirado mi
peso?", que hoy no tiene respuesta posible ni en el cliente ni en el servidor.

---

## 5. Plan de conexión

Endpoint a endpoint, como en mensajería. El interruptor es
`shared/auth/real-app-modules.ts`.

1. **`GET access/grants`** → la lista de permisos deja de ser mock. Se ve enseguida si
   `status`, `expiresAtUtc` y `lastAccessAtUtc` están bien.
2. **`DELETE access/grants/{id}`** → revocar de verdad. **Verifica aquí la idempotencia y
   que la concesión NO se borra.**
3. **`POST access/grants`** → conceder. **Verifica la unicidad**: dos llamadas iguales,
   la segunda debe responder 409, no crear otra.
4. **`PATCH access/grants/{id}`** → recortar. Verifica el 403 desde el destinatario.
5. **Empezar a EXIGIR la concesión** en los endpoints de la §4.2, empezando por los de
   `health`. Este paso rompe cosas a propósito: hasta aquí, todo lo anterior es
   contabilidad; a partir de aquí, es autorización.
6. **`GET access/grants/{id}/audit`** → el rastro.

---

## 6. Cómo verificarlo

```bash
cd apps/web && npx vitest run features/permissions
```

Contra el backend real, esos mismos tests son la comprobación: apunta
`NEXT_PUBLIC_API_BASE_URL` a la API y quita el `server.use(...)` del mock.

Al probar un endpoint sin sesión: **401 = existe · 404 = no desplegado · 500 = roto**.
Al probarlo CON sesión pero sin relación con el sujeto: **403 = está bien implementado ·
200 = el agujero sigue abierto**.

---

## 7. Decisiones tomadas y su porqué

| Decisión | Porqué |
|---|---|
| El vocabulario vive en `shared/`, no en una feature | Encerrado en `my-coaches` nadie más podía nombrarlo, y por eso nadie lo leía (guard B1) |
| `scopes` es un array, no cuatro booleanos | Se puede comparar, intersecar y registrar en el rastro; cuatro booleanos hay que enumerarlos a mano y siempre falta uno |
| `expiresAtUtc` nullable pero no opcional | "No caduca" tiene que poder decirse; con opcional sería igual que "no me lo mandaron" |
| `origin` + `originRef` | Sin ellos, la concesión sobrevive a la relación que la justificaba |
| Revocar marca, no borra | El rastro de accesos apunta a la concesión: borrarla destruye la prueba |
| El estado lo calcula el servidor | Un reloj mal puesto en el cliente concedería acceso caducado |
| `lastAccessAtUtc` en la fila | Un acceso concedido hace ocho meses y nunca usado se retira sin pensarlo; uno usado ayer, no |
| Auditoría sólo de ámbitos sensibles | Auditar cada consulta del calendario es volumen para una pregunta que nadie hace |
| El rastro es del sujeto (403 al destinatario) | Si no, el entrenador consulta el registro de sus propios accesos para saber si le vigilan |
| La salud nunca por defecto | Conceder es un acto, no una omisión |

---

## 8. Lo que NO está hecho

- **Pantalla de permisos.** El modelo tiene contrato, mock, queries y tests, pero todavía
  no hay una pantalla "quién me ve / a quién veo". Es el siguiente paso natural y no
  requiere backend.
- **Los cinco puntos rotos de la §2.2**, empezando por el enlace de invitación del
  onboarding, que es la vía de alta más abierta del producto.
- **Unificar los vocabularios paralelos** (`TeamPermission`, `GroupMemberRole`,
  `season-visibility`, `activity-visibility`) con `shared/permissions`.
- **Que el frontend consuma la concesión.** Hoy sigue siendo el backend quien tiene que
  imponerla; el cliente aún no oculta lo que no puede ver. Es deliberado en este orden:
  esconderlo en el cliente antes de que el servidor lo impida daría una falsa sensación de
  arreglo.
