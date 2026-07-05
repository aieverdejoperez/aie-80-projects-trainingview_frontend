# Documentación funcional — Inicio / Home (app/(app)/home)

> Ticket: TV-639 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - Ruta: `app/(app)/home/page.tsx`
> - Feature: `features/home/components/{home-container.tsx,home-view.tsx,home-view-props.ts}`, `features/home/api/contracts/dashboard.contract.ts`, `features/home/api/queries/use-home-dashboard.ts`, `features/home/api/mocks/home.handlers.ts` (+ fixture `fixtures/home-dashboard.json`)
> - Widgets reutilizados: `components/dashboard/stat-card.tsx`, `components/dashboard/widget-card.tsx`

## Funciones

- **Dashboard post-login** (`/home`) — primera pantalla del área autenticada. La landing pública vive aparte en `app/(landing)/page.tsx` (`/`).
- **Saludo personalizado**: "Bienvenido de nuevo, {userName}" (nombre desde `dashboard.userName`; fallback "Usuario").
- **Fila de 4 stat cards** (`StatCard`): cada una con `label`, `value` ya formateado, `delta` opcional y `deltaTone` (up/down/neutral).
- **Widget "Próxima sesión"** (col-span-2): título, etiqueta de horario, duración/estructura, detalle, "Asignada por {coach}" y estado (pending/completed/skipped/in_progress).
- **Widget "Coach"**: avatar con iniciales, online + tiempo de respuesta, botón "Escribir mensaje".
- **Widget "Actividad reciente"** (últimos 7 días): lista de actividades con label + métrica.
- **Widget "Grupo"** (col-span-2): nombre, miembros activos, avatares apilados, resumen y botón "Abrir".
- **Widget "Retos activos"**: lista de retos con título, etiqueta de progreso y barra `progressPct` (0–100) con `role=progressbar`.
- **Skeleton de carga** (`HomeSkeleton`): 4 placeholders de stats + 5 de widgets mientras `loading`.
- Widgets condicionales: próxima sesión, coach y grupo se renderizan solo si vienen no-nulos; retos solo si el array no está vacío.

## Propósito

- Ofrecer un panel de inicio que resume el estado de entrenamiento del usuario: métricas clave, próxima sesión planificada, coach, actividad reciente, grupo destacado y retos.
- Punto de aterrizaje tras login/onboarding; concentra accesos rápidos a las áreas más activas (sesión, mensajería con coach, grupo, retos).

## Comportamiento esperado

- `home/page.tsx` renderiza `<HomeContainer/>`, que consume `useHomeDashboardQuery()` y pasa `dashboard` + `loading` a `<HomeView/>`.
- Mientras `isPending` (o sin datos), muestra el header + `HomeSkeleton`.
- Con datos, mapea las secciones desde el contrato. El **container es autocontenido**: el nombre del saludo viene del propio dashboard (`userName`), no importa el feature `account` (B1 limpio).
- `staleTime` de 60s en la query: evita refetch en montajes rápidos.
- `home-view.tsx` es **visual puro** (guard B8): no importa `api/`; recibe todo por props (`HomeViewProps`). Marcado `// figma-frame: R07`.

## Conexiones

| Endpoint | Estado backend | Contrato |
|---|---|---|
| `GET /home/dashboard` | **FE-first / mock-only** (el backend no expone esta ruta; el contrato strict + el mock son la spec ejecutable) | `features/home/api/contracts/dashboard.contract.ts` → `HomeDashboardResponseSchema` |
| `GET /api/siku/daily` (siku-service, cross-origin) | **REAL en siku-service** (S2; MSW lo mockea en dev) | `features/home/api/contracts/siku-daily.contract.ts` → `SikuDailyResponseSchema` |
| `POST /api/siku/feedback` (siku-service) | **REAL en siku-service** (F1/F5) | emisor fire-and-forget `features/home/api/siku-feedback.ts` |
| `POST /api/siku/ingest/load` (siku-service) | **REAL en siku-service** (§9 ingesta) | emisor `features/home/api/siku-load.ts` |

### Ingesta de carga a SIKU (§9, 2026-07-05)

- El dashboard ya calcula CTL/ATL/TSB (`HomeTrainingLoad`). El container lo **empuja a SIKU** una vez por dashboard resuelto (`sendSikuLoad` + `deriveAthleteLoad`, fire-and-forget, B1-compliant en `features/home/api/`), para que S2 razone con fatiga real (TSB) en vez de solo plan+demografía. `deriveAthleteLoad` mapea honesto: null lo que el dashboard no expone (ramp_rate, last_session). Cuando el backend real compute estas métricas, se empujan números reales sin tocar SIKU.

### Widget SIKU (banner de recomendación diaria — S2)

- La fuente real del banner es `GET /api/siku/daily` (`useSikuDailyQuery`); el campo `siku` del dashboard queda como fallback si el servicio no responde — cero fallo visible.
- **[F5, 2026-07-04]** El container propaga `turnId` del turno real al widget; **pulsar la CTA del banner emite feedback `accepted`** (señal orgánica del patrón comunitario del pattern cache). Con el fallback mockeado no hay `turnId` → no se emite nada. Los pulgares (rating ±1) esperan frame de Figma; el emisor ya los soporta.
- El prefijo "Basado en:" salió del hardcode a `lib/i18n/dictionaries/home.ts` (`siku_basis_prefix`, patrón fallback TV-559).

- Forma de la respuesta (`.strict()`): `userName`, `stats[]`, `nextSession | null`, `coach | null`, `recentActivity[]`, `groupHighlight | null`, `challenges[]`.
- Query hook: `use-home-dashboard.ts` (`useHomeDashboardQuery`, key `['home','dashboard']`).
- Mock MSW: `api/mocks/home.handlers.ts` sirve `fixtures/home-dashboard.json` (activo con `NEXT_PUBLIC_MOCK_API=true`).
- Primitivas de UI: `StatCard` y `WidgetCard` de `components/dashboard/` (legacy reutilizado).

## Estado actual

- Pantalla funcional contra MSW; **el endpoint `GET /home/dashboard` es frontend-first** (no hay implementación real en el backend todavía). El contrato Zod + fixture definen la forma a la que se cableará.
- Pendiente: validar el shape preliminar con el diseño de Laurent cuando exporte el frame R007 (nota en el contrato). Los botones de los widgets ("Escribir mensaje", "Abrir") son placeholders visuales sin navegación cableada.
- Patrón canónico view/container aplicado; el view no toca la red.
