# Documentación funcional — Onboarding (app/(onboarding)/onboarding/*)

> Ticket: TV-638 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - Rutas: `app/(onboarding)/layout.tsx`, `app/(onboarding)/onboarding/page.tsx`, `app/(onboarding)/onboarding/{welcome,profile,sports,level,goals,preferences}/page.tsx`
> - Feature: `features/onboarding/components/*` (wizard-shell + steps view/container), `features/onboarding/api/contracts/*`, `features/onboarding/api/queries/use-onboarding.ts`, `features/onboarding/api/mocks/handlers.ts`
> - Estado cliente: `lib/onboarding/onboarding-store.ts` (Zustand persistido en localStorage `tv_onboarding_v1`)

## Funciones

- **Wizard de 6 pasos** (identificadores internos en español; slugs de URL en inglés):
  1. `bienvenida` → `/onboarding/welcome` — pantalla de bienvenida con value props y CTA propio (sin footer estándar).
  2. `perfil` → `/onboarding/profile` — **paso OBLIGATORIO** (mandatory). Nombre, apellido, fecha de nacimiento, género, país (ISO-2), bio/teléfono/avatar opcionales.
  3. `deportes` → `/onboarding/sports` — selección de hasta 8 deportes + deporte primario (auto al primero).
  4. `nivel` → `/onboarding/level` — nivel por deporte (beginner/intermediate/advanced/elite), años de experiencia, flag de auto-calibración IA.
  5. `objetivos` → `/onboarding/goals` — multi-objetivo (hasta 7) + evento objetivo opcional (nombre, fecha, deporte, distancia).
  6. `preferencias` → `/onboarding/preferences` — **paso FINAL**: frecuencia semanal, duración de sesión, matriz de disponibilidad, intención de integraciones (Garmin/Strava/Apple Health), salud opcional, tono SIKU.
- **Shell común `WizardShell`** (`components/wizard-shell.tsx`): header 72px con logo, stepper centrado (desktop) + stepper compacto (mobile), `LocaleSwitcher`, link "Saltar por ahora"; card central; footer fijo con botones Anterior / Saltar paso / Siguiente.
- **Validación inline** por paso (errores derivados con Zod `.safeParse`); el botón Siguiente se bloquea (`canProceed=false`) hasta que el paso es válido.
- **Skip total del wizard** (`SkipModal`) vía link "Saltar por ahora" → `POST /onboarding/skip`.
- **Skip de paso individual** (`SkipStepWarningModal`) solo en pasos opcionales (perfil nunca es skippable) → hoy se resuelve client-side en el store; el endpoint `POST /onboarding/skip-step` es FE-first/mock-only.
- **Avatar upload** (`avatar-upload.tsx`) en el paso perfil.
- **Persistencia de borrador** cross-tab/refresh en `localStorage` (`tv_onboarding_v1`, version 2), con `current_step`, `highest_visited`, `responses`, `skipped_steps`, `skipped_wizard`.

## Propósito

- Capturar el perfil deportivo del atleta tras el alta para que la app pueda personalizar planificación, recomendaciones y SIKU.
- Sólo `perfil` es obligatorio; el resto se puede saltar para no fricción el alta (RN-01-042/043: skip total deja reminder card; el wizard es retomable desde Configuración).
- Cada paso guarda su payload como `responses` (JSONB libre) en `user_onboarding_progress` del backend.

## Comportamiento esperado

- **Entrada**: `/onboarding` (server) hace `redirect` a `/onboarding/welcome`. Tras hidratar, el router cliente puede ajustar al `current_step` persistido.
- **Navegación**: el footer del shell deriva paso anterior/siguiente del store (`prevStepOf` / `nextStepOf`); no del response del backend (Finding F1). "Siguiente" llama al `onNext()` del container (persiste el paso) y, si devuelve `true`, navega al siguiente slug vía `STEP_ROUTE`.
- **Paso perfil**: al guardar hace dos llamadas — `PUT /onboarding/step/perfil` (persistir paso) **y** `PUT /users/me/profile` (sincronizar el perfil real, `time_zone` resuelta del navegador). Si cualquiera falla, muestra `errorMessage` y no avanza. Validación de edad mínima (14 años).
- **Paso final (preferencias)**: persiste el paso, opcionalmente dispara OAuth de integraciones, luego `POST /onboarding/complete`, resetea el store y redirige a `/home`.
- **Skip total**: marca `isSkipped` en backend + `skipped_wizard` en store; el modal solo dispara y navega (no lee campos del response).
- **Stepper**: marca pasos completados (anteriores al actual), activo y saltados. Pill "Obligatorio/Opcional" salvo en bienvenida.

## Conexiones

Contratos en `features/onboarding/api/contracts/` (todos los responses de progreso devuelven el mismo `OnboardingProgressView` del backend: `onboardingType, currentStep, totalSteps, isCompleted, isSkipped, responses`):

| Endpoint | Estado backend | Contrato |
|---|---|---|
| `GET /onboarding/progress` | REAL-BE | `get-progress.contract.ts` |
| `PUT /onboarding/step/{step}` | REAL-BE (step 1..6) | `save-step.contract.ts` (+ payloads `.strict()` en `_shared.ts`) |
| `POST /onboarding/skip` | REAL-BE | `skip-all.contract.ts` |
| `POST /onboarding/complete` | REAL-BE (+ extras FE-first: `redirect_to`, `awarded_badges`) | `complete.contract.ts`, `complete-extras.contract.ts` |
| `PUT /users/me/profile` | REAL-BE (sync del paso perfil) | `sync-profile.contract.ts` |
| `POST /onboarding/skip-step` | **FE-first / mock-only** (no existe en backend, Finding F2 · TV-705) | `skip-step.contract.ts` |
| `POST /onboarding/integrations/oauth-start` | **FE-first / mock-only** (no existe en backend, Finding F3 · TV-705) | `integration-oauth-start.contract.ts` |

- Query/mutations: `api/queries/use-onboarding.ts` (`useOnboardingProgressQuery` staleTime 30s; mutations save-step, skip, skip-step, complete, oauth-start).
- Mocks MSW: `api/mocks/handlers.ts` (activos con `NEXT_PUBLIC_MOCK_API=true`).
- Store cliente: `lib/onboarding/onboarding-store.ts`.
- i18n: `lib/i18n/dictionaries/onboarding`.
- Layout Focus Page sin sidebar/topbar (`(onboarding)/layout.tsx`).

## Estado actual

- Flujo completo de 6 pasos funcional contra MSW; pasos de datos + skip total + complete + sync de perfil apuntan a endpoints **reales** del backend (módulo `UserProfile/Onboarding`).
- `skip-step` individual y `integrations/oauth-start` son **FE-first / mock-only**: el skip individual se resuelve hoy en el store; el OAuth real de integraciones se cableará después (TV-705).
- Contratos endurecidos `.strict()` (CONTRACT_AUDIT_2026-06-03 §5/§7.2): se eliminaron shapes legacy (badges, `next_step`, `reminder_card_expires_at`) que no existen en el backend real.
- Patrón canónico view/container aplicado (cada step con `*-view.tsx` + `*-view-props.ts` + `*-container.tsx`).
