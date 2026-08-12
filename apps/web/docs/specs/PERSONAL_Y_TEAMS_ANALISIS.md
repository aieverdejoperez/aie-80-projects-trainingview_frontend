# Personal y Teams — qué son hoy, qué prometen y qué falta

**Para:** Laurent (producto), y quien luego reciba el encargo de diseño y el de ingeniería.
**Ámbito:** las dos pantallas del sub-nav de Temporada que gestionan personas —
`Teams` (`/season/[slug]/my-team`, R015) y `Personal` (`/season/[slug]/my-coaches`, R014)—
y todo lo que las une: invitaciones, permisos y autoría.
**Estado:** las dos son **frontend-first**. Ni un solo endpoint de los que usan existe en el
AppApi; todo lo que se ve sale de MSW. Verificado en el navegador contra `localhost:3100`
con rol `entrenador` el 2026-08-11.
**Rama:** `laurent` (diseño). Que un endpoint no exista **no es motivo para recortar**: es
motivo para declararlo. Este documento declara.

Tono y estructura calcados de `docs/specs/PERMISSIONS_BACKEND_ALIGNMENT.md`, que es su
antecedente directo y al que este texto actualiza en la parte de estas dos pantallas.

---

## Qué de esto YA ESTÁ CONSTRUIDO (11-08-2026, misma tarde)

Este documento se escribió por la mañana como diagnóstico. Por la tarde se ejecutó el
sobre del diseñador (§8). Lo que sigue **describe el estado anterior**: se conserva tal
cual porque el porqué de cada decisión sigue siendo la justificación de lo construido, y
porque lo que NO se hizo sigue estando descrito con precisión.

| § | Encargo | Estado |
|---|---|---|
| §5.2 | Personal agrupado por ÁMBITO (temporada / todo / sin declarar / pasados colapsados) | ✅ hecho |
| §1.3(1) | La cabecera dice qué es Personal frente a Teams | ✅ hecho |
| §6.D | Vocabulario cerrado de tipo de profesional (`shared/people`), y el modal de invitar sólo pide deportes a quien entrena | ✅ hecho — un nutricionista ya se puede dar de alta |
| §5.2 | Segunda pestaña «Quién ve qué»: matriz personas × 4 ámbitos, salud marcada | ✅ hecho |
| §4 / §6.F | Contrato y mock de `GET people/{personId}/activity` (`person-activity.contract.ts`) | ✅ declarado y mockeado |
| §7 #8 | «Mensaje» abre el hilo de esa persona, no el buzón entero | ✅ hecho |
| §7 #10 | «Volver a invitar» llega precargado | ✅ hecho |
| §7 #1 | El carril de atletas se retira de Personal y Teams hasta que sepan leer `?athlete=` | ✅ hecho |
| §2 / §6.B | Bandeja de invitaciones recibidas y landing `/invite/[token]` | 🚧 en curso |
| §4 | Autoría REAL en sesión, versión de plan y métrica | ❌ sigue siendo un hueco de modelo: es el encargo del ingeniero (§8) |
| §6.A | `personId` único que cruce coaches, atletas y concesiones | ❌ pendiente — es el hueco raíz |

---

## 0. Resumen en siete frases

1. **Teams es el roster del entrenador; Personal es el panel de consentimiento del
   atleta.** Son las dos caras del mismo hecho y **no se citan en ningún fichero**.
2. **Ninguna de las dos sabe en qué temporada está**, aunque las dos vivan dentro de
   `/season/[seasonSlug]/`. El mismo equipo y los mismos coaches salen en todas las
   temporadas.
3. **El invitado sigue sin tener dónde caer.** No existe bandeja de invitaciones
   recibidas, ni ruta de token, ni pantalla del lado del invitado. Aceptar sólo es
   posible desde dentro, y sólo en dos sitios.
4. **Los permisos de Personal se guardan y no los lee nadie.** Es exactamente la
   conclusión de `PERMISSIONS_BACKEND_ALIGNMENT.md` §1.1 y **sigue siendo cierta**: el
   modelo de concesiones (`features/permissions`) existe, tiene tests, y **no lo consume
   ni una sola pantalla**.
5. **No existe autoría en ningún sitio donde importa.** Quién programó la sesión, quién
   cambió el plan, quién anotó la métrica: no hay campo. Es un hueco de modelo, no de
   pantalla.
6. **Médicos y dietistas siguen en el lado equivocado**: `specialty` es un campo de
   `TeamStaff` y Personal no tiene ni siquiera dónde escribir "nutricionista".
7. **El carril de atletas se pinta encima de las dos pantallas y no hace nada.**

---

## 1. Qué son hoy, de verdad

### 1.0 Dónde vive cada una

`lib/nav/top-nav-config.ts:176-187` — dentro de la sección **Temporada**, en el grupo
separado por divisor: `Calendario · Planificación · Sesión │ **Teams · Personal** │
Performance`.

| | Teams | Personal |
|---|---|---|
| Ruta | `/es/season/[slug]/my-team` | `/es/season/[slug]/my-coaches` |
| Feature | `features/planning/my-team/` | `features/planning/my-coaches/` |
| Título en pantalla | «Equipo Endurance Pro» (`teamName`) | «Mis Coaches» |
| Declarada en | `lib/routes/config.ts:444-449` | `lib/routes/config.ts:450-458` |
| Query key | `['planning','my-team']` (`use-my-team.ts:27`) | `['planning','my-coaches']` (`use-my-coaches.ts:29`) |

> **Primer hallazgo, y no es menor.** Las dos claves de query **no llevan `seasonId`**, y
> los dos endpoints tampoco (`my-team.contract.ts:155-158`, `my-coaches.contract.ts:189-192`).
> Las pantallas están dentro de una temporada en la URL y son **globales** en los datos.
> El modal de Teams dice literalmente *«Le llegará un correo con el acceso al equipo de
> esta temporada»* (verificado en navegador) y el cuerpo que viaja
> (`InviteTeamMemberRequestSchema`, `my-team.contract.ts:162-174`) **no lleva `seasonId`**.
> Es el punto #5 de `PERMISSIONS_BACKEND_ALIGNMENT.md` §2, y sigue exactamente igual.

### 1.1 Teams (R015) — el roster del entrenador

**Qué modela.** Una unión discriminada por `role`
(`my-team.contract.ts:138-143`) con tres figuras que casi no comparten datos:

| Figura | Se mide por | Campos propios |
|---|---|---|
| `athlete` (L91-105) | **cumplimiento** contra el plan | `compliance{completed,planned,windowDays}`, `nextSession`, `sports` |
| `assistant_coach` (L108-121) | **qué puede tocar** | `permission: 'edit'\|'view'`, `coveredAthleteCount` |
| `staff` (L124-136) | **su función** | `specialty: string\|null` |

Común a los tres en `memberBase` (L46-64): `id`, `name`, `avatarUrl`, `status`
(`active`\|`invited`), `joinedAtUtc`, `email`, `invitedAtUtc`, `expiresAtUtc`.

**Endpoints declarados** (`my-team.contract.ts:8-12`, ninguno existe en backend):
`GET planning/my-team` · `POST planning/my-team/invitations` ·
`POST .../invitations/{id}/resend` · `PATCH planning/my-team/members/{id}` ·
`DELETE planning/my-team/members/{id}`.

**Qué hace la pantalla** (`my-team-view.tsx`). Cuatro secciones fijas —Atletas ·
Coaches asistentes · Staff · Invitaciones pendientes— con una barra de cumplimiento que
se pone roja por debajo del 60 % (`COMPLIANCE_ALERT`, L52). Acciones por fila: *Mensaje*,
*Ver calendario* (sólo atletas), *Permisos* (sólo asistentes), *Quitar*.

**La decisión que la sostiene es correcta**: una lista plana obligaría a comparar a un
atleta con un fisio, y no tienen nada que comparar. La unión discriminada es la forma
adecuada del dato.

### 1.2 Personal (R014) — el panel de consentimiento del atleta

**Qué modela.** Dos listas (`MyCoachesResponseSchema`, `my-coaches.contract.ts:179-186`):

- `coaches: Coach[]` (L99-137) — quién me entrena, con `relationship: 'active'|'invited'|'past'`,
  `access` (los cuatro permisos), `sessionsPlanned`, `since`, `lastActivityAtUtc`,
  `endedAtUtc`, `invitedAtUtc`, `expiresAtUtc`, `email`, `role` (texto libre) y `target`.
- `requests: CoachRequest[]` (L140-177) — solicitudes **entrantes** de coaches que quieren
  entrenarme, con `requestedScopes` (L169), `message`, `athleteCount`, `mutualCount`,
  `city`, `expiresAtUtc`.

**Endpoints declarados** (`my-coaches.contract.ts:9-14`, ninguno existe):
`GET planning/my-coaches` · `POST planning/my-coaches/invitations` ·
`POST .../invitations/{id}/resend` · `POST .../requests/{id}/decision` ·
`PATCH planning/my-coaches/{id}/access` · `DELETE planning/my-coaches/{id}`.

**Qué hace la pantalla** (`my-coaches-view.tsx:124-193`). Cuatro secciones por **estado**:
Solicitudes recibidas (con acento, arriba) · Coaches activos · Invitaciones enviadas ·
Relaciones anteriores. La fila de un coach activo lleva la tira «VE DE TI: Plan ·
Actividades · Métricas · Salud», con lo concedido en negro y lo retirado **tachado**
(`AccessRow`, L412-448) — que es la mejor decisión de las dos pantallas: enseñar lo que
alguien **no** ve tranquiliza tanto como enseñar lo que ve.

**Comprobado en navegador:** aceptar una solicitud mueve al coach a «activos» y el mock le
concede exactamente los `requestedScopes` que pedía (`my-coaches.handlers.ts:156-161`).
Invitar añade la fila a «Invitaciones enviadas» con caducidad a 14 días
(`my-coaches.handlers.ts:106-107`). Los dos modales de permisos guardan y la lista se
actualiza. **Dentro de la pantalla, todo funciona.** El problema es todo lo de fuera.

### 1.3 Verificación de las tres conclusiones del análisis anterior

#### ✅ (1) «Teams = mi equipo; Personal = quién me entrena y qué ve de mí» — **CIERTO**

Y los cuatro ámbitos separados están donde se dijo: `CoachAccessSchema`,
`my-coaches.contract.ts:48-59`, con el razonamiento textual en L45-47 —
*«el coach de fuerza necesita el plan pero no tiene por qué ver el peso ni el sueño»*.
El vocabulario **ya subió a `shared/`** (`shared/permissions/access-scopes.ts:31`), que es
lo que el documento de permisos pedía.

**Matiz que hay que añadir:** Personal no es sólo del atleta. Se pinta también con rol
`entrenador` (verificado), porque un entrenador también tiene entrenador. Pero entonces
**Personal y Teams enseñan a la misma persona dos listas de personas sin ninguna relación
entre sí**, y nada en la interfaz explica que una es «los que me ven a mí» y otra «los que
yo veo». El único texto que lo dice está en un comentario de código.

#### ✅ (2) «El invitado no tiene dónde caer» — **CIERTO, y peor de lo descrito**

No es que los dos flujos de alta no se citen: es que **no existe ninguna pantalla de
llegada en todo el producto**.

- `POST planning/my-coaches/invitations` (`my-coaches.contract.ts:220-225`) — Laurent
  invita desde Personal. El mock crea la fila `invited` en **su propia** lista
  (`my-coaches.handlers.ts:96-114`) y ahí acaba: nada dice qué pasa en el buzón del
  invitado.
- `POST athletes/invitations` (`features/athletes/api/contracts/athlete-invitations.contract.ts:130-146`)
  — le invitan desde Atletas. El handler devuelve un `AthleteRequest` `pending` y **ni
  siquiera lo empuja a `sent`**: al refrescar, la invitación desaparece.
- `POST athletes/requests/{id}/decision`
  (`features/athletes/api/mocks/athletes.handlers.ts:337-346`) — **aceptar devuelve el eco
  con el `status` cambiado y no muta absolutamente nada**. La persona aceptada no entra en
  el roster, ni en el grupo, ni en ninguna lista; y como el filtrado de pendientes es
  cliente (`athlete-requests-container.tsx:25-26`), al invalidar **la solicitud
  reaparece**. Es literalmente lo que el comentario de `my-coaches.handlers.ts:128-131`
  llama *«el peor de los dos mundos»*.
- **No existe ruta de token.** Las únicas `[token]` de `app/` son de login y recuperación.
  El onboarding genera un enlace `https://trainingview.com/inv/{code}`
  (`features/onboarding/api/mocks/handlers.ts:134`) y **`/inv/{code}` no existe en la
  aplicación**: se copia, se comparte por WhatsApp y no lleva a ninguna parte.
- `resendAthleteInvitation` y `cancelAthleteInvitation`
  (`athlete-invitations.contract.ts:170-175`, `187-189`) **no tienen handler MSW y no los
  llama nadie**. Contrato muerto.

**Y falta el vínculo de identidad.** Las tres features usan namespaces disjuntos, sin una
sola intersección:

| Feature | Fixture | Prefijo |
|---|---|---|
| `planning/my-coaches` | `fixtures/my-coaches.json` | `coach-*`, `coach-req-*` |
| `planning/my-team` | `fixtures/my-team.json` | `tm-athlete-*`, `tm-assistant-*`, `tm-staff-*` |
| `athletes` (roster) | `fixtures/athletes.json` | `ath-*` |
| `athletes` (directorio) | `fixtures/athlete-invite-candidates.json` | `usr-*` |
| `permissions` | `fixtures/access-grants.json` | `subjectId: ath-*` ✔ · `granteeId: coach-laura` ✘ |

Ni una persona aparece dos veces con el mismo id. «Núria» existe como `usr-nuria-vidal` y
como `tm-athlete-nuria` sin relación. Y el único fixture que intenta cruzar —
`access-grants.json`— acierta con `ath-*` y **falla con los `coach-*`**, que no existen en
`my-coaches.json`. **Sin un id de persona compartido, ni el circuito de la invitación ni la
agrupación ni la autoría son construibles.** Es el hueco raíz.

#### ✅ (3) «Médicos y dietistas están en el lado equivocado» — **CIERTO**

`specialty` vive en `TeamStaffSchema` (`my-team.contract.ts:133`) y sólo ahí. Desde la
perspectiva del usuario, el fisio y el nutricionista trabajan **sobre él** y pertenecen a
Personal.

**Y es peor que un campo mal colocado: Personal no puede darlos de alta.** El modal de
invitar de Personal pide, verificado en navegador: correo · a qué le invitas · **«Qué
quieres que te entrene»** (baldosas de deportes, obligatorio ≥1,
`invite-coach-modal.tsx:100`) · los cuatro permisos · mensaje. **Un nutricionista no
entrena ningún deporte**, así que para meterlo en Personal hay que mentirle al formulario.
El único campo que podría decir qué es esa persona —`Coach.role`
(`my-coaches.contract.ts:110`)— es un `string` libre («Coach principal», «Fuerza»,
«Técnica de nado»): **no se puede agrupar ni filtrar por él**, y el modal de invitar **ni
siquiera lo pide**, así que todo el que entra por ahí llega sin papel.

---

## 2. El circuito completo de una invitación desde Personal

### 2.1 Paso a paso, y dónde se rompe

| # | Paso | Qué pasa de verdad | Estado |
|---|---|---|---|
| 1 | Laurent pulsa «Invitar» en Personal | Abre `InviteCoachModal` | ✅ |
| 2 | Rellena correo · destino (`coaching`\|`season`) · deportes · 4 permisos · mensaje | `invite-coach-modal.tsx:101-115`. Salud **apagada** de salida (L50-55) | ✅ |
| 3 | Envía | `POST planning/my-coaches/invitations` con `InviteCoachRequest` (`my-coaches.contract.ts:196-216`) | ✅ contrato |
| 4 | El servidor debería crear la invitación y **mandar un correo** | No hay backend. El mock fabrica un nombre a partir del correo (`my-coaches.handlers.ts:90-95`) | ⚠️ sin backend |
| 5 | Laurent ve la fila en «Invitaciones enviadas» con caducidad | ✅ verificado. **Pero `target` NO se pinta**: `grep target` sobre `my-coaches/components/*.tsx` sólo lo encuentra en el modal, nunca en la vista | ❌ dato guardado y no enseñado |
| 6 | **El invitado recibe algo y entra** | **NO EXISTE**. Ni bandeja, ni notificación tipada, ni ruta `/invite/[token]`, ni pantalla de aceptación | ❌ **el corte** |
| 7 | Acepta | No hay dónde. El único `accept` de coaches es `POST planning/my-coaches/requests/{id}/decision`, que resuelve **solicitudes entrantes**, no invitaciones enviadas | ❌ |
| 8 | Al aceptar, el servidor debería crear la concesión | Está **escrito como encargo** en `my-coaches.contract.ts:205-212` (`POST access/grants`, `origin:'invitation'`, `originRef`, ligado al `target`) y en `PERMISSIONS_BACKEND_ALIGNMENT.md` §3.3. **Nadie lo implementa, ni el mock** | ❌ |
| 9 | El invitado aparece en el roster de Laurent | **No pasa**: Personal y Teams son listas independientes y ni siquiera comparten ids | ❌ |
| 10 | El invitado ve el calendario/plan de Laurent | **No pasa**: no hay `athleteId`, no hay concesión, y no hay pantalla del lado invitado | ❌ |

**Cierre parcial que sí funciona:** la rama de **solicitud entrante**. `Sergi Bonet` pide
entrenarte, la tarjeta enseña qué pide (`requestedScopes`), aceptar lo mueve a «activos» y
el mock le concede exactamente esos ámbitos. Verificado. Es el único tramo del circuito
que está completo, y sólo porque nace **dentro** de la pantalla.

### 2.2 Las cuatro preguntas de Laurent, contestadas

> **«Si desde Personal doy una invitación y la acepta, ¿dónde se visualiza todo?»**

**Hoy: en ningún sitio del lado del invitado.** En el lado de Laurent, la fila salta de
«Invitaciones enviadas» a «Coaches activos», y ahí acaba. El invitado no tiene bandeja
donde ver la invitación, no hay ruta que consuma un token, y aceptar no crea ningún
vínculo consultable. La única acción de aceptación que existe en todo el producto es
in-app y por id de solicitud.
**Debe visualizarse en dos sitios**: una bandeja transversal de «Invitaciones recibidas»
(fuera de temporada, porque una invitación llega antes de que exista ninguna temporada
compartida), y en el propio **Personal del invitado** una vez aceptada — porque para él,
Laurent pasa a ser alguien con quien trabaja.

> **«¿Dónde vería mi calendario, en qué sección debería aparecerle?»**

**Hoy no lo ve.** El mecanismo de mirar la temporada de otro existe pero va **al revés**:
`lib/coaching/subject.ts` define `?athlete=<id>` sobre `/season/<slug>/…` para que el
**entrenador** mire al atleta. No existe la simétrica. Y aunque existiera, `?athleteId=`
**filtra, no autoriza** (`PERMISSIONS_BACKEND_ALIGNMENT.md` §4.1).
**Debe aparecerle en Calendario y Planificación**, con el mismo carril de sujeto que ya
usa el entrenador, poblado con «las personas cuyo plan puedo ver» en lugar de «mi roster».
El carril ya está construido (`components/roster/roster-rail-container.tsx`); lo que falta
es que su fuente sea la lista de concesiones **recibidas** y no `GET athletes`.

> **«¿Dónde podría él ver más cosas de otros —médicos, dietistas…?»**

**Hoy: en ningún sitio, y el modelo lo impide.** «Médico» y «dietista» sólo se pueden
escribir en `TeamStaff.specialty`, que es del roster del entrenador; Personal no tiene el
campo y su formulario obliga a elegir deportes. **Ese sitio es Personal, y hace falta un
vocabulario cerrado de tipo de profesional** (§6.D) — porque «a quién llamo» es la pregunta
que se viene a hacer aquí, y un `string` libre no la contesta.

> **«¿Dónde se vería reflejado quién hizo qué? ¿Estaría bien poner eso en Personal?»**

**Hoy no se ve en ninguna parte porque el dato no existe** (§4). Y sí, **Personal es el
sitio correcto para la respuesta**, pero no para el registro: la fila de una persona debe
poder abrirse y contar «qué ha hecho esta persona sobre mí» (sesiones que me programó,
cambios de plan, lecturas de mi salud). El registro en sí es transversal y debe vivir en
el modelo de sesión, plan y métrica —no en Personal—, o volveremos a tener dos verdades.

---

## 3. Quién ve qué — ¿Personal gobierna los permisos o los pinta?

**Los pinta.** Y esto es una verificación explícita, no una impresión:

1. **`shared/permissions/` lo importan siete ficheros**, y **ninguno es un consumidor de
   datos**: los tres contratos de `athletes` y `permissions`, un diálogo de `athletes`, y
   `my-coaches.contract.ts`. Ni calendario, ni plan, ni performance, ni wellness, ni
   facturación.
2. **`features/permissions/` sólo se importa en un sitio en todo el repo**:
   `lib/api/mocks/browser.ts:17`, para **registrar sus handlers de MSW**. Hay contrato
   (`access-grants.contract.ts`, 280 líneas), mock, queries (`use-access-grants.ts`) y 14
   tests de aceptación — y **cero pantallas**. `PERMISSIONS_BACKEND_ALIGNMENT.md` §8 lo
   avisa: *«el modelo tiene contrato, mock, queries y tests, pero todavía no hay una
   pantalla»*. Sigue siendo verdad.
3. **Personal no habla con el modelo de concesiones.** Guarda con
   `PATCH planning/my-coaches/{id}/access` (`my-coaches.contract.ts:268-273`), que escribe
   cuatro booleanos en su propia lista. **No existe `Coach.grantId`**, así que no hay forma
   de saber qué concesión respalda a qué coach. Si mañana `access/grants` se conecta,
   habrá **dos verdades sobre el mismo permiso** y ninguna manda.
4. **Dos vocabularios paralelos siguen sueltos.** `CoachAccess` = cuatro booleanos
   (`plan`, `activities`, `health`, `metrics`); `AccessGrant.scopes` = array de
   `AccessScope`; `TeamPermission` = `'edit'|'view'`. El propio contrato de invitación pide
   al backend que traduzca a mano (`my-coaches.contract.ts:207-209`). Traducir es donde se
   pierden los permisos.
5. **Y el aviso más duro está en el propio contrato y no se cumple**
   (`my-coaches.contract.ts:209-212`): *«con `kind: 'season'` el acceso al plan alcanza
   SÓLO esa temporada. Sin eso, "Plan" concede el plan de todas y el selector de destino es
   decorativo»*. Como no hay backend, **hoy el selector de destino es decorativo**, y
   además su resultado (`Coach.target`) no se pinta en ninguna fila.

**En cuanto a la auditoría de salud**: `SENSITIVE_SCOPES = ['health']`
(`access-scopes.ts:45`) y `GET access/grants/{id}/audit` están declarados, con la regla de
que **el rastro es del sujeto** (403 al destinatario, `access-grants.contract.ts:186-196`).
Nada de eso se enseña en Personal. La fila dice «Tocó tu plan hace 16 h»
(`lastActivityAtUtc`, que es **escritura**) y **nunca dice «miró tu peso»**. El campo que
lo diría —`AccessGrant.lastAccessAtUtc`, L134— existe y no llega a la pantalla.

---

## 4. «Quién hizo qué» — es un hueco de modelo, no de pantalla

Se ha barrido `features/**/api/contracts/**` y `shared/**` buscando cualquier rastro de
autoría. Resultado:

### Existe autoría real en tres sitios, y ninguno es de entrenamiento

| Dónde | Campos | Fichero:línea |
|---|---|---|
| Auditoría de permisos | `actorId`, `actorName`, `accessedAtUtc`, `scope`, `resource` | `features/permissions/api/contracts/access-grants.contract.ts:158-172` |
| Mensajería | `senderId`, `authorKind`, `authorName` | `features/messaging/api/contracts/messages.contract.ts:93,106,108` |
| Feed | `FeedAuthorSchema{id,name,avatarUrl}` | `features/feed/api/contracts/feed.contract.ts:24-31,52` |

### No existe donde Laurent pregunta

| Pregunta | Dónde debería estar | Qué hay |
|---|---|---|
| **¿Quién programó esta sesión?** | `TrainingSessionSchema` (`planning/sessions/api/contracts/sessions.contract.ts:220-254`), `SessionDetailSchema`, `CalendarEventSchema` (`planning/calendar/api/contracts/calendar-view.contract.ts:71-105`) | **NADA**. Ni `createdBy`, ni `plannedBy`, ni `updatedBy`. Lo único: `assignedBy: z.string().nullable()` en `features/home/api/contracts/dashboard.contract.ts:44` — **un nombre suelto, sin id, en el widget de Inicio y en ningún otro sitio**. Desde el detalle de la sesión esa información **no se puede recuperar** |
| **¿Quién cambió el plan?** | `PlanVersionSummarySchema` (`planning/seasons/api/contracts/plan-versions.contract.ts:40-48`) | **NADA**. Sin `created_by` ni `activated_by`; `activatePlan()` (L127-130) no registra actor |
| **¿Quién anotó la métrica?** | `ActivityResultViewSchema` (`planning/activities/api/contracts/activity-result.contract.ts:51-63`) | `recordedAtUtc` (L55) y **no `recordedBy`**. Se asume el deportista |
| **¿Quién comentó la sesión?** | `SessionCommentSchema` (`planning/calendar/api/contracts/session-detail-contract.ts:23-24`) | `authorName` + `authorRole` — **sin `authorId`**: no es atribuible ni enlazable |
| **¿Quién me invitó?** | `memberBase` (`my-team.contract.ts:58`), `Coach` (`my-coaches.contract.ts:124`) | Siempre `invitedAtUtc`. **Nunca quién** |
| **¿Quién concedió el permiso?** | `AccessGrantSchema` (`access-grants.contract.ts:96-138`) | **NADA — y el backend YA LO TIENE**: `grantedByUserId` en `lib/api/generated/app-api/user-contracts/user-contracts.zod.ts:69`. El contrato escrito a mano lo pierde |

**Cero `history`, `changelog`, `revision`, `auditLog` o `timeline` en todos los contratos
de features.** `shared/**` no tiene ni un campo de autoría; lo único cercano es
`access-scopes.ts:37-45`, que **declara la obligación** («el backend debe registrar QUIÉN
accedió y CUÁNDO») sin ningún campo que la cumpla.

> **La respuesta a Laurent, sin rodeos:** «quién hizo qué» no es una pantalla que falte,
> es un campo que no existe. Ninguna interfaz puede enseñarlo hasta que las sesiones, las
> versiones de plan y las métricas lleven autor. Y hay un caso concreto que demuestra que
> el producto ya lo echó de menos y lo parcheó mal: `assignedBy` en el widget de Inicio es
> un nombre de persona escrito a pelo porque en el modelo de sesión no había dónde
> mirarlo.

---

## 5. La agrupación que pide Laurent hoy

> *«El Personal tiene que ser un poco diferente y más especial. Sobre todo cómo administrar
> los usuarios y cómo se verían agrupados si están en la misma (calendario, temporada,
> etc.)»*

Hoy Personal agrupa **por estado de la relación**: Solicitudes · Activos · Invitados ·
Pasados. Eso contesta *«¿qué me falta hacer?»*, que es una pregunta de trámite y se hace
una vez al mes. **No contesta ninguna de las dos preguntas de trabajo**, que son *«¿quién
toca esta temporada?»* y *«¿a quién llamo para esto?»*.

### 5.1 Las agrupaciones candidatas, ordenadas por utilidad real

| Eje | ¿Sirve para trabajar? | Veredicto |
|---|---|---|
| **Ámbito / temporada** (`Coach.target`) | Contesta «¿quién toca el plan de esta temporada?» y «¿quién me ve entero?». Es literalmente lo que Laurent pide | **★ Eje primario.** El campo **ya existe** (`my-coaches.contract.ts:134`) y **hoy no se pinta** |
| **Tipo de profesional** (fisio, dietista, fuerza…) | Contesta «¿a quién llamo?». En una lista de siete personas es la única forma de encontrar a alguien de un vistazo | **★ Eje secundario** (orden dentro del grupo). **No existe el campo** |
| **Lo que ve de mí** (`scopes`) | Contesta «¿quién ve mi salud?». Es una revisión periódica, no diaria: si es la agrupación primaria, para leerla hay que hacer una lista por permiso y la gente sale repetida | **Vista aparte**, no sección: una matriz personas × 4 ámbitos. Es exactamente `GET access/grants` (`granted`) |
| **Estado de la relación** | Lo de hoy. Es trámite | **Degradar**: pendientes arriba como bandeja, pasados abajo colapsados. Deja de ser el esqueleto |
| **Disciplina** (`sports`) | Un coach cubre varias y una disciplina la cubren varios: agrupar por ahí produce **duplicados y grupos de uno** | **Decorativa como agrupación.** Vale como filtro/faceta, no como sección |
| **Calendario** | Hoy no es una entidad separada de la temporada: hay un calendario **por** temporada | **No es un eje propio.** Agrupar por temporada ya agrupa por calendario. Declararlo aparte inventaría una entidad que no existe |

### 5.2 La forma propuesta para Personal

**Personal deja de ser una lista de estados y pasa a ser un mapa de ámbitos.**

```
MI GENTE                                                   [ Invitar ]
─────────────────────────────────────────────────────────────────────
▸ Pendiente de mí                                                  1
    Sergi Bonet · quiere entrenarte · pide Plan, Actividades, Métricas
    [Rechazar]  [Aceptar]

▸ Todo mi entrenamiento                                            2
    (te ven en todas tus temporadas, ahora y las que vengan)
    Ana Ferrández   Entrenadora principal   Plan Act Métr Salud
    David Mora      Fisioterapeuta          — Act — Salud

▸ Planning anual triatlón 2026                                     3
    (sólo esta temporada · 128 sesiones planificadas entre los tres)
    Marc Oliveras   Ciclismo                Plan Act Métr ~~Salud~~
    Laia Puig       Técnica de nado         invitada · caduca en 9 d
    Clara Vives     Nutricionista           — — — Salud

▸ Sin ámbito declarado                                             1
    (relaciones antiguas: te ven todo porque nadie dijo qué)

▸ Ya no trabajan conmigo                                           1   ⌄
```

**Por qué así y no de otra forma:**

- **La sección dice a qué te tocan; la fila dice quién es y qué ve.** Las dos preguntas se
  contestan sin abrir nada, que es la única forma de que una pantalla de administración se
  use.
- **«Sin ámbito declarado» es una sección deliberadamente incómoda.** Es el estado por
  defecto de todo lo que ya existe (`target` es `.optional()` y hoy nadie lo manda), y
  ponerlo con nombre propio convierte una deuda invisible en una lista que se puede
  vaciar. Esconderla bajo «todo mi entrenamiento» sería exactamente el error que ya se
  cometió una vez.
- **Los pasados se quedan, colapsados.** Son historial, no gestión — pero el «212 sesiones
  planificadas» de un coach que se fue es la única prueba de por qué tu plan es como es.
- **Segunda pestaña, «Quién ve qué»**: matriz de personas × `plan · actividades · métricas
  · salud`, con `lastAccessAtUtc` por celda y el rastro de las lecturas de salud. Esa
  pestaña **es** la pantalla de permisos que `PERMISSIONS_BACKEND_ALIGNMENT.md` §8 da por
  pendiente, y no requiere backend nuevo: el contrato ya está escrito.

**Y una decisión de sitio.** Personal está hoy en el sub-nav de Temporada y **no filtra por
temporada**. Hay dos salidas coherentes y una incoherente:

- ✅ **Personal es transversal** (como Biblioteca, que ya se sacó de la temporada por el
  mismo motivo, `top-nav-config.ts:198-206`) y **agrupa por temporada dentro**. Es lo que
  se propone: la relación con un fisio no nace ni muere con una temporada.
- ✅ Personal es de la temporada y `GET planning/my-coaches?seasonId=` filtra de verdad.
  Cuesta perder de vista a quien no toca esta temporada.
- ❌ Lo de hoy: **parece** de la temporada y es global.

---

## 6. Propuesta de modelo — qué declarar, sin implementar

Nombres exactos, para poder encargarlo. Nada de esto requiere que el backend exista antes.

### 6.A El vínculo que falta: identidad de persona

**El problema raíz.** `Coach.id`, `TeamMember.id`, `Athlete.id` y `AccessGrant.granteeId`
son cuatro ids distintos para la misma persona, y ninguno se puede cruzar con otro.

```ts
// shared/people/person-ref.ts (NUEVO)
export const PersonRefSchema = z.object({
  personId: z.string().min(1),      // ÚNICO namespace de persona en todo el producto
  name: z.string().min(1),
  avatarUrl: z.string().url().nullable().default(null),
}).strict();
```

- Añadir **`personId`** (obligatorio) a: `Coach`, `CoachRequest`, `TeamAthlete`,
  `TeamAssistant`, `TeamStaff`, `Athlete`, `AthleteRequest`, `GroupMember` (ya tiene
  `athleteId`, que pasa a ser `personId`), `AccessGrant.subjectId`/`granteeId`,
  `InviteCandidate`.
- **`Coach.id` y `TeamMember.id` dejan de ser «la persona» y pasan a ser «la relación»**.
  Es la distinción que hoy no existe y que hace imposible saber que el fisio de Teams y el
  fisio de Personal son el mismo señor.

### 6.B Cerrar el circuito de la invitación

Endpoints nuevos (prefijo `/api/v1` lo pone `apiClient`):

| Método | Ruta | Para qué |
|---|---|---|
| `GET` | `invitations/received` | **La bandeja que no existe.** Todo lo que me han mandado, de cualquier origen |
| `POST` | `invitations/{id}/decision` | Aceptar/rechazar desde dentro |
| `GET` | `invitations/by-token/{token}` | Resolver un enlace de correo **sin sesión** (para pintar quién invita y a qué antes de pedir registro) |
| `POST` | `invitations/by-token/{token}/accept` | Aceptar desde el enlace. **Es lo que hace que `/inv/{code}` deje de ser una URL muerta** |

```ts
// features/invitations/api/contracts/received-invitations.contract.ts (NUEVO)
export const InvitationKindSchema = z.enum([
  'coach_invitation',   // alguien me invita a entrenarle  (desde su Personal)
  'athlete_invitation', // un coach me invita a su roster   (desde Atletas)
  'team_invitation',    // me invitan al equipo de una temporada (desde Teams)
  'group_invitation',
]);

export const ReceivedInvitationSchema = z.object({
  id: z.string().min(1),
  kind: InvitationKindSchema,
  from: PersonRefSchema,                 // QUIÉN invita. Hoy no viaja NUNCA
  target: RelationTargetSchema,          // A QUÉ (§6.C)
  scopes: z.array(AccessScopeSchema),    // QUÉ le doy / qué me dan. Nunca implícito
  proposedRole: ProfessionalKindSchema.nullable(),  // §6.D
  message: z.string().nullable(),
  createdAtUtc: IsoDateTime,
  expiresAtUtc: IsoDateTime.nullable(),  // nullable, NUNCA optional
}).strict();

export const InvitationDecisionResultSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['accepted', 'rejected', 'expired']),
  /** La concesión creada al aceptar. `null` al rechazar. ESTO es lo que hoy no pasa. */
  grant: AccessGrantSchema.nullable(),
  /** Id de la relación creada (`Coach.id` o `TeamMember.id`), para navegar a ella. */
  relationId: z.string().min(1).nullable(),
  /** Adónde llevar al usuario después. Sin esto, aceptar deja a la gente en una lista vacía. */
  landingHref: z.string().min(1).nullable(),
}).strict();
```

### 6.C Un solo vocabulario de destino

Hoy hay **tres**: `CoachInvitationTarget.kind: 'coaching'|'season'`
(`my-coaches.contract.ts:86`), `InvitationTarget.kind: 'coaching'|'group'`
(`athlete-invitations.contract.ts:35`) y `Subject.kind: 'self'|'athlete'|'group'`
(`lib/coaching/subject.ts:23`). Son el mismo hecho tres veces.

```ts
// shared/permissions/relation-target.ts (NUEVO)
export const RelationTargetSchema = z.object({
  kind: z.enum(['all', 'season', 'group']),
  seasonId: z.string().min(1).nullable().default(null),
  seasonName: z.string().min(1).nullable().default(null),
  groupId: z.string().min(1).nullable().default(null),
  groupName: z.string().min(1).nullable().default(null),
}).strict().refine(/* season ⇒ seasonId · group ⇒ groupId */);
```

- `Coach.target` pasa a `RelationTargetSchema` y **deja de ser `.optional()`** en
  respuestas nuevas: `kind: 'all'` es la forma explícita de decir «todo».
- El mock de aceptar solicitud (`my-coaches.handlers.ts:144-165`) **debe rellenarlo**: hoy
  crea el coach sin `target` y la fila cae en «sin ámbito».

### 6.D Tipo de profesional — lo que hace que Personal sirva para algo

```ts
// shared/people/professional-kind.ts (NUEVO)
export const ProfessionalKindSchema = z.enum([
  'head_coach', 'assistant_coach', 'strength_coach',
  'physio', 'nutritionist', 'psychologist', 'physician', 'other',
]);
```

- **`Coach.professionalKind`** (obligatorio) + **`Coach.roleLabel`** (el `role` de hoy,
  renombrado: sigue haciendo falta para el matiz —«Técnica de nado»— pero deja de ser el
  único dato).
- **`TeamStaff.specialty` → `professionalKind` + `specialtyLabel`.** Mismo vocabulario en
  los dos lados: es el que permite reconocer que el fisio de Teams y el de Personal son el
  mismo.
- **El modal de invitar de Personal debe pedirlo**, y **los deportes dejan de ser
  obligatorios** cuando el tipo no entrena (`nutritionist`, `physio`, `physician`,
  `psychologist`). Hoy `invite-coach-modal.tsx:100` bloquea el envío sin deporte.

### 6.E Que los permisos de Personal manden de verdad

- **`Coach.grantId: z.string().min(1).nullable()`** — la concesión de `access/grants` que
  respalda esta relación. Sin él hay dos verdades.
- **`Coach.access` (4 booleanos) → `Coach.scopes: AccessScope[]`.** Un array se puede
  comparar, intersecar y registrar; cuatro booleanos hay que enumerarlos a mano en cada
  sitio y siempre falta uno (`access-grants.contract.ts:44-45`).
- **Retirar `PATCH planning/my-coaches/{id}/access`.** El botón «Permisos» debe llamar a
  `PATCH access/grants/{grantId}`, que ya está declarado y probado.
- **`Coach.lastAccessAtUtc: IsoDateTime|null`** — la última vez que **leyó** algo tuyo.
  Hoy la fila sólo dice cuándo **escribió** (`lastActivityAtUtc`), que no es la misma
  pregunta.
- **`Coach.grantSources: GrantOrigin[]`** — si alguien te ve por dos vías (invitación +
  grupo), hay que decirlo; si no, revocar una parece no hacer nada.

### 6.F Autoría — el encargo transversal

```ts
// shared/people/author-ref.ts (NUEVO)
export const AuthorRefSchema = PersonRefSchema.extend({
  kind: z.enum(['coach', 'assistant_coach', 'athlete', 'staff', 'system', 'siku']),
}).strict();
```

Añadir:

| Schema | Campos nuevos |
|---|---|
| `TrainingSessionSchema`, `SessionDetailSchema`, `CalendarEventSchema` | `createdBy: AuthorRef` · `updatedBy: AuthorRef\|null` · `updatedAtUtc: IsoDateTime\|null` |
| `PlanVersionSummarySchema` | `createdBy: AuthorRef` · `activatedBy: AuthorRef\|null` · `activatedAtUtc` |
| `ActivityResultViewSchema` | `recordedBy: AuthorRef` |
| métricas / wellness | `recordedBy: AuthorRef` |
| `SessionCommentSchema` | `authorId` (hoy sólo hay nombre y rol) |
| `AccessGrantSchema` | `grantedBy: AuthorRef` — **el backend ya lo tiene** (`user-contracts.zod.ts:69`) |
| `ReceivedInvitation` / `Coach` invitado | `invitedBy: AuthorRef` |

Y un endpoint para la pregunta de Laurent:

```
GET people/{personId}/activity?seasonId=&limit=   →  { entries: AuthoredChange[] }

AuthoredChange = {
  id, actor: AuthorRef,
  action: 'session.created'|'session.updated'|'session.deleted'
        | 'plan.version.activated'|'metric.recorded'|'access.read',
  resourceLabel: string,        // "Series 6×800 Z4 · mar 12 ago"
  resourceHref: string|null,
  seasonId: string|null,
  atUtc: IsoDateTime,
}
```

Es lo que alimenta la pestaña «Qué ha hecho» de la ficha de una persona en Personal, y la
simétrica en Teams.

### 6.G Teams: declarar la temporada y hablar el mismo idioma

- **`InviteTeamMemberRequest.seasonId: z.string().min(1)`** — obligatorio. Hoy el modal
  promete «el equipo de esta temporada» y el cuerpo no la lleva.
- **`GET planning/my-team?seasonId=`** y `MY_TEAM_QUERY_KEY = ['planning','my-team', seasonId]`.
- **`TeamAssistant.permission: 'edit'|'view'` → `scopes: AccessScope[]` + `canEditPlan: boolean`.**
  Un tercer vocabulario de permisos es un tercer sitio donde se pierden.
- **`TeamAthlete.personId`** — sin él, «Ver calendario» no puede llevar a `?athlete=`, que
  es justo por lo que hoy el enlace va al calendario genérico
  (`my-team-container.tsx:59-68`).

---

## 7. Qué está a medias o es mentira hoy

Ordenado por gravedad. Todo verificado en el navegador o en el código, con referencia.

| # | Qué | Dónde | Por qué importa |
|---|---|---|---|
| 1 | **El carril de atletas se pinta sobre las dos pantallas y no hace nada.** Se monta en el layout de temporada (`app/(app)/season/[seasonSlug]/layout.tsx:107`) y **ninguna de las dos lee `?athlete=`** | verificado: con y sin `?athlete=ath-ana-serrano` el contenido es **idéntico** y la única petición sigue siendo `GET planning/my-coaches` sin parámetro | Ocho caras clicables que prometen cambiar de persona y no cambian nada |
| 2 | **Las dos pantallas ignoran la temporada en la que están.** `MY_TEAM_QUERY_KEY` (`use-my-team.ts:27`) y `MY_COACHES_QUERY_KEY` (`use-my-coaches.ts:29`) no llevan `seasonId`; los endpoints tampoco | contratos L155 y L189 | El mismo equipo en todas las temporadas. Es la promesa central del sitio donde están |
| 3 | **La invitación al equipo no transporta la temporada** a la que dice invitar | `InviteTeamMemberRequestSchema` (`my-team.contract.ts:162-174`) vs. el copy verificado *«acceso al equipo de esta temporada»* | Ya estaba señalado en `PERMISSIONS_BACKEND_ALIGNMENT.md` §2 (#5) y sigue igual |
| 4 | **`Coach.target` se manda, vuelve del servidor y no se pinta.** El comentario del handler dice que la fila «tiene que poder decir a qué se invitó» | `my-coaches.handlers.ts:109-111`; `grep target` sobre `my-coaches/components/*.tsx` → sólo el modal | Dato guardado que nadie ve. Y es justo el que sostiene la agrupación de §5 |
| 5 | **Aceptar una invitación no existe como acción en el producto.** Ni bandeja, ni token, ni pantalla | §2.1 paso 6 | Es el corte del circuito |
| 6 | **`POST athletes/requests/{id}/decision` no muta nada**: devuelve el eco y la solicitud **reaparece** al refrescar | `features/athletes/api/mocks/athletes.handlers.ts:337-346` | El mock de al lado (`my-coaches`) sí lo hace bien. Dos comportamientos distintos para la misma operación |
| 7 | **Los cuatro permisos se guardan y no los lee nadie** | `features/permissions` sólo se importa en `lib/api/mocks/browser.ts:17` | Consentimiento decorativo. Es la conclusión de `PERMISSIONS_BACKEND_ALIGNMENT.md` §1.1, **confirmada** |
| 8 | **«Mensaje» va al buzón genérico**, no al hilo de esa persona, en las **dos** pantallas | `ROUTES.app.messages()` en `my-coaches-container.tsx:99` y `my-team-container.tsx:101`; verificado: todos los `href` son `/messages` | Un botón con nombre de persona que lleva a una lista de todos |
| 9 | **«Ver calendario» va al calendario de la temporada, sin la persona** | `my-team-container.tsx:69-71`. El comentario L59-68 lo explica y lo asume | Honesto en el código, sigue prometiendo de más en la etiqueta |
| 10 | **«Volver a invitar» abre el modal en blanco.** `onReinvite={onInvite}` | `my-coaches-view.tsx:572` + `my-coaches-container.tsx:102` | Promete reanudar una relación y sólo abre un formulario vacío. Además el coach `past` del fixture **no tiene `email`**, así que ni a mano se puede precargar |
| 11 | **Personal no puede dar de alta a un profesional que no entrena.** Deportes obligatorios (≥1) y `role` ni se pide | `invite-coach-modal.tsx:94,100` | Es la pregunta literal de Laurent sobre médicos y dietistas |
| 12 | **`Coach.role` es texto libre**: «Coach principal», «Fuerza», «Técnica de nado» | `my-coaches.contract.ts:110` | No se puede agrupar, filtrar ni contar por él |
| 13 | **`sessionsPlanned` no tiene productor.** Es un número del fixture | `my-coaches.contract.ts:116`; `fixtures/my-coaches.json:12,25,37,51` | Se pinta en cuatro sitios de la pantalla como si fuera un hecho |
| 14 | **`resendAthleteInvitation` y `cancelAthleteInvitation` no tienen handler MSW ni consumidor** | `athlete-invitations.contract.ts:170-175,187-189` | Contrato muerto: contra el mock darían 404 o se escaparían al backend real |
| 15 | **El enlace `/inv/{code}` del onboarding no existe como ruta** | `features/onboarding/api/mocks/handlers.ts:134`; no hay nada en `app/` ni en `lib/routes/config.ts` | La vía de alta más abierta del producto termina en una URL muerta |
| 16 | **Ningún id de persona se comparte entre las tres features** | §1.3(2) | Sin esto, nada de §6 se puede construir |

---

## 8. El encargo, en dos sobres

### Para el ingeniero (contratos y mocks; ningún backend hace falta)

1. `shared/people/` — `PersonRefSchema`, `AuthorRefSchema`, `ProfessionalKindSchema`.
   `shared/permissions/relation-target.ts` — `RelationTargetSchema`. **Primero esto**: sin
   identidad de persona y un solo vocabulario de destino, lo demás no encaja.
2. `features/invitations/` nueva — `ReceivedInvitation`, `InvitationDecisionResult`, los
   cuatro endpoints de §6.B, mock con **estado mutable** (patrón `my-coaches.handlers.ts`,
   nunca el de `athletes.handlers.ts:337-346`) y tests de aceptación.
3. `Coach`: `personId`, `professionalKind`, `roleLabel`, `grantId`, `scopes` (sustituye a
   `access`), `lastAccessAtUtc`, `grantSources`; `target` no opcional. Retirar
   `PATCH planning/my-coaches/{id}/access` en favor de `PATCH access/grants/{grantId}`.
4. `my-team`: `seasonId` en la invitación, en el endpoint y en la query key;
   `personId` en las tres figuras; `specialty` → `professionalKind` + `specialtyLabel`.
5. Autoría (§6.F) en sesión, versión de plan, resultado de actividad y métrica; y
   `GET people/{personId}/activity`. **Es el trabajo más largo y el que más se nota.**
6. Cablear lo que hoy miente: el carril (o quitarlo de estas dos rutas), «Mensaje» al hilo,
   «Volver a invitar» con precarga.

### Para el diseñador

1. **Rehacer Personal sobre el eje de ámbito** (§5.2): secciones por temporada / todo /
   sin declarar, con «Pendiente de mí» arriba y «Ya no trabajan conmigo» colapsado abajo.
   Decidir si Personal sale del sub-nav de Temporada (recomendado) o filtra de verdad.
2. **La segunda pestaña «Quién ve qué»**: matriz personas × 4 ámbitos, con última lectura
   y el rastro de salud. Es la pantalla de permisos que lleva pendiente desde
   `PERMISSIONS_BACKEND_ALIGNMENT.md` §8 y **no necesita backend nuevo**.
3. **La bandeja de invitaciones recibidas** y la **landing de token** (`/invite/[token]`):
   quién invita, a qué, qué le doy y qué me da, antes de aceptar. Es la pantalla que hoy
   no existe y sin la cual todo el circuito es un correo.
4. **La fila de una persona en Personal, abierta**: quién es, qué ve, sobre qué temporadas,
   y **qué ha hecho** (§6.F). Es donde cae la respuesta a «quién hizo qué».
5. **El modal de invitar de Personal**, rehecho: tipo de profesional primero, deportes sólo
   si el tipo entrena, y el destino con su consecuencia escrita.
6. **Teams y Personal tienen que decir en su cabecera qué son**, la una respecto de la
   otra. Hoy la misma persona ve dos listas de personas y nada explica que una es «los que
   me ven» y otra «los que yo veo».

---

*Verificado el 2026-08-11 contra `localhost:3100` (MSW, rol `entrenador`) y contra el
código de la rama `laurent`. Ningún fichero de producto ha sido modificado.*
