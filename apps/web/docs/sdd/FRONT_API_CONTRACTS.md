# TrainingView Frontend — API Contracts

> ⚠️ **Antes de endurecer contratos o conectar el backend real**, lee
> [`audits/CONTRACT_AUDIT_2026-06-03.md`](./audits/CONTRACT_AUDIT_2026-06-03.md):
> los contratos Zod actuales son **laxos** (todo `.optional()` + `.passthrough()`),
> documenta la **verdad del backend** (`AuthSessionResponse` = 5 campos requeridos),
> y el plan de endurecimiento *strict-by-default*. El reto 2FA del login ya tiene
> shape backend-compatible; la distinción real/mock depende del módulo activo.

**Status:** living document. Actualizado cuando cambia o se añade endpoint.
**Versión:** 0.3.0 (Fase 1 Auth + `/logout` server route) · 2026-04-24

## Doctrina

Citado textualmente del Audio 1 (ingenieros, 2026-04-22):

> El objetivo es: que el desarrollo de la aplicación tiene que dejar preparadas ya las solicitudes a API con los datos que necesita desde cada módulo. Así la API cuando quien tenga que implementarse podrá ver qué necesita a partir de las solicitudes implementadas, moqueadas, pero ya implementadas como solicitud. Que no haya un mock dentro de un componente, sino que al cargar esta página necesito toda esta información. Hago 1 a 20 llamadas. Esas llamadas, definidas con qué modelo de envío y qué modelo de respuesta, para poder saber cómo tiene que montarse el contrato de API.

**Reglas operativas:**

1. **Ningún mock vive dentro de un componente.** El componente llama a una función del contrato.
2. **Cada función declara su modelo** de envío (Zod request) y **modelo de respuesta** (Zod response).
3. **MSW intercepta** las llamadas; resuelve contra JSON fixtures tipados.
4. **Cambio front ↔ back:** apagar MSW (`NEXT_PUBLIC_MOCK_API=false`) y apuntar `NEXT_PUBLIC_API_BASE_URL` al backend real. Nada más cambia.

---

## Auth surface (Fase 1 · R01)

| ID | Método | Path | DTO req | DTO res | Frames |
|---|---|---|---|---|---|
| `API-POST-auth-login` | POST | `/auth/login` | `AuthLoginRequest` | `AuthLoginResponse` | R01.C01 |
| `API-POST-auth-logout` | POST | `/auth/logout` | — | — | R06, R07 |
| `API-GET-auth-current-user` | GET | `/auth/me` | — | `AuthCurrentUser` | R07, rutas protegidas |
| `API-POST-auth-magic-link` | POST | `/auth/magic-link` | `AuthMagicLinkRequest` | `AuthMagicLinkResponse` | R01.C03 |
| `API-POST-auth-sso-start` | POST | `/auth/sso/start` | `AuthSsoStartRequest` | `AuthSsoStartResponse` | R01.C01, R01.C07 |
| `API-POST-auth-register` | POST | `/auth/register` | `AuthRegisterRequest` | `AuthRegisterResponse` | R01.C07 |
| `API-POST-auth-verify-email` | POST | `/auth/verify-email` | `AuthVerifyEmailRequest` | `AuthVerifyEmailResponse` | R01.C08 |
| `API-POST-auth-resend-verification` | POST | `/auth/resend-verification` | `{ email }` | `{ sent, cooldown_seconds }` | R01.C08 |
| `API-POST-auth-recovery-request` | POST | `/auth/forgot-password` | `AuthRecoveryRequest` | `AuthRecoveryRequestResponse` | R01.C16 |
| `API-POST-auth-recovery-confirm` | POST | `/auth/reset-password` | `AuthRecoveryConfirmRequest` | `AuthRecoveryConfirmResponse` | R01.C17 |
| `API-POST-auth-2fa-verify` | POST | `/auth/2fa/verify` | `Auth2faVerifyRequest` | `Auth2faVerifyResponse` | R01.C04 |
| `API-POST-auth-2fa-recovery` | POST | `/auth/2fa/recovery` | `Auth2faRecoveryRequest` | `Auth2faVerifyResponse` | R01.C04 |

Archivo único: [`lib/api/contracts/auth.contract.ts`](../lib/api/contracts/auth.contract.ts).

### Server-only route: `/logout`

Next.js App Router route (`app/logout/route.ts`) que **NO es un contrato API del backend** — es un handler Next.js para cerrar sesión server-side:

- **Input:** GET o POST a `/logout` (sin body).
- **Output:** `307 Temporary Redirect` + `Set-Cookie: tv_session=false` + `Location: /?logout=1`.
- **Por qué server-side:** las cookies `tv_session` viven en `localhost:3100` (Next.js); un cliente externo (ej. bundle antiguo en `localhost:3000`) no puede borrarlas cross-origin vía `document.cookie`. La ruta server-side las limpia con `Set-Cookie` del mismo origen.
- **Usado por:** `AvatarMenu` (Next.js) · bundle antiguo `overlays.jsx` patchado (Cerrar sesión + Cambiar cuenta).
- **Middleware coordina:** detecta `?logout=1` y **NO reseedeal** cookie aunque `NEXT_PUBLIC_MOCK_AUTH_DEFAULT=true`. Fuerza Landing.

Cuando haya backend real, `/logout` hará además `fetch('POST /api/auth/logout')` para invalidar refresh token server-side.

---

## Requerimientos críticos al backend (extracto)

### Anti-enumeración

Los endpoints `magic-link`, `forgot-password` y `register` **deben devolver la misma respuesta** independientemente de si el email existe o no en base de datos. El `AuthErrorSchema` centraliza los códigos de error permitidos.

### Rate limiting

- **Login** bloquea cuenta tras 5 intentos en 15 minutos.
- **Magic-link / forgot-password** cooldown 60s entre envíos por email.
- **Resend verification** cooldown 60s.
- **2FA** máximo 5 intentos antes de invalidar el challenge. El login puede
  devolver `requires_2fa`/`challengeToken` cuando `auth` está activo; el mismo
  envelope se usa en MSW para dev offline.

### Tokens y sesión

- `AuthToken.access`: JWT corto (15 min sugerido).
- `AuthToken.refresh`: rotating refresh token (30 días).
- `AuthToken.expires_at`: ISO 8601.
- Cookies httpOnly + SameSite=Lax en producción. El gate de routing usa la cookie-marca `tv_session` (la autorización real va en el Bearer token de cada llamada).

### Códigos de error estandarizados

Ver `AuthError` en el contract. Valores: `invalid_credentials` · `account_blocked` · `account_suspended` · `too_many_attempts` · `captcha_required` · `invalid_token` · `token_expired` · `invalid_recovery_secret` · `email_already_registered` · `invalid_code` · `code_expired` · `cooldown_active` · `oauth_failed`.

### Compliance

- Checkboxes separados para **Términos** y **Privacidad** en registro (GDPR). No se permite checkbox único.
- El campo `marketing_opt_in` es **opt-in explícito**, nunca pre-marcado.
- Campos `coupon_code` y `license_code` opcionales, 40 chars máx.

---

## Convenciones de mock (para probar flows sin backend)

| Convención | Efecto |
|---|---|
| email empieza por `wrong@` | login → `invalid_credentials` (401) |
| email empieza por `blocked@` | login → `account_blocked` (429, retry_after 900s) |
| email empieza por `2fa@` | login → `requires_2fa: true` |
| email empieza por `exists@` | register → `email_already_registered` (409) |
| code `000000` | verify-email / 2fa → `invalid_code` (400) |
| token empieza por `expired` | recovery/confirm → `token_expired` (410) |
| token < 10 chars | recovery/confirm → `invalid_token` (400) |
| resto | happy path |

Estas convenciones están implementadas en `lib/api/mocks/handlers.ts` y documentadas en el footer de cada página de auth.

---

## Pendiente para fases siguientes

- `API-POST-auth-2fa-setup` — QR + secret para activar 2FA (Fase 2, R24 Settings).
- `API-DELETE-auth-sessions` — revocar sesiones activas (Fase 2, R24 Settings).
- Admin portal — login separado, endpoints protegidos por rol `platform_admin` (Fase posterior, audios 3-4).

---

## Naming quick reference

```
API-<VERB>-<resource>-<action>    → ID del endpoint
DTO-<Resource><Action>Request     → schema Zod request
DTO-<Resource><Action>Response    → schema Zod response
MOCK-<resource>-<scenario>        → JSON fixture
```

Detalle completo: [`FRONTEND_ID_SCHEMA.md`](./FRONTEND_ID_SCHEMA.md).
