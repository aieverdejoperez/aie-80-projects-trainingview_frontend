# Huecos de backend — Planificador y editor de sesión

Qué pide la interfaz que **el backend todavía no da**, qué se enseña mientras tanto y qué
línea exacta hay que tocar cuando el dato llegue. Es el registro para que nada se quede
como maqueta al pasar a producción.

**Regla del proyecto** (ya escrita en
`apps/web/features/planning/calendar/lib/calendar-derive.ts`): *lo que el DTO real no trae
—TSS, distancia, calorías, desnivel, zonas— sale a cero y **no se inventa***. Este
documento existe para que esa regla se pueda cumplir sin perder de vista lo que falta.

Contratos implicados:
`apps/web/features/planning/sessions/api/contracts/sessions.contract.ts` ·
`apps/web/lib/data/session-editor-types.ts` ·
`apps/web/shared/sports-catalog/sports.contract.ts`

---

## G1 · Carga de la sesión (TSS)

**Qué pide la UI.** El diseño (Figma 18869:31539) rotula cada día con su carga —"58 TSS"—
y el hero con la carga semanal.

**Qué hay hoy.** `TrainingSessionSummary` solo trae `durationMin`, `distanceM` e
`intensity`. No existe TSS ni ningún otro escalar de carga.

**Qué se enseña mientras tanto.** MINUTOS reales (`durationMin`). Antes se calculaba
`Math.round(durationMin * 0.8)` y se pintaba como si fuera TSS: era un número inventado en
pantalla, en las barras del hero y en la pastilla de cada día.

**Qué hace falta.** `trainingLoad` (o `tss`) por sesión, numérico y opcional, en el summary
y en el detalle. Si el cálculo es del backend, mejor: la app no debe estimarlo.

**Dónde se enchufa.** `weekly-planner-container.tsx`, mapeo de `apiMapped` (campo `tss` del
VM). Una línea. Y la unidad visible en `TssLabel` y en el `title` de las barras
(`weekly-planner-view.tsx`).

---

## G2 · Métricas por bloque de la sesión

**Qué pide la UI.** Figma 18869:28288 dibuja cada bloque como una fila con ocho columnas:
DISTANCIA · DURACIÓN · RITMO · FC · %TSS · SERIES · DESC · RPE.

**Qué hay hoy.** `SessionBlock` (`lib/data/session-editor-types.ts`) tiene `duration_min`,
`distance_m`, `intensity` y el árbol `V6ExerciseNode` (que sí lleva `pace`, `rest`,
`multiplier` y `volume`). **No existen FC, %TSS ni RPE.**

**Qué hace falta.** Por bloque: `hrRange` (min/max ppm), `tssShare` (%) y `rpe` (1-10).
Prescritos, no ejecutados: esta pantalla es la sesión planificada.

**Dónde se enchufa.** `components/sesiones/session-block-card.tsx`. La tabla se construirá
con las ocho columnas y las tres que faltan saldrán a "—" hasta que el contrato las traiga.

---

## G3 · Distribución de tiempo en zonas

**Qué pide la UI.** Barra apilada Z1-Z5 con minutos y porcentaje por zona.

**Qué hay hoy.** `SessionZoneBar` (`components/sesiones/session-zone-bar.tsx`) la deriva de
los bloques: agrupa por `intensity` y suma `duration_min`. Es real, pero solo tan fina como
lo sean los bloques (una zona por bloque).

**Ojo — deuda pendiente.** La tarjeta de zonas de
`features/planning/calendar/components/session-detail-tabs/session-detail-social-tab.tsx`
(líneas ~81-100) tiene los valores **escritos a mano** (Z1 12% · 19:14, Z2 34% · 54:26…).
Sale igual para cualquier sesión. Hay que derivarla como en `SessionZoneBar` o no pintarla.

**Qué hace falta para la versión buena.** Reparto de zonas del plan
(`zones: [{ zone, minutes }]`) en el detalle de la sesión, que es lo que ya acepta el
`sessionPlan` al crear.

---

## G4 · Crear en el planificador escribe en OTRO dominio ⚠️

**El síntoma.** Añades una actividad a un día y **no aparece** en la semana.

**La causa.** `NewSessionModal` crea con `useCreateActivityMutation` → `POST /activities`
(dominio calendario). El planificador lista con `useSessionsQuery` →
`GET /training-sessions` (dominio sesión prescriptiva). Son dos almacenes distintos: en el
mock, `sessions.handlers.ts:149` solo lee del array `sessions`. La invalidación de caché es
correcta (`['planning','sessions']`), así que la lista **sí** se refresca — y vuelve igual,
porque lo creado vive en otro sitio.

**Decisión que hay que tomar (front + backend juntos).**
1. El alta rápida del planificador usa `POST /training-sessions` (ya existe en el contrato
   y el mock lo persiste), y `/activities` queda para el calendario. Es lo que recomienda
   el front: cada pantalla escribe en su dominio.
2. O el backend unifica: que una actividad de calendario con `sessionPlan` aparezca también
   en `GET /training-sessions`.

Mientras no se decida, **el alta desde el planificador no funciona de cara al usuario**.

---

## G5 · DELETE de sesión

**Qué hace la UI.** Arrastrar una sesión fuera de los días la tira: se quita al instante y
se manda `DELETE training-sessions/{id}`. Si falla, la tarjeta **vuelve** y se enseña el
error.

**Qué necesita del backend.** 204 sin cuerpo al borrar, 404 si no existe y 409 con
`errorCode` si el estado no permite borrar (por ejemplo, sesión completada).

**Nota.** El hook hacía `.delete().json().catch(() => {})`: el `.json()` reventaba con el
204 sin cuerpo y ese `catch` se tragaba también los 404 y 409 reales, así que un borrado
fallido llegaba a la interfaz como si hubiera ido bien. Corregido en
`api/queries/use-sessions.ts`.

---

## G6 · Fase de temporada, mesociclo y carga objetivo

**Qué pedía el diseño.** Cápsulas de mesociclo + "FASE DE CARGA · SEMANA 3 DE 4" +
"420 / 450 Uds" + una previsión ("al ritmo actual lo cierras el sábado").

**Qué hay hoy.** Nada de eso existe en ningún contrato. Estaba escrito a mano en el view y
se ha retirado; en su lugar hay una barra de progreso real (sesiones completadas sobre
planificadas de la semana visible).

**Qué hace falta.** Por semana: fase del mesociclo, índice de semana dentro del bloque
(3 de 4) y carga objetivo. La previsión es un cálculo derivado: mejor del backend, con su
propia regla.

---

## G7 · Catálogo de deportes: falta la familia

**Qué pide la UI.** El asistente de "Nueva sesión" (Figma 17824-10135) agrupa los deportes
en seis familias: Resistencia · Agua · Fuerza y fitness · Pelota y equipo · Raqueta y
precisión · Otros.

**Qué hay hoy.** `sports.contract.ts` expone `id`, `code`, `name`, `isActive` y `colorHex`.
**No hay familia ni categoría.**

**Qué hace falta.** `family` (o `category`) por deporte, con su orden de presentación.
Mientras no llegue, el front llevará un mapa `code → familia` en un único sitio, marcado
para borrarse en cuanto el campo exista.

---

## G8 · Material

**Qué pide la UI.** Alta de material desde la pestaña Material: ventana propia, texto
libre, tipo y notas, y que quede listado.

**Qué hay hoy.** No hay contrato de material ni handler. La pestaña es contenido estático.

**Qué hace falta.** `GET /material` y `POST /material` por atleta (id, nombre, tipo,
notas, alta/baja), y su relación opcional con la sesión.

---

## G10 · Biblioteca de Sesiones del planificador — MAQUETA ⚠️

**Estado: NO tocar hasta que haya backend.** Decisión de Laurent (2026-08-05): se deja como
está, anotada, y se arregla cuando Carles cierre el endpoint o al implementarla en beta.

**Qué pide la UI.** El panel lateral del planificador (320px, colapsable a 28px) lista
sesiones reutilizables por deporte y se arrastran a un día para programarlas.

**Qué hay hoy — todo inventado.** `LIBRARY_ITEMS_BY_SPORT` y `LIBRARY_SPORTS` en
`apps/web/features/planning/sessions/api/mocks/weekly-planner-fixtures.ts`: **12 sesiones
escritas a mano** ("Umbral en natación", "Rodaje de base", "Fuerza máxima"…) y **4 deportes
clavados** (natación, carrera, ciclismo, fuerza). No sale nada del backend, es igual para
todos los atletas y no se puede añadir ni quitar nada.

Y al soltar una en un día **no se crea ninguna sesión de verdad**: `handleCreateSessionInternal`
mete una tarjeta en `createdSessions` (estado local) que muere al recargar. Es el mismo
agujero que G4 por otro camino.

**Qué existe ya en el front y no se está usando.** El contrato front-first `GET
planning/library` (`features/planning/library/api/contracts/library.contract.ts`, TV-699),
su mock MSW, el hook `useLibraryQuery` y la página de Biblioteca completa
(`features/planning/library/`). El panel del planificador los ignora.

**Qué hace falta para que sea real.**
1. Origen de datos: un listado de sesiones reutilizables del atleta/entrenador.
2. Que cada ítem traiga su **estructura** (bloques), no solo la cabecera: sin ella,
   arrastrarla a un día crea una sesión vacía y la biblioteca no sirve de nada.
3. Un alta que persista: soltar en un día tiene que acabar en `POST training-sessions`.
4. Que el carrusel de deportes salga del catálogo real (`shared/sports-catalog`), no de
   una lista de cuatro.

**Preguntas para Carles (backend) — hay que cerrarlas antes de tocar el panel.**
1. ¿La biblioteca de sesiones reutilizables va a ser un **endpoint propio**
   (`GET planning/library`, ya especificado front-first en TV-699), o se resuelve como
   "sesiones plantilla" dentro de `training-sessions` (p. ej. un flag `isTemplate`)?
2. ¿Un ítem de biblioteca devuelve la **estructura completa** (bloques V6) o solo la
   cabecera (nombre, deporte, duración)? Sin bloques el arrastre no puede crear nada útil.
3. Al programar desde la biblioteca: ¿`POST training-sessions` con un `templateId` y el
   backend copia el contenido, o el front manda los bloques ya copiados?
4. El campo `sport` de un ítem, ¿es el `code` del catálogo de deportes
   (`sports.contract.ts`) para poder filtrar sin traducir nada por el camino?
5. ¿Y el sentido contrario — **guardar** una sesión existente en la biblioteca? Hoy hay un
   `useSaveLibrarySession` (`features/planning/calendar/api/use-save-library-session.ts`)
   que hace `POST /api/v1/planning/sessions/library` con `fetch` pelado, fuera del
   `apiClient` y del contrato, y que **se traga los fallos**: si el endpoint no existe
   devuelve el propio payload como si hubiera ido bien. O ese endpoint existe y se
   contrata en condiciones, o se retira.

**Dónde se enchufa cuando llegue.** `weekly-planner-container.tsx`: sustituir el `useMemo`
de `libraryItems` (hoy lee `LIBRARY_ITEMS_BY_SPORT`) y `librarySportsList` por la query
real, y borrar los dos fixtures. El view no cambia: ya recibe los ítems por props.

---

## G9 · Semana ISO (consistencia, no hueco)

El planificador calcula su semana con helpers propios (`getWeekMonday`, `isoToDayIndex`) y
el calendario con `isoWeekOf` (`calendar-derive.ts`), que trabaja en UTC y da además el
número de semana ISO. Son dos respuestas posibles a "qué semana es esta". Hay que exportar
`isoWeekOf` y que el planificador la consuma, para que el rótulo de semana y el filtrado
coincidan siempre con el calendario.
