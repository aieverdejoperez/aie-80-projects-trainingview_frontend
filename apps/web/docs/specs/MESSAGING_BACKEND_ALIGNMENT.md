# Mensajería (R010) — guía de conexión con backend

**Para:** quien implemente los endpoints de mensajería en el AppApi.
**Estado:** frontend terminado y funcionando contra MSW. Backend: **cero endpoints**.
**Pantalla:** `/es/messages` · **Feature:** `apps/web/features/messaging/`

Este documento es el contrato completo. No hay que leer el código del frontend para
implementar el backend: todo lo que hay que saber está aquí, y lo que está aquí está
además expresado como esquemas Zod ejecutables y como tests que se pueden correr.

---

## 1. Cómo está montado esto (y por qué te ahorra tiempo)

El frontend se ha construido **frontend-first**: la pantalla está entera, el contrato
está declarado en Zod y el mock MSW **implementa la semántica real**, no devuelve un
JSON fijo. Consecuencias prácticas:

- **La spec es ejecutable.** Los tests de
  `features/messaging/api/mocks/messaging.handlers.test.ts` describen el comportamiento
  esperado (paginación, idempotencia, orden). Cuando el backend exista, esos mismos
  tests, apuntados a él, son la batería de aceptación. No hay que escribirlos otra vez.
- **Los esquemas son `.strict()`.** Si la respuesta real trae un campo que el contrato
  no declara, el parseo **falla ruidosamente** en desarrollo en vez de ignorarlo en
  silencio. Es deliberado: un campo de más suele significar que alguien cambió el DTO
  sin avisar.
- **Conectar es progresivo, endpoint a endpoint.** No hay un "big bang": ver §7.

| Archivo | Qué es |
|---|---|
| `api/contracts/threads.contract.ts` | Lista de hilos |
| `api/contracts/messages.contract.ts` | Histórico, envío, leído, escribiendo |
| `api/contracts/stream.contract.ts` | Canal en vivo (SSE) y sus eventos |
| `api/mocks/messaging.handlers.ts` | Implementación de referencia de todo lo anterior |
| `api/mocks/messaging.handlers.test.ts` | **Batería de aceptación** |
| `lib/outbox.ts` | Bandeja de salida del cliente (no toca backend, pero explica por qué existe `clientMessageId`) |

---

## 2. Convenciones generales

- **Prefijo:** todas las rutas cuelgan de `/api/v1/`. En el código del frontend se
  escriben sin prefijo (`messaging/threads`) porque lo añade `apiClient`.
- **Casing:** `camelCase` en peticiones y respuestas (el host .NET ya serializa así).
- **Fechas:** ISO-8601 **con offset explícito** (`2026-08-06T10:32:00Z` o
  `...+02:00`). Sin offset el contrato lo rechaza. Todos los campos temporales
  terminan en `Utc` por convención de nombre; el valor debe ser un instante absoluto.
- **Autenticación:** `Authorization: Bearer` como el resto del AppApi. **Excepción: el
  stream SSE**, que no puede llevar cabeceras — ver §6.
- **Ids:** cadenas opacas. El frontend no las parsea ni asume formato.

---

## 3. Endpoints

| Método | Ruta | Para qué |
|---|---|---|
| `GET` | `messaging/threads` | Bandeja: lista de conversaciones |
| `POST` | `messaging/threads` | Abrir la conversación con alguien (buscar-o-crear) |
| `GET` | `messaging/threads/{threadId}/messages` | Histórico paginado de un hilo |
| `POST` | `messaging/threads/{threadId}/messages` | Enviar (idempotente) |
| `POST` | `messaging/threads/{threadId}/read` | Marcar el hilo como leído |
| `POST` | `messaging/threads/{threadId}/typing` | "Estoy escribiendo" |
| `GET` | `messaging/stream` | Canal en vivo (SSE) — §6 |

### 3.1 `GET messaging/threads`

Devuelve un **array directo** (no envuelto en un objeto) con las conversaciones del
usuario autenticado, **ordenadas por `updatedAtUtc` descendente**.

```jsonc
[
  {
    "id": "thr-coach-laura",
    "kind": "dm",                         // dm | group | assistant
    "participant": {
      "id": "usr-laura",
      "name": "Coach Laura",
      "initials": "CL",                   // ya calculadas por el servidor
      "avatarUrl": null,
      "roleLabel": "Coach",               // etiqueta de la cabecera, o null
      "verifiedLabel": "Coach verificada", // o null
      "online": true,                     // grupos y asistente: siempre false
      "presenceLabel": "En línea hace 2 min · Responde en ~15 min"
    },
    "lastMessage": {
      "text": "¿Listo para la sesión de hoy?",
      "sentAtUtc": "2026-08-06T08:12:00Z",
      "senderId": "usr-laura",
      "kind": "text",                     // text | image | voice | file | plan
      "fromMe": false,
      "readByPeer": false                 // sólo significativo si fromMe
    },
    "unreadCount": 2,
    "muted": false,
    "updatedAtUtc": "2026-08-06T08:12:00Z"
  }
]
```

**`lastMessage` puede ser `null`.** Un hilo recién abierto con `POST
messaging/threads` (§3.1-bis) existe y todavía no tiene ningún mensaje. Se manda
`null`, no un mensaje con el texto en blanco: un mensaje inventado obliga a rellenar
`senderId` y `sentAtUtc` con datos que no existen, y el cliente los pinta (la fila
enseñaría la hora de envío de un mensaje que nadie mandó). Con `null` la bandeja
escribe "Sin mensajes todavía".

### 3.1-bis `POST messaging/threads` — abrir la conversación con alguien

```jsonc
// Petición — UNA de las dos formas, nunca las dos
{ "participantId": "ath-ana-serrano" }   // conversación 1:1
{ "groupId": "grp-running-madrid" }      // MURO DEL GRUPO
```

**Respuesta: el hilo**, con el shape de §3.1.

- `200` si **ya existía** una conversación con esa persona → devuelve **esa**.
- `201` si **no existía** → la crea vacía (`lastMessage: null`, `unreadCount: 0`).

**Es buscar-o-crear, no crear.** El botón que lo dispara es "Mensaje" en la ficha de
un atleta (`/athletes`) y en la cabecera de una conversación: quien pulsa sabe **a
quién** quiere escribir, nunca en qué hilo. Antes de este endpoint el frontend sólo
sabía listar hilos y pedir uno por `threadId`, así que no había forma de contestar
"¿cuál es el hilo con esta persona?" y el botón no podía funcionar.

**Idempotencia por participante — es el requisito, no un extra.** Índice único por
`(usuario autenticado, participante)`. Sin él, pulsar dos veces —doble clic, volver
atrás y repetir, dos pestañas— abre **dos conversaciones con la misma persona**: la
bandeja enseña dos filas idénticas y los mensajes se reparten entre ambas sin forma
de unirlas después. Es el mismo problema que resuelve `clientMessageId` en el envío
(§4), un nivel más arriba.

**Abrir no es actividad.** Con `200`, no toques `updatedAtUtc` ni `unreadCount`:
mirar una conversación no la sube en la bandeja (para marcarla leída está
`POST .../read`, que es una acción distinta y explícita).

**Sobre `participantId`.** Es el id de la otra persona *tal como la conoce el
cliente*: hoy el que devuelve `GET athletes` (el roster del entrenador). El servidor
lo resuelve contra su directorio de usuarios. Si prefieres exigir el `userId`, hay
que exponerlo en `GET athletes` — hoy `AthleteSummary` no lo trae, y el frontend no
puede inventárselo. Dilo y se cambia el contrato.

**Grupos — RESUELTO.** Con `groupId` el endpoint abre (o encuentra) **el muro del
grupo**: `kind: "group"` y el campo nuevo `groupId` en el hilo.

- **La idempotencia aquí es POR GRUPO, y ni siquiera por usuario.** El hilo del grupo es
  UNO SOLO y lo comparten todos sus miembros: índice único por `groupId`. Dos entrenadores
  del mismo club que pulsen "Mensaje al grupo" tienen que caer en la misma conversación;
  si cada uno abriera la suya, el grupo tendría dos muros y la mitad de la gente leería
  sólo uno.
- **Los destinatarios NO se almacenan en el hilo: se derivan del grupo en cada envío.** Es
  la razón de ser de `groupId` y lo que hacía falta decidir antes de cablear el botón. Si
  el hilo guardara una lista de participantes, sería una foto congelada del día en que se
  creó: quien entrara en el club después no vería nada y quien se fuera seguiría
  leyéndolo todo. Con `groupId`, las altas y las bajas cambian solas quién lo recibe.
- **`participant` describe al GRUPO** (nombre del grupo, iniciales), y va siempre con
  `online: false` y `presenceLabel: null`: un grupo no tiene presencia.
- **`groupId` es `null` en las conversaciones 1:1.** Lleva `.default(null)` en el contrato
  para que un backend que aún no lo mande no tire el parseo de la bandeja entera.
- **Autorización:** sólo un miembro del grupo puede abrir su muro → **403** en caso
  contrario. Ver `PERMISSIONS_BACKEND_ALIGNMENT.md`.

**Ojo con `updatedAtUtc`:** no es decorativo. Mientras no exista el canal en vivo, el
frontend sondea esta lista y usa el cambio de `updatedAtUtc` del hilo abierto como
señal de "hay algo nuevo dentro". Si no se actualiza al llegar un mensaje, **la
conversación abierta no se refresca**. Debe cambiar con cualquier cosa que altere el
hilo: mensaje nuevo, recibo de lectura, cambio de no leídos.

**Textos ya formateados.** `presenceLabel`, `roleLabel`, `verifiedLabel` y
`voice.durationLabel` llegan listos para pintar. Es intencionado: la lógica de
"En línea hace 2 min" depende de la hora del servidor, y calcularla en el cliente
produce desfases. Si algún día hace falta localizarlos, se cambia el contrato; hoy no.

### 3.2 `GET messaging/threads/{threadId}/messages`

**Query params:** `limit` (por defecto 40) · `before` (cursor opaco, opcional).

Paginación **hacia atrás**, que es como se lee un chat: sin `before` devuelve los
mensajes **más recientes**; cada llamada siguiente pide los anteriores.

```jsonc
{
  "currentUserId": "usr-me",
  "messages": [ /* … ASCENDENTE: el más antiguo primero … */ ],
  "nextCursor": "msg-104",   // cursor para pedir la página ANTERIOR, o null
  "hasMore": true            // ¿queda histórico por encima?
}
```

Reglas, que son las que verifica el test:

1. **`messages` va ascendente** (más antiguo primero) *dentro de la página*.
2. **`before` es exclusivo:** devuelve lo estrictamente anterior a ese cursor. Ni
   solapes ni huecos con la página que el cliente ya tiene.
3. **`nextCursor` es el cursor de la página anterior.** En la implementación de
   referencia es el id del mensaje más antiguo de la página devuelta, pero es
   **opaco**: puedes usar un id, un timestamp o un token firmado. El cliente lo
   reenvía tal cual y no lo interpreta.
4. **`nextCursor` es `null` cuando `hasMore` es `false`.**
5. **Un cursor desconocido no es un 500.** Se degrada a "última página". Un cursor
   viejo (mensaje borrado, por ejemplo) no puede romper la pantalla.
6. `nextCursor` y `hasMore` **tienen valor por defecto en el contrato** (`null` /
   `false`). Un backend v1 que aún no pagine puede devolver el hilo entero sin ellos
   y la pantalla funciona; simplemente no ofrecerá "cargar anteriores".

**Mensaje individual:**

```jsonc
{
  "id": "msg-104",
  "threadId": "thr-coach-laura",
  "senderId": "usr-laura",
  "clientMessageId": null,       // eco del id de cliente — §4
  "authorKind": "peer",          // me | peer | assistant | system
  "authorName": "Coach Laura",   // null en dm 1:1 propio; los grupos lo necesitan
  "authorInitials": "CL",        // máx. 3 caracteres, o null
  "kind": "text",                // text | image | voice | file | plan | system
  "text": "¿Listo para la sesión?",
  "sentAtUtc": "2026-08-06T08:12:00Z",
  "readAtUtc": "2026-08-06T08:15:00Z"   // sólo si ya fue leído; si no, se omite
}
```

`authorKind` **lo resuelve el servidor**. No mandes sólo `senderId` esperando que el
cliente lo compare con `currentUserId`: al hacerlo en el cliente, un hilo de grupo o
un mensaje del asistente se alinean mal y el bug aparece sólo en producción.

**Cuerpos por tipo** — se manda el objeto que corresponde a `kind`, el resto va
ausente o `null`:

```jsonc
// kind: "image"  — `text` hace de pie de foto
"image": { "url": "https://…", "aspect": 1.78 }   // aspect reserva el hueco: sin salto de layout

// kind: "voice"
"voice": {
  "durationLabel": "0:42",
  "durationSec": 42,
  "waveform": [30, 65, 20, 90]   // amplitudes 0–100 YA submuestreadas por el servidor
}

// kind: "file"
"file": { "name": "informe.pdf", "metaLabel": "PDF · 1,2 MB", "url": "https://…" }

// kind: "plan"  — plan de entrenamiento compartido en el chat
"plan": {
  "eyebrow": "PLAN SEMANA 4",
  "title": "Bloque de construcción",
  "subtitle": "5 sesiones · 320 TSS",
  "ctaLabel": "Ver plan",
  "icon": "swim",          // NOMBRE DE ICONO DEL SISTEMA, nunca un emoji
  "href": "/es/plan/…"     // o null
}

// kind: "system" — aviso; el texto va en `text` y no lleva objeto propio
```

`waveform` **la calcula el servidor**. Mandar el audio crudo para que el cliente lo
analice significa descargar el fichero entero sólo para pintar 40 barritas.

### 3.3 `POST messaging/threads/{threadId}/messages`

```jsonc
// Petición
{
  "clientMessageId": "3f9a…",   // UUID v4 generado por el CLIENTE — obligatorio
  "text": "Voy de camino",
  "attachment": null            // o el descriptor de §5
}
```

**Respuesta: el mensaje creado**, con el shape de §3.2 y `clientMessageId` de vuelta.

- `201` si se creó.
- `200` si ese `clientMessageId` **ya existía** en ese hilo → devuelve el **mensaje
  existente**, sin crear nada. Ver §4.

Validación: un mensaje sin texto **y** sin adjunto no es un mensaje (`400`).

### 3.4 `POST messaging/threads/{threadId}/read`

Sin cuerpo. Marca como leídos todos los mensajes del hilo para el usuario actual.
Responde `{ "ok": true }`. Debe poner `unreadCount` a 0 y tocar `updatedAtUtc`.

### 3.5 `POST messaging/threads/{threadId}/typing`

Sin cuerpo. Responde `204`. Señal efímera: registra que el usuario está escribiendo
con un **TTL corto (~6 s)** y reemítela por el canal en vivo a los demás
participantes. El cliente la manda **como mucho una vez cada 3 s**, no por tecla.

Es fire-and-forget: el cliente ignora su resultado y **nunca** pinta un error por
esto. Puede fallar sin consecuencias.

---

## 4. Idempotencia: `clientMessageId` (léelo, es el punto que más duele si falta)

Cada envío nace en el cliente con un UUID antes de salir a la red. El backend debe:

1. **Persistirlo** junto al mensaje.
2. **Devolverlo** siempre que exista.
3. **Deduplicar** con un índice único `(threadId, clientMessageId)`: si llega un POST
   con un id ya visto, no crear nada y devolver el mensaje existente con `200`.

**Por qué no es opcional.** Dos cosas dependen de esto:

- **El botón "Reintentar".** Cuando un envío falla, el mensaje se queda en pantalla
  marcado y el usuario puede reintentar. El reintento manda **el mismo id**. Sin
  deduplicación en servidor, cada reintento duplica el mensaje en la conversación de
  ambos — y no hay forma de arreglarlo desde el cliente.
- **La burbuja instantánea sin parpadeo.** Al pulsar Enter la burbuja aparece al
  momento en estado "enviando", antes de que el servidor conteste. Cuando el mensaje
  real llega —por la respuesta del POST o por el canal en vivo—, el cliente lo
  reconoce por `clientMessageId` y **sustituye** la burbuja provisional. Si el eco no
  vuelve, el cliente no puede emparejarlos y el mensaje se ve **dos veces**.

Emparejar por `texto + timestamp` no vale: dos "ok" seguidos son indistinguibles.

---

## 5. Adjuntos — **falta un endpoint**

El descriptor que viaja en el envío es:

```jsonc
{
  "kind": "image",        // image | file | voice
  "name": "foto.jpg",
  "metaLabel": "JPG · 820 KB",
  "uploadId": null,       // ← id devuelto por la subida
  "durationSec": 42,      // sólo voice
  "waveform": [30, 65]    // sólo voice
}
```

**`POST messaging/uploads` no existe ni está especificado aquí.** Hoy el cliente
construye el descriptor a partir del `File` elegido y manda `uploadId: null`; contra
el mock se ve el adjunto, pero **el binario no viaja a ninguna parte**. Para adjuntos
reales hace falta acordar: subida (multipart o URL prefirmada), límites de tamaño y
tipo, antivirus y caducidad de las URLs de descarga. Es una conversación aparte, no
un detalle de esta entrega.

Lo mismo con las notas de voz: la onda que se pinta al grabar es una animación local
(no hay permisos de micrófono cableados todavía). El flujo de UI está entero; lo que
falta es el `MediaRecorder` y el endpoint de subida.

---

## 6. Tiempo real

### 6.1 Hoy: sondeo (funciona, ya está en marcha)

Sin canal en vivo, el cliente sondea **sólo `GET messaging/threads`** cada 5 s, que es
la respuesta plana y barata, y usa el cambio de `updatedAtUtc` del hilo abierto para
revalidar **ese** hilo. Una petición ligera cada 5 s mantiene viva toda la pantalla.

No hace falta hacer nada para que esto funcione: es el modo por defecto. **Pero
depende de que `updatedAtUtc` se actualice de verdad** (§3.1).

### 6.2 Destino: SSE en `GET messaging/stream`

Se enciende con `NEXT_PUBLIC_MESSAGING_STREAM=true`. Al encenderlo, **el sondeo se
apaga solo** y no hay que tocar ni un componente.

**Por qué SSE y no WebSocket:** el tráfico es casi todo servidor → cliente. Lo que
sube el cliente ya tiene su POST idempotente y reintentable, cosa que un socket
complica. SSE es HTTP normal: atraviesa Cloudflare y el proxy sin configuración
especial, reconecta solo y se depura con `curl`.

**Formato.** Un único tipo de evento SSE sin nombre (`data:` a secas) que lleva un
JSON con discriminador `type`. Deliberado: los `event:` con nombre obligan a
registrar un listener por tipo y se rompen en silencio cuando aparece uno nuevo; con
discriminador, un tipo desconocido se ignora y ya.

```
data: {"type":"message.created","threadId":"thr-1","message":{…}}

data: {"type":"message.read","threadId":"thr-1","messageIds":["msg-1"],"readAtUtc":"2026-08-06T10:00:00Z"}

data: {"type":"thread.typing","threadId":"thr-1","actorId":"usr-laura","label":"Laura está escribiendo…","expiresAtUtc":"2026-08-06T10:00:06Z"}

data: {"type":"thread.updated","thread":{…}}

: ping
```

- `message.created` → el mensaje completo (shape de §3.2). Se emite **también al
  autor** (tiene otras pestañas y otros dispositivos abiertos).
- `message.read` → ids afectados + instante. Evita refrescar el hilo entero por un
  doble check.
- `thread.typing` → `label` **ya formateado** y `expiresAtUtc`. **No hace falta un
  evento de "ha dejado de escribir"**: el cliente lo borra solo al caducar. Ese
  evento es justo el que se pierde cuando cae la conexión y deja el indicador colgado
  para siempre.
- `thread.updated` → **el hilo entero**, no un parche. Un parche parcial obliga a los
  dos lados a acordar reglas de fusión y se desincroniza a la primera.
- **Heartbeat `: ping` cada ~15 s.** Sin él, los proxies matan la conexión por
  inactividad.

**Autenticación del stream — hay que decidirlo.** `EventSource` no permite cabeceras,
así que el `Authorization: Bearer` del resto de la app **no se puede mandar**. Dos
salidas:

- **(a)** Cookie de sesión `HttpOnly` válida para esa ruta. Preferible.
- **(b)** Token de vida corta en query string (`?access_token=`), aceptado **sólo** en
  esa ruta y **nunca** registrado en los logs de acceso.

El cliente implementa hoy **(b)** porque encaja con el almacenamiento de sesión
actual. Si prefieres **(a)**, se borra el parámetro en `stream.contract.ts` y no
cambia nada más.

Reconexión: backoff exponencial 1 s → 2 s → 4 s… con techo de 30 s, ya implementado.

---

## 7. Plan de conexión

Endpoint a endpoint, sin big bang. El interruptor es la variable
`NEXT_PUBLIC_REAL_APP_MODULES` y la lista de rutas reales de
`shared/auth/real-app-modules.ts`, donde ya está el bloque `messaging` preparado y
comentado: **según publiques rutas, se descomentan una a una** y ésas dejan de
mockearse. El resto sigue con MSW, así que la pantalla nunca se queda a medias.

Orden recomendado (cada paso es útil por sí solo):

1. **`GET messaging/threads`** → la bandeja izquierda deja de ser mock. Se ve enseguida
   si `updatedAtUtc`, `unreadCount` y `lastMessage` están bien.
1-bis. **`POST messaging/threads`** → el botón "Mensaje" de la ficha de un atleta abre
   la conversación de verdad, y "Mensaje al grupo" abre el muro. **Verifica aquí las dos
   idempotencias**: dos llamadas con el mismo `participantId` → la segunda `200` con el
   mismo `id`, no `201` con otro; y lo mismo con el mismo `groupId`, esta vez además
   desde DOS usuarios distintos, que deben caer en el mismo hilo.
2. **`GET …/messages`** → la conversación es real. Aquí se valida la paginación.
3. **`POST …/messages`** → enviar de verdad. **Verifica la idempotencia aquí**, no
   después: manda dos veces el mismo `clientMessageId` y comprueba que sólo hay un
   mensaje.
4. **`POST …/read`** → contadores de no leídos.
5. **`POST …/typing`** → indicador de escritura (sin efecto visible hasta el paso 6).
6. **`GET messaging/stream`** → `NEXT_PUBLIC_MESSAGING_STREAM=true`. El sondeo se apaga
   y todo pasa a ser instantáneo.
7. **Subida de adjuntos** — §5, requiere acuerdo previo.

Recuerda que `NEXT_PUBLIC_*` **se hornea en build**: cambiarlas exige redeploy.

---

## 8. Cómo verificarlo

```bash
# Batería de aceptación contra el mock (paginación, idempotencia, orden, contrato)
cd apps/web && npx vitest run features/messaging
```

Contra el backend real, esos mismos tests son la comprobación: apunta
`NEXT_PUBLIC_API_BASE_URL` a la API y quita el `server.use(...)` del mock.

Comprobación manual del stream:

```bash
curl -N -H "Accept: text/event-stream" \
  "https://beta-api.trainingview.es/api/v1/messaging/stream?access_token=…"
```

Al probar un endpoint sin sesión: **401 = existe · 404 = no desplegado · 500 = roto**.

---

## 9. Decisiones tomadas y su porqué

| Decisión | Porqué |
|---|---|
| `authorKind` lo resuelve el servidor | Comparar ids en el cliente alinea mal los hilos de grupo y los mensajes del asistente |
| Etiquetas ya formateadas (`presenceLabel`, `durationLabel`) | Dependen de la hora del servidor; calcularlas en el cliente produce desfases |
| `waveform` submuestreada en servidor | Si no, hay que descargar el audio entero para pintar 40 barritas |
| Paginación hacia atrás con cursor opaco, no `page`/`offset` | Un chat crece por el final: con offset, cada mensaje nuevo desplaza todas las páginas |
| `clientMessageId` obligatorio | Sin él no hay reintento seguro ni burbuja optimista — §4 |
| `POST messaging/threads` es buscar-o-crear (200/201) y no crear (201 siempre) | Quien pulsa "Mensaje" sabe a quién escribe, no en qué hilo; sin idempotencia por participante, dos clics = dos conversaciones con la misma persona — §3.1-bis |
| El cuerpo es una UNIÓN (`participantId` \| `groupId`), no un objeto con los dos opcionales | `{}` y `{participantId, groupId}` son peticiones sin sentido; con `.optional()` las dos pasarían la validación y llegarían al servidor para que decidiera él |
| El hilo de grupo guarda `groupId` y NO su lista de participantes | Una lista copiada al crear la conversación es una foto congelada: las altas no la reciben y las bajas la siguen leyendo — §3.1-bis |
| `lastMessage` nullable | Un hilo recién abierto no tiene mensajes; fabricar uno vacío obliga a inventar `senderId` y `sentAtUtc`, y esos datos se pintan — §3.1 |
| `thread.updated` manda el hilo entero | Un parche parcial exige reglas de fusión compartidas y se desincroniza |
| Typing con TTL en vez de evento de "ha parado" | El evento de parada es el que se pierde y deja el indicador colgado |
| SSE en vez de WebSocket | El tráfico es unidireccional; SSE es HTTP normal y atraviesa la infraestructura sin tocar nada |
| Esquemas `.strict()` | Un campo inesperado suele ser un DTO cambiado sin avisar: mejor que reviente en dev |

---

## 10. Lo que NO está hecho

- **Subida de adjuntos** (`POST messaging/uploads`) — §5.
- **Grabación real de voz**: falta `MediaRecorder` + permisos. El flujo de UI está.
- **Buscar dentro de una conversación**: el botón está en la cabecera, sin endpoint.
- **Silenciar / archivar**: `muted` se lee pero no hay endpoint para cambiarlo.
- **Traducciones**: el diccionario cae a español en los 7 idiomas (deuda TV-559).
