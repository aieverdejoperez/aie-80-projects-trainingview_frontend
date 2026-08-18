# Endpoints pendientes de backend — Personal, Teams y Mensajes

**Para:** Carles (contratos y backend).
**De:** el barrido de datos de pantalla del 2026-08-11, rama `laurent`.
**Qué es esto:** el inventario de TODO lo que estas tres pantallas pintan, con el contrato
que ya existe para cada cosa y lo que falta por tu lado. El objetivo es que conectar sea
cambiar el mock por la URL real y nada más.

**Cómo leer los estados:**

| Estado | Significa |
|---|---|
| `existe` | Responde en beta hoy. Verificado, no supuesto. |
| `mock` | Contrato Zod + función tipada + handler MSW con estado mutable + test. Falta el backend. |
| `falta modelo` | Ni siquiera se puede mockear con honestidad: no hay de dónde sacar el dato. Cada uno lleva escrito por qué. |

---

## 0. Lo primero, porque contradice lo que dicen los contratos

Los tres contratos de estas pantallas empiezan con *«el AppApi NO expone hoy ningún
endpoint…»*. **Eso ya no es cierto para dos de ellos.** Medido el 2026-08-11 contra
`https://beta-api.trainingview.es`, sin sesión (401 = existe · 404 = no desplegado):

```
GET  /api/v1/planning/my-coaches                    → 401   EXISTE
GET  /api/v1/planning/my-team                       → 401   EXISTE
GET  /api/v1/coach/roster                           → 401   EXISTE
GET  /api/v1/messaging/threads                      → 404
POST /api/v1/planning/my-coaches/invitations        → 404
POST /api/v1/planning/my-coaches/requests/x/decision→ 404
PATCH/api/v1/planning/my-coaches/c1/grants/g1       → 404
POST /api/v1/planning/my-coaches/c1/grants          → 404
DELETE /api/v1/planning/my-coaches/c1               → 404
GET  /api/v1/people/p1/activity                     → 404
POST /api/v1/planning/my-team/invitations           → 404
PATCH/api/v1/planning/my-team/members/m1            → 404
DELETE /api/v1/planning/my-team/members/m1          → 404
GET  /api/v1/messaging/threads/t1/messages          → 404
POST /api/v1/messaging/threads                      → 404
GET  /api/v1/access/grants                          → 404
```

Los 404 de las rutas hermanas son el control: prueban que el 401 discrimina por ruta y no
es un middleware que conteste 401 a todo.

**Las dos preguntas que sólo puedes contestar tú, y son las que bloquean:**

1. **¿Qué devuelven exactamente `GET planning/my-coaches` y `GET planning/my-team`?**
   En `apps/web/api-spec/app-api.json` (líneas del path `/api/v1/planning/my-coaches` y
   `/api/v1/planning/my-team`) las dos entradas declaran `200: "OK"` **y ningún schema de
   respuesta**. El codegen las tipa `zod.unknown()`
   (`apps/web/lib/api/generated/app-api/planning/planning.zod.ts`). Sin la forma, el
   frontend no puede desmockearlas: `MyCoachesResponseSchema.parse()` es `.strict()` y
   tumbaría la pantalla al primer campo que no coincida.
2. **Mientras tanto, las estamos mockeando aunque existan.** Ni `planning/my-coaches` ni
   `planning/my-team` aparecen en `shared/auth/real-app-modules.ts` (módulo `planning`,
   líneas 173-232), así que MSW las intercepta **siempre**, con cualquier valor de
   `NEXT_PUBLIC_REAL_APP_MODULES`. Es una violación consciente de `no-downgrade-to-mock`:
   preferimos mockear a romper la pantalla con una forma que no conocemos. En cuanto
   confirmes el shape, se anclan ahí (`'GET planning/my-coaches$'`) y dejan de mockearse.

---

## 1. Personal — `features/planning/my-coaches` (R014)

Pantalla: `/season/[seasonSlug]/my-coaches`. Es el panel de consentimiento del atleta:
quién me entrena y **qué ve de mí**.

| Endpoint | Método y ruta | Estado | Qué devuelve | Dónde está el contrato | Qué tienes que revisar |
|---|---|---|---|---|---|
| Mis coaches | `GET planning/my-coaches` | **existe** (401 en beta) · shape desconocido | `{ coaches: Coach[], requests: CoachRequest[] }` | `my-coaches.contract.ts:231-244` | **Lo primero de todo.** Publica el schema en el OpenAPI y confirma si tu respuesta actual encaja con `MyCoachesResponseSchema`. Si no encaja, dinos en qué y adaptamos el contrato. Hoy no podemos desmockearlo a ciegas. |
| Invitar coach | `POST planning/my-coaches/invitations` | `mock` | `Coach` con `relationship: 'invited'` (201) | `my-coaches.contract.ts:248-294` | Aceptar la invitación es el momento en que se OTORGA: crea la concesión (`origin: 'invitation'`, `originRef` = id de la invitación) **ligada al `target`**. Si guardas los permisos sin el ámbito, la pantalla no puede decir la verdad. |
| Reenviar invitación | `POST planning/my-coaches/invitations/{id}/resend` | `mock` | `{ invitedAtUtc, expiresAtUtc }` | `my-coaches.contract.ts:296-308` | Decide la caducidad real (el mock usa 14 días). Y si la invitación ya caducó, ¿se reenvía o se crea otra? |
| Decidir solicitud entrante | `POST planning/my-coaches/requests/{id}/decision` | `mock` | `{ id, status, coach? }` | `my-coaches.contract.ts:310-334` | ⚠️ `docs/SINCRONIZACION_BETA_2026-08-10.md:113` dice que esta ruta es *"un contrato inventado"* y que el modelo bueno es `user-relations` (que **sí** es real: `real-app-modules.ts:113-120`). **Decide tú cuál gana** y lo alineamos. Es la única decisión de este documento que puede cambiar un contrato entero. |
| Cambiar permisos de una concesión | `PATCH planning/my-coaches/{coachId}/grants/{grantId}` | `mock` | `Coach` actualizado | `my-coaches.contract.ts:345-356` | El `grantId` en la ruta es el arreglo: sin él, «quitar Plan» no dice de qué temporada. Que el `id` sea la identidad de la concesión y no un compuesto calculado en cliente. |
| Dar acceso a otra temporada | `POST planning/my-coaches/{coachId}/grants` | `mock` | `Coach` con la concesión nueva | `my-coaches.contract.ts:370-388` | **409** si esa persona ya tiene concesión sobre ese mismo `target`. Dos concesiones sobre la misma temporada son dos verdades sobre lo mismo. |
| Retirar una concesión | `DELETE planning/my-coaches/{coachId}/grants/{grantId}` | `mock` | `Coach` sin esa concesión | `my-coaches.contract.ts:397-402` | Es distinto de apagar los cuatro permisos: cuatro `false` dejan la concesión viva y se pueden reencender por descuido. |
| Terminar relación / cancelar invitación | `DELETE planning/my-coaches/{coachId}` | `mock` | 204 | `my-coaches.contract.ts:410-412` | Una relación terminada **conserva** al coach como `past` con `grants: []`; una invitación cancelada desaparece. |
| Qué ha hecho esta persona sobre mí | `GET people/{personId}/activity` | **`falta modelo`** | `{ entries: AuthoredChange[], hasMore }` | `features/planning/my-coaches/api/contracts/person-activity.contract.ts:119-131` | **Es el encargo grande.** Ver §4. |

### Lo que NO se ha declarado en Personal, y por qué

- **`Coach.personId` — un id de persona que cruce features.** Hoy `Coach.id`,
  `TeamMember.id` y `ThreadParticipant.id` son tres espacios de ids distintos y nada los
  une. Es el hueco raíz: sin él no se puede decir «el coach Marc es el mismo Marc del
  hilo de mensajes». No se declara porque **el frontend no puede inventarse la identidad
  de una persona** — la tiene que emitir tu directorio de usuarios. Ver
  `PERSONAL_Y_TEAMS_ANALISIS.md` §6.A.
- **`Coach.lastAccessAtUtc`** («la última vez que miró tu salud»). El campo existiría, pero
  su productor es el registro de accesos de §4. Declararlo antes sería un campo que nadie
  escribe, que es exactamente lo que este documento intenta evitar.

---

## 2. Teams — `features/planning/my-team` (R015)

Pantalla: `/season/[seasonSlug]/my-team`. Es el roster del entrenador: quién trabaja en
**esta** temporada.

| Endpoint | Método y ruta | Estado | Qué devuelve | Dónde está el contrato | Qué tienes que revisar |
|---|---|---|---|---|---|
| Mi equipo | `GET planning/my-team?season={slug}` | **existe** (401 en beta) · shape desconocido, y **sin el parámetro `season`** en el OpenAPI | `{ members: TeamMember[], teamName?, season: TeamSeasonRef \| null }` | `features/planning/my-team/api/contracts/my-team.contract.ts:267-298` | **Lo segundo más urgente.** Tu endpoint no recibe temporada y la pantalla vive dentro de una. Necesitamos `?season={slug}` y que la respuesta **eche de vuelta** qué temporada resolvió (el slug de la URL puede estar obsoleto y el nombre no se puede reconstruir del slug sin perder tildes). Sin `season`, la respuesta trae `season: null` y **cero tareas de temporada**: es un resultado legítimo. |
| Invitar al equipo | `POST planning/my-team/invitations` | `mock` | `TeamMember` con `status: 'invited'` (201) | `my-team.contract.ts:302-330` | El `scope` **hay que guardarlo**, no sólo contestarlo. Era el fallo del mock y ya está arreglado (ver abajo): sin persistirlo, un invitado a la temporada A sale en el roster de la B. |
| Reenviar invitación | `POST planning/my-team/invitations/{id}/resend` | `mock` | `{ invitedAtUtc, expiresAtUtc }` | `my-team.contract.ts:341-344` | Igual que en Personal: caducidad real y qué pasa con una ya caducada. |
| Cambiar permiso del asistente | `PATCH planning/my-team/members/{id}` | `mock` | `TeamMember` | `my-team.contract.ts:347-357` | ⚠️ **`permission` es un `'edit' \| 'view'` PLANO, sin ámbito.** El modal dice «el plan de esta temporada» y el dato no lleva temporada ninguna. Es el mismo error que `CoachGrant` corrige en Personal, sin corregir en este lado. **Decisión tuya:** o el permiso pasa a llevar ámbito (y lo alineamos con `CoachGrant`), o la pantalla tiene que dejar de decir «de esta temporada». |
| Sacar del equipo / cancelar invitación | `DELETE planning/my-team/members/{id}` | `mock` | 204 | `my-team.contract.ts:365-367` | Aquí el miembro **desaparece** (a diferencia de Personal, donde el coach se conserva como `past`). ¿Es lo que quieres, o hace falta historial de equipo? |
| Qué ha hecho este miembro | `GET planning/my-team/members/{id}/activity` | **`falta modelo`** | `{ memberId, entries, hasMore }` | `features/planning/my-team/api/contracts/member-activity.contract.ts` | Mismo hueco que §4. |

### Arreglado en esta pasada (el mock, no el backend)

`POST planning/my-team/invitations` recibía el `scope` con la temporada, lo usaba para
componer la respuesta y **lo tiraba**. El miembro quedaba guardado sin temporada, así que
alguien invitado a la temporada A aparecía en el roster de la B — bajo un subtítulo que
dice *«quién trabaja en ESTA temporada»*. Ahora el ámbito se guarda
(`my-team.handlers.ts`, `state.scopeByMemberId`) y el `GET` filtra por él. Cubierto por
tres casos en `my-team.handlers.test.ts`, uno de ellos de control.

---

## 3. Mensajes — `features/messaging` (R010)

Pantalla: `/messages`. **Nada de esto existe en backend**: `messaging` no aparece ni una
vez en `api-spec/app-api.json` ni en `real-app-modules.ts`, y `GET messaging/threads` da
404 en beta.

| Endpoint | Método y ruta | Estado | Qué devuelve | Dónde está el contrato | Qué tienes que revisar |
|---|---|---|---|---|---|
| Bandeja | `GET messaging/threads` | `mock` | `Thread[]`, orden `updatedAtUtc` descendente | `features/messaging/api/contracts/threads.contract.ts:130-133` | El orden lo garantiza el servidor; el cliente no reordena. |
| Abrir conversación | `POST messaging/threads` | `mock` | `Thread` — **200 si existía, 201 si la creó** | `threads.contract.ts:202-208` | **Índice único** por (usuario, participante) y por grupo. Sin él, doble clic en «Mensaje» abre dos conversaciones con la misma persona y los mensajes se reparten entre las dos sin poder unirlas después. El hilo de grupo es **uno solo** y lo comparten todos sus miembros. |
| Histórico | `GET messaging/threads/{id}/messages?limit&before` | `mock` | `{ currentUserId, messages, nextCursor, hasMore }` | `features/messaging/api/contracts/messages.contract.ts:227-240` | Paginación hacia atrás, `messages` **siempre ascendente** dentro de la página. `nextCursor` es opaco: el cliente lo reenvía tal cual. Un cursor que ya no existe debe degradarse a «última página», nunca 500. |
| Enviar | `POST messaging/threads/{id}/messages` | `mock` | `Message` — **201 nuevo, 200 si el `clientMessageId` ya existía** | `messages.contract.ts:249-256` | **Idempotencia por (threadId, clientMessageId), índice único.** Es requisito, no extra: el botón «Reintentar» reenvía el mismo id, y sin esto cada reintento duplica la conversación. Y **enviar tiene que mover la fila de la bandeja** (`lastMessage` + `updatedAtUtc`). |
| Marcar leído | `POST messaging/threads/{id}/read` | `mock` | `{ ok: true }` | `messages.contract.ts:259-262` | Tiene que **poner `unreadCount` a 0 de verdad**. Ver §5: era un 200 que no cambiaba nada. |
| Estoy escribiendo | `POST messaging/threads/{id}/typing` | `mock` | 204 | `messages.contract.ts:272-278` | Señal efímera, TTL ~6 s, y **reemitida por el canal en vivo**. Sin canal no sirve para nada (ver §5). |
| **Silenciar / reactivar** | `PUT messaging/threads/{id}/muted` | `mock` **(nuevo)** | `Thread` entero | `features/messaging/api/contracts/thread-settings.contract.ts` | **Nuevo en esta pasada.** `Thread.muted` se pintaba y **nadie podía escribirlo**. `PUT` de un booleano y no dos rutas: es idempotente y un reintento no lo alterna sin querer. Ojo: guardar el booleano no basta — **hay que dejar de mandar la notificación**, o es un interruptor que no apaga nada. |
| **Subir adjunto** | `POST messaging/uploads` (multipart, campo `file`) | `mock` **(nuevo)** | `UploadedAttachment` (201) | `features/messaging/api/contracts/uploads.contract.ts` | **Nuevo en esta pasada.** Estaba mencionado en un comentario y no existía, así que el cliente mandaba `uploadId: null` **siempre** y el binario no salía de la máquina. Tú decides `kind` (**por la firma del fichero, no por la extensión**), `metaLabel` y el `aspect` de las imágenes. Límite de tamaño → 413; tipo no admitido → 415. |
| Canal en vivo | `GET messaging/stream` (SSE) | `mock`… **y ni eso**: no está mockeado | `features/messaging/api/contracts/stream.contract.ts` | Es el que desbloquea el indicador de «escribiendo» y los recibos de lectura ajenos (ver §5). **Punto a acordar: la autenticación.** `EventSource` no admite cabeceras, así que el `Authorization: Bearer` no viaja. O cookie `HttpOnly` válida para esa ruta (preferido), o token de vida corta en query string aceptado SÓLO ahí y nunca registrado en los logs. El contrato asume lo segundo; si prefieres lo primero, se borra el parámetro y no cambia nada más. |

---

## 4. `falta modelo` — la autoría. El encargo grande.

**La pregunta que hoy no tiene respuesta en ningún sitio:** «¿quién programó esta sesión?»,
«¿quién cambió el plan?», «¿quién anotó esta métrica?», «¿quién miró mi peso?».

Se barrió `features/**/api/contracts/**` y `shared/**` entero. El resultado:

- `TrainingSessionSchema`, `SessionDetailSchema`, `CalendarEventSchema` → **nada**. Ni
  `createdBy`, ni `plannedBy`, ni `updatedBy`.
- `PlanVersionSummarySchema` → **nada**. `activatePlan()` no registra actor.
- `ActivityResultViewSchema` → tiene `recordedAtUtc` y **no** `recordedBy`.
- `SessionCommentSchema` → `authorName` y `authorRole`, pero **sin `authorId`**: no es
  atribuible ni enlazable.
- Lo único que existe es `assignedBy: string` en el widget de Inicio — un nombre escrito a
  pelo, sin id, porque en el modelo de sesión no había dónde mirarlo. Es la prueba de que
  el producto ya echó esto de menos y lo parcheó mal.

**Por qué los dos contratos existen igualmente.** `person-activity.contract.ts` (Personal) y
`member-activity.contract.ts` (Teams) están escritos y mockeados porque escribir la forma
del dato es la única manera de encargarlo sin ambigüedad. El fixture **es** la
especificación: enseña las cuatro clases de entrada que la ficha tiene que saber pintar —
programar, cambiar el plan, anotar una métrica y **leer** algo tuyo.

**Lo que hace falta por tu lado, en orden:**

1. Actor (`id` + `kind`) en la creación y edición de sesión, en la activación de versión de
   plan y en el resultado de actividad. El `kind` incluye `system` y `siku`: el asistente
   programa sesiones y el sistema activa planes, y un registro que sólo contemple personas
   obliga a mentir justo en las entradas que más extrañan al usuario («yo no puse eso»).
2. **Registro de LECTURA sobre los ámbitos sensibles** (salud). Es la entrada que hoy no
   existe en ninguna parte y la que más importa: la fila de un coach dice «tocó tu plan
   hace 16 h» —que es una escritura— y nunca dice «miró tu peso».
3. `authorId` en `SessionComment` (hoy sólo hay nombre y rol, sin id).

---

## 5. Campos que hoy MIENTEN

Se pintan en pantalla y **nadie los escribe nunca**, así que envejecen sin que nadie se
entere. Ordenados por gravedad.

### 5.1 · Arreglados en esta pasada (eran mentiras del mock)

| Campo | Dónde se pinta | Qué pasaba | Estado |
|---|---|---|---|
| `Thread.unreadCount` | `features/messaging/components/messaging-view.tsx:291` | `POST .../read` devolvía `{ok:true}` y **no tocaba nada**: leías la conversación entera y el globo seguía en 5. Un test lo daba por bueno porque comprobaba la RESPUESTA, no el efecto. | ✅ el mock lo baja · test que se pone rojo al quitar el arreglo |
| `Thread.lastMessage` · `Thread.updatedAtUtc` | `messaging-view.tsx:274,289` | Enviar creaba el mensaje pero no tocaba la fila: la vista previa de la izquierda seguía siendo la vieja. Y como `updatedAtUtc` no se movía, **el disparador de sincronización en vivo no se activaba nunca** — no había ningún camino por el que un mensaje entrante apareciera solo. | ✅ enviar mueve la fila · test |
| `Thread.lastMessage.readByPeer` | `messaging-view.tsx:261` | El doble check marcado de la bandeja sólo existía en el fixture. | ✅ productor simulado (`applyPeerReadToRow`), igual que ya se hacía con los mensajes |
| `Thread.muted` | `messaging-view.tsx:280` | Campana tachada sin ninguna acción capaz de cambiarla: un club silenciado lo estaba **para siempre**. | ✅ `PUT .../muted` + botón real en la cabecera del hilo |
| `SendAttachment.uploadId` | `messaging-container.tsx` | Siempre `null`: el binario no salía de la máquina. La burbuja enseñaba el nombre del fichero y detrás no había nada. | ✅ `POST messaging/uploads` + subida real antes de adjuntar |
| Ámbito de la invitación al equipo | `my-team.handlers.ts` | El `scope` se recibía y se tiraba → invitado a la temporada A, visible en la B. | ✅ se guarda y el `GET` filtra · test de control incluido |

### 5.2 · Siguen mintiendo, y sólo tú puedes arreglarlas

| # | Campo | Dónde se pinta | Por qué miente |
|---|---|---|---|
| 1 | **`Coach.sessionsPlanned`** | `my-coaches-view.tsx:1102,1467` (+ suma de sección `:138`, panel `person-detail-panel.tsx:141-143`) | Número del fixture. Los coaches nuevos nacen con `0` y **nada lo incrementa jamás**, en ninguna feature. Se pinta en cuatro sitios como si fuera un hecho. |
| 2 | **`Coach.lastActivityAtUtc`** («Tocó tu plan hace 16 h») | `my-coaches-view.tsx:1104` | Ninguna mutación lo escribe. Su productor real es el registro de autoría de §4. |
| 3 | **`Coach.role`** («Coach principal», «Fuerza») | `my-coaches-view.tsx:787,1137-1140` | Texto libre y **ningún formulario de la app lo escribe**: el invite lo fija a `null` y aceptar una solicitud también. Además, al ser texto libre no se puede agrupar, filtrar ni contar. |
| 4 | **Toda la sección «Solicitudes entrantes»** (`CoachRequest.*`) | `my-coaches-view.tsx:994-1070` | **No existe NINGÚN flujo que cree una solicitud entrante.** Sólo el fixture. Al aceptar o rechazar la única que hay, la sección desaparece para siempre. |
| 5 | **`CoachRequest.requestedScopes`** | *no se pinta* | El contrato afirma en su comentario que *«la pantalla lo enseña junto al botón de aceptar»*. **Es falso**: no aparece en ningún componente. Se sigue aceptando a ciegas. Es deuda de pantalla, no tuya — anotada aquí para que no la des por hecha. |
| 6 | **`TeamAthlete.compliance`** («24 de 26 · 4 semanas») | `my-team-view.tsx:414-435` | Fixture puro. Y el rótulo «4 semanas» es un **literal** (`lib/i18n/dictionaries/planning.ts:1182`): el `windowDays` real del contrato no se lee, así que si algún día la ventana son 30 días, la pantalla seguirá diciendo 4 semanas. |
| 7 | **`TeamMember.joinedAtUtc`** («En el equipo desde octubre de 2025») | `my-team-view.tsx:333-337,466-468,565-567` | El alta no lo escribe y no existe flujo de «aceptar invitación» en esta feature. Nadie lo pone nunca. |
| 8 | **`TeamAthlete.nextSession`** | `my-team-view.tsx:318-327` | Fixture. Debería salir del calendario real de esa persona. |
| 9 | **`TeamAssistant.coveredAthleteCount`** («Cubre 2 atletas») | `my-team-view.tsx:463-465` | Fixture; el alta lo fija a `null` y **ninguna acción de la pantalla puede cambiarlo**. |
| 10 | **Tareas `complete_sessions` y `needs_plan`** | `my-team-view.tsx:853-869` | Declaradas en el fixture. Completar sesiones en el calendario **no las apaga**. Su cuenta es cosa tuya: `complete_sessions` sobre la temporada del parámetro (NO sobre la ventana móvil de `compliance`, que es otro hecho), `needs_plan` = cero sesiones futuras dentro de la temporada. |
| 11 | **`ThreadParticipant.online` · `presenceLabel`** («En línea hace 2 min · Responde en ~15 min») | `messaging-view.tsx:355` | Fixture. Los hilos creados en runtime nacen con `false`/`null`. **No se ha declarado un endpoint de presencia a propósito**: `online` y `lastSeenAt` son modelables, pero *«responde en ~15 min»* es una estadística que **nadie calcula ni puede calcular hoy**, y la etiqueta viene pre-formateada del servidor, así que no se puede partir. **Decisión tuya:** o mandas datos crudos (`online`, `lastSeenAtUtc`) y el cliente redacta, o la línea de presencia se retira. Declarar el campo tal cual está sería prometer lo imposible. |
| 12 | **`ThreadMessagesResponse.peerTypingLabel`** («Ana está escribiendo…») | `messaging-view.tsx:69` | **Indicador inalcanzable.** Está en el fixture, pero el handler no lo devuelve y su único productor real es el evento `thread.typing` del canal SSE, que no existe. No se ha simulado en el mock a propósito: un «está escribiendo» al que nunca sigue un mensaje es peor que no tenerlo. **Se desbloquea con `GET messaging/stream`.** |
| 13 | **`ThreadParticipant.verifiedLabel` · `roleLabel`** | `messaging-view.tsx:348` (verified) y `:251` (roleLabel) | Sólo fixture. Además `roleLabel` sólo se pinta cuando `kind === 'assistant'`, así que «Coach», «Médico», «Club» y «Atleta» **nunca se ven** (deuda de pantalla, no tuya). |
| 14 | **`sportLabels` de los invitados** | `my-coaches-view.tsx:1409` · `my-team-view.tsx:1010-1014` | Productor **falso**: el mock capitaliza el código («Natacion», sin tilde) en vez de traducirlo por el catálogo. En backend real tiene que venir del catálogo de deportes. |

---

## 6. Acciones que hoy no llaman a nada

No son huecos de contrato, pero están en el mismo sitio y las verás al probar:

| Acción | Dónde | Estado |
|---|---|---|
| Videollamada · Buscar en la conversación · Más opciones (cabecera del hilo) | `messaging-view.tsx` | `<button>` sin `onClick`. Decisión de diseño pendiente. |
| «Preguntar a SIKU» (composer) | `messaging-view.tsx:929` | Sin `onClick`. |
| Reproducir nota de voz | `messaging-view.tsx:717` | Es un `<span>`, no un botón. |
| CTA «Ver plan» de la tarjeta de plan | `messaging-view.tsx:676` | Es un `<span>` e **ignora `plan.href`**, que sí viaja en el contrato. |
| Grabar nota de voz | `messaging-container.tsx:274-286` | La onda se genera con `Math.random()`: no hay `MediaRecorder` ni permisos de micrófono. El flujo posterior (subida + envío) ya es real. |
| «Mensaje» desde Teams | `my-team-view.tsx:348,514,595` | Va a `/messages` genérico, no al hilo de esa persona. En **Personal ya está resuelto** (`components/coaches/my-coaches-with-messaging.tsx` usa `POST messaging/threads`); Teams puede copiar el mismo patrón — no necesita backend nuevo. |
| «Ver calendario» desde Teams | `my-team-view.tsx:360,925` | Va al calendario de la temporada, sin filtrar por persona: el calendario ignora `?athlete=`. |

---

## 7. Qué hace falta de ti, en orden de bloqueo

1. **El shape de `GET planning/my-coaches` y `GET planning/my-team`** (§0). Es lo único
   que impide desmockear dos pantallas que ya existen en tu lado.
2. **`?season` en `GET planning/my-team`**, y que la respuesta diga qué temporada resolvió.
3. **La decisión sobre solicitudes entrantes**: `planning/my-coaches/requests/{id}/decision`
   (inventado) contra `user-relations` (real). Puede cambiar un contrato entero.
4. **Si `TeamAssistant.permission` lleva ámbito o no.** Hoy la pantalla dice «de esta
   temporada» sobre un dato que no lo sabe.
5. **Autoría** (§4). Es el trabajo más largo y el que más se nota.
6. **Mensajería entera**, con el canal SSE y su autenticación acordada.
7. **Presencia** (§5.2 #11): datos crudos o retirar la línea.

---

*Verificado el 2026-08-11: probes HTTP contra `beta-api.trainingview.es` (401/404), lectura
de `api-spec/app-api.json` y `shared/auth/real-app-modules.ts`, y suite de contratos y
mocks de las tres features en verde. Cada arreglo de §5.1 lleva un test que se pone rojo al
deshacerlo — comprobado deshaciéndolo.*
