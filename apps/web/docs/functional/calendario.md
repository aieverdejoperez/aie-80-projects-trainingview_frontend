# Documentación funcional — Calendario (/es/app/planning/calendar)

> Ticket: TV-640 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `features/planning/calendar/components/calendar-view.tsx` (visual puro)
> - `features/planning/calendar/components/calendar-container.tsx` (wiring de datos)
> - `features/planning/calendar/components/calendar-view-props.ts` (contrato visual)
> - `features/planning/calendar/api/contracts/calendars.contract.ts` (lista + CRUD calendarios)
> - `features/planning/calendar/api/contracts/calendar-view.contract.ts` (eventos enriquecidos)
> - `features/planning/calendar/api/contracts/calendar-summary.contract.ts` (panel resumen)
> - `features/planning/calendar/api/mocks/calendar.handlers.ts` (+ `fixtures/*.json`)
> - `features/planning/calendar/api/queries/*` (hooks TanStack Query)
> - `app/(app)/planning/calendar/page.tsx` (ruta) · `lib/routes/config.ts` (`figmaFrame: PAGE-R011.C001-calendar`)

## Funciones

- **Selector multi-calendario** (`CalendarSelector`): muestra una pestaña (`CalendarTab`, `role="tab"`) por cada calendario del usuario, sin máximo. Cada pestaña pinta un punto de color con el token semántico de marca del calendario (`var(--color-${color})`, no hex) y marca el calendario por defecto con `· def.`. Al pulsar se cambia el calendario activo (`onSelectCalendar`).
- **Alta de calendario** (`+ Nuevo calendario`, `eventId="planning.calendar.create-calendar"`): crea un calendario vía `POST /calendars`. El nombre se deriva de forma determinista del nº de calendarios existentes (`Calendario {count+1}`) — aún no hay modal de nombre/color. Al crear, selecciona el nuevo calendario. El botón muestra estado `loading`/`disabled` mientras el alta está en vuelo.
- **Nueva sesión** (`eventId="planning.calendar.create"`): no abre modal aquí; navega añadiendo `?new=1` (y `&date=` opcional) a la ruta actual (`onCreate`).
- **Tres bloques de eventos** (`BlockSection`): los eventos se agrupan y renderizan por área de vida del atleta, en orden fijo **deportiva → profesional → alimentación**. Solo se muestran los bloques que tienen eventos. Cada bloque lleva un `Pill` con su etiqueta (tono `primary` para deportiva, `neutral` para el resto) y el conteo de eventos.
- **Tarjeta de evento**: por cada evento muestra título, día + hora (`dayLabel · timeLabel`, formateados en `es-ES`, zona UTC), subtítulo opcional, duración formateada (`formatMin` → `h`/`min`) y carga (`Carga {load}`) cuando es mayor que 0.
- **Panel de resumen** (`SummaryPanel`, lo último implementado en el alcance del calendario): tres métricas agregadas del rango — Volumen (nº eventos), Tiempo (`totalTimeMin` formateado) y Carga (`totalLoad`) — más un desglose **Por bloque** (volumen · tiempo · carga de cada bloque). Mientras carga muestra "Cargando resumen…".
- **Indicador de sincronización** (`ApiSyncHint`): franja monoespaciada al pie con el estado de los contratos del calendario (`Sincronizando…` / `Contrato calendar no disponible` / `Contrato calendar OK · N eventos`).
- **Estados de carga/error**: bloque "Sincronizando con el contrato del calendario…" mientras `apiSync==='loading'`; bloque de error "No se pudo cargar el calendario. Inténtalo de nuevo." si `apiSync==='error'`; estado vacío "Este calendario no tiene eventos en el rango actual." cuando no hay bloques.

## Propósito

- Dar al atleta la **visión multi-semana** de su carga programada agrupada por las tres áreas de vida (deportiva, profesional, alimentación), no solo entrenamientos, según la visión CEO (Martí, Necesidad TV-707).
- Soportar **varios calendarios por usuario** (sin máximo) con un selector que scopea toda la vista por `calendarId`.
- Ofrecer una **lectura agregada inmediata** (volumen / tiempo / carga, total y por bloque) sin abrir cada evento.
- Quedar **API-ready**: todo el render rico se alimenta de tres contratos Zod, de modo que el paso a backend real es solo cambiar el flag `NEXT_PUBLIC_MOCK_API`.

## Comportamiento esperado

- Al montar, el container carga la lista de calendarios (`useCalendarsQuery`) y **autoselecciona el calendario por defecto** (`isDefault`) o el primero disponible.
- El rango de la vista es un rango UTC fijo: **semana actual − 7 días … + 28 días** (multi-semana). El backend real filtrará por rango; el mock devuelve el fixture completo (no filtra por rango).
- Con un calendario seleccionado, dispara en paralelo `useCalendarViewQuery` (eventos) y `useCalendarSummaryQuery` (resumen) para ese `calendarId` + rango.
- El container deriva los view-models: agrupa eventos por bloque (`toBlockGroups`), ordena dentro de cada bloque por día → `position` → hora, y formatea día/hora en `es-ES`. El view es puro (no toca store ni `api/`, guard B8).
- `apiSync` se calcula así: `loading` si calendars o view están pendientes; `error` si cualquiera de los dos falla; `ready` en otro caso.
- Crear un calendario refresca la lista y selecciona el recién creado. El mock genera ids deterministas (`c0000000-…-0000000000NN`), `isDefault:false`, `description:null`, `eventCount:0`.
- Deep-link desde el catálogo (`?newSession=…&prefill=…`): el container limpia esos query params (el modal de alta rico se gestiona fuera de este render enriquecido).

## Conexiones

- **`GET /calendars`** — lista de calendarios del usuario (selector). MOCK (frontend-first): el backend aún no lo expone; el mock/fixture es la spec ejecutable. Invariante: exactamente uno `isDefault:true`.
- **`POST /calendars`** — alta de calendario (CRUD multi-calendario, TV-708). MOCK. Body editable `{ name, color? }`; el resto lo gobierna el servidor.
- **`PATCH /calendars/{id}`** / **`DELETE /calendars/{id}`** — edición parcial (`{ name?, color? }`) y borrado (`{ ok: true }`). Contratos + handlers MOCK listos; **el view aún no expone UI de renombrar/borrar** (solo crear y seleccionar).
- **`GET /activities/calendar?calendarId&fromUtc&toUtc`** — eventos enriquecidos (`CalendarEventHeader[]`). PARCIALMENTE real: el backend expone hoy una versión **lean** (`ActivityEndpoints.cs` → 8 campos sin `calendarId`/`block`/`load`/`durationMin`/`position`). Los campos enriquecidos son frontend-first; hasta que el backend amplíe el DTO, lo resuelve MSW.
- **`GET /calendars/{id}/summary?fromUtc&toUtc`** — resumen agregado (volumen/tiempo/carga + `byBlock`). MOCK (frontend-first). Invariante de cuadre: los totales = suma de `byBlock`.
- Hooks: `useCalendarsQuery`, `useCalendarViewQuery`, `useCalendarSummaryQuery`, `useCreateCalendarMutation` (también existen `useUpdateCalendarMutation` / `useDeleteCalendarMutation`, aún sin cablear en el view).
- Eventos de analítica declarados: `planning.calendar.select`, `planning.calendar.create`, `planning.calendar.create-calendar`.

## Estado actual

- **Migrado a contrato (sin store local)**: selector multi-calendario, agrupación por los 3 bloques, listado de eventos enriquecidos y panel de resumen. Todo se alimenta de los 3 endpoints, así que el swap a backend real es solo `NEXT_PUBLIC_MOCK_API=false`.
- **MetricsPanel retirado** por decisión de la Necesidad (TV-707).
- **CRUD de calendario parcial en UI**: solo crear + seleccionar. Renombrar/borrar tienen contrato + mock + hook, pero no UI todavía.
- **No migrado** (vivía en `components/planning/calendar/` legacy, fuera del alcance del slice): drag & drop de sesiones (`MultiWeekView`, requiere `PUT /events/{id}/move` aún sin contrato), vistas day/month/year/list y atajos de teclado, drawer de detalle de sesión y modal de alta rico. Documentado como pendiente de iteración siguiente.
- **Backend**: `GET /calendars`, `POST/PATCH/DELETE /calendars`, summary y los campos enriquecidos de `activities/calendar` son **frontend-first** (mock); el backend debe implementarlos 1:1 contra estos contratos.
