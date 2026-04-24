# TrainingView Frontend — API Contracts

**Status:** living document. Updated on every new endpoint.

## Doctrina

Citado textualmente del Audio 1 (reunión ingenieros 2026-04-22):

> El objetivo es: que el desarrollo de la aplicación tiene que dejar preparadas ya las solicitudes a API con los datos que necesita desde cada módulo. Así la API cuando quien tenga que implementarse podrá ver qué necesita a partir de las solicitudes implementadas, moqueadas, pero ya implementadas como solicitud. Que no haya un mock dentro de un componente, sino que al cargar esta página necesita toda esta información. Hago 1 a 20 llamadas. Esas llamadas, definidas con qué modelo de envío y qué modelo de respuesta, para poder saber cómo tiene que montarse el contrato de API.

**Regla operativa:**
1. **Ningún mock dentro de un componente.** El componente llama a una función del contrato.
2. **Cada función declara su modelo** de envío (Zod request schema) y **modelo de respuesta** (Zod response schema).
3. **MSW intercepta** las llamadas y resuelve contra un JSON fixture tipado.
4. **Cambio front↔back** = apagar MSW (`NEXT_PUBLIC_MOCK_API=false`) y apuntar `NEXT_PUBLIC_API_BASE_URL` al backend real. Nada más cambia.

---

## Contratos activos (Fase 0)

### `API-POST-auth-login`

- **Método:** POST
- **Path:** `/auth/login`
- **Archivo:** [`lib/api/contracts/auth.contract.ts`](../lib/api/contracts/auth.contract.ts)
- **Usado por:** frames `R01.C01` (Login Default)
- **Mock:** `MOCK-auth-login-success` → [`lib/api/mocks/fixtures/auth/login-success.json`](../lib/api/mocks/fixtures/auth/login-success.json)

**Request — `DTO-AuthLoginRequest`:**
```ts
{
  email: string (email format),
  password: string (min 1),
  remember: boolean (default false)
}
```

**Response — `DTO-AuthLoginResponse`:**
```ts
{
  user: {
    id: uuid,
    email: string,
    display_name: string,
    role: 'atleta' | 'coach' | 'health_professional' | 'org_admin' |
          'business_owner' | 'event_manager' | 'marketing_manager' |
          'hr_recruiter' | 'distributor' | 'advertiser' | 'platform_admin',
    avatar_url: string (url) | null
  },
  token: {
    access: string,
    refresh: string,
    expires_at: string (ISO datetime)
  },
  requires_2fa: boolean
}
```

**Error responses (pendientes, Fase 1):**
- 400 `invalid_credentials` — credenciales inválidas.
- 401 `account_blocked` — bloqueo progresivo tras 5 intentos.
- 403 `account_suspended` — cuenta suspendida.

---

### `API-POST-auth-logout`

- **Método:** POST
- **Path:** `/auth/logout`
- **Archivo:** `lib/api/contracts/auth.contract.ts`
- **Usado por:** frames `R06` (Shell), `R07` (Home)
- **Mock:** `MOCK-auth-logout-success`

**Request:** `null` (token en cookie/header).
**Response:** `{ ok: boolean }` → `204 No Content` en prod.

---

### `API-GET-auth-current-user`

- **Método:** GET
- **Path:** `/auth/me`
- **Archivo:** `lib/api/contracts/auth.contract.ts`
- **Usado por:** frames `R07` (Home, para hidratar usuario), cualquier pantalla protegida.
- **Mock:** `MOCK-auth-current-user`

**Request:** `null`.
**Response — `DTO-AuthCurrentUser`:** mismo shape que `DTO-AuthLoginResponse.user`.

---

## Pendientes (Fase 1 — R01 Auth)

| API | Frame | Estado |
|---|---|---|
| `API-POST-auth-magic-link` | R01.C03 | pendiente |
| `API-POST-auth-sso-google` | R01.C04 | pendiente |
| `API-POST-auth-sso-apple` | R01.C04 | pendiente |
| `API-POST-auth-register` | R01.C06 | pendiente |
| `API-POST-auth-verify-email` | R01.C15 | pendiente |
| `API-POST-auth-recovery-request` | R01.C16 | pendiente |
| `API-POST-auth-recovery-confirm` | R01.C17 | pendiente |
| `API-POST-auth-2fa-verify` | R01.C18 | pendiente |

Cada uno se define en `auth.contract.ts` con su Zod schema, su mock y su fixture antes de tocar el componente que lo consume.

---

## Naming quick reference

| Artefacto | Pattern | Ejemplo |
|---|---|---|
| Endpoint ID | `API-<VERB>-<resource>-<action>` | `API-POST-auth-login` |
| DTO Request | `DTO-<Resource><Action>Request` | `DTO-AuthLoginRequest` |
| DTO Response | `DTO-<Resource><Action>Response` | `DTO-AuthLoginResponse` |
| Mock ID | `MOCK-<resource>-<scenario>` | `MOCK-auth-login-success` |
| Fixture file | `lib/api/mocks/fixtures/<resource>/<scenario>.json` | `fixtures/auth/login-success.json` |

Detalle completo: [`FRONTEND_ID_SCHEMA.md`](./FRONTEND_ID_SCHEMA.md).
