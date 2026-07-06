# Auditoría de contratos y arquitectura frontend — 2026-06-03

> Snapshot de hallazgos y plan de endurecimiento de contratos. Capturado para no
> perder el contexto de la revisión. Iniciado por Carles (CTO).
>
> **Estado (2026-06-05):** strict-by-default aplicado a **TODOS** los contratos del
> workspace salvo la base de sesión de auth. Hecho: profile (referencia), account,
> onboarding, planning, performance, siku, user-profile, back-office admin. **Cero
> `.passthrough()`** en el workspace. ⏳ Pendiente solo **Fase 3: auth**
> (`_shared`/sso/register/2FA) — toca login en producción + divergencia 2FA (D2),
> requiere Pedro. Findings FE↔BE consolidados en **TV-705**.

## 0. Alcance

Auditoría de tres dimensiones del frontend (`c:/repos/TRAININGVIEW/frontend`):

1. Separación **view / container / lógica** (¿se puede editar el diseño sin romper la lógica?).
2. **Contratos Zod** (`features/*/api/contracts/`) y si exigen los campos al backend.
3. Estado de **migración** feature-first y deuda.

---

## 1. Separación view / container → **SANA** ✅

- Los `*-view.tsx` que aparentan importar de `api/` lo hacen **solo con `import type`** (tipos, no runtime). Es correcto y permitido por la regla B8.
- `npm run boundaries:audit` pasa **limpio**.
- El split view/container está bien aplicado en las features migradas: **se puede editar el diseño (view) sin tocar la lógica (container)**.

**Veredicto:** sin deuda aquí. No tocar.

Ejemplos verificados (solo type-imports, no violación):
- `features/auth/components/register-view.tsx:39` → `import type { AuthInitialIntent, AuthSsoProvider }`
- `features/auth/components/register-sso-view.tsx:19`
- `features/auth/components/register-welcome-view.tsx:18`

---

## 2. Contratos Zod → **LAXOS** ⚠️ (problema real)

### Síntoma

Recuento de campos laxos (`.optional()` / `.nullable()` / `.passthrough()` / `.partial()` / `z.any()`) por contrato (top):

| Contrato | nº laxos |
|---|---:|
| `features/account/api/contracts/profile.contract.ts` | 44 |
| `features/auth/api/contracts/sso.contract.ts` | 25 |
| `features/auth/api/contracts/_shared.ts` | 20 |
| `features/auth/api/contracts/register.contract.ts` | 16 |

### Caso `profile.contract.ts`

```ts
id: z.string().uuid().optional(),          // TODO opcional
email: z.string().email().optional(),
emailVerified: z.boolean().optional(),
email_verified: z.boolean().optional(),    // DUPLICADO camelCase + snake_case
firstName: z.string()...optional(),
first_name: z.string()...optional(),       // otra vez
```

Dos problemas:
1. **Todo `.optional()`** → al conectar el backend real, si omite un campo el frontend no se entera (falla silenciosa).
2. **Duplicación camelCase + snake_case** → el contrato tolera dos formatos = laxo y frágil.

---

## 3. La base de auth: `_shared.ts` (login + sso + verify-email + 2fa)

`AuthSessionEnvelopeSchema` es la **base compartida** del flujo de sesión. Estado actual:

```ts
z.object({
  userId: ...optional(), accessToken: ...optional(),  // TODO opcional
  user: ...optional(), token: ...optional(),           // legacy mock anidado
  requires_2fa: ...optional(),                          // NO existe en el backend
}).passthrough()                                        // acepta cualquier campo
// + normalizeSessionEnvelope: ~60 líneas parcheando 3 formatos (camelCase,
//   legacy user/token, snake_case por casts).
```

### 🔴 La verdad del backend (`backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs`)

El login/register/refresh devuelven **`AuthSessionResponse`** (200 OK), serializado camelCase:

```csharp
record AuthSessionResponse(
    Guid UserId,                          // requerido
    Guid SessionId,                       // requerido
    string AccessToken,                   // requerido
    DateTimeOffset AccessTokenExpiresAt,  // requerido
    DateTimeOffset RefreshTokenExpiresAt) // requerido
```

→ **5 campos, todos obligatorios.** El `refreshToken` va en **cookie httpOnly** (no en el body). Fuente: `TokenEnvelope.cs` + `ToSessionResult()` en `AuthEndpoints.cs`.

### Divergencia FE ↔ BE detectada

| Campo | Backend real | Frontend |
|---|---|---|
| `userId`, `accessToken`, `accessTokenExpiresAt`, `refreshTokenExpiresAt` | requeridos | optional |
| `sessionId` | requerido (body + cookie) | optional |
| `refreshToken` | **cookie httpOnly** | (esperado en envelope) |
| `requires_2fa`, `challenge_token` | **NO existen** | usados por el flujo 2FA del frontend |
| `user` / `token` (anidados) | **NO existen** | legacy del mock |

**Conclusión clave (historical audit, 2026-06-03):** el flujo 2FA del frontend estaba basado en mock y el backend no señalaba `requires_2fa`. **Estado actual (2026-07-06):** el login de `auth` ya puede devolver `requires_2fa`/`challengeToken` cuando el módulo está real, y el frontend acepta ese envelope; lo que sigue siendo mock-only son los flujos de auth que la tabla marca como transport-mock.

---

## 4. StubPages → 38 placeholders

38 rutas en `app/` son `<StubPage>` sin implementar (feed, marketplace, mensajes, monitoring/*, negocio/*, planning sub-rutas, social-training/*, train-link/*…). Backlog de producto, no deuda arquitectónica.

---

## 5. Plan de endurecimiento (strict-by-default)

Objetivo: que el contrato Zod **exija** los campos, de modo que al conectar el backend real (`NEXT_PUBLIC_MOCK_API=false`) falle **ruidoso** si falta un campo esperado. El contrato Zod strict **es la spec ejecutable** que el backend debe cumplir.

Patrón a aplicar por contrato:

1. **Response schema = la verdad del backend.** Campos `required` (sin `.optional()`) para lo que el backend garantiza. Ej. session:
   ```ts
   export const AuthSessionResponseSchema = z.object({
     userId: z.string().uuid(),
     sessionId: z.string().uuid(),
     accessToken: z.string().min(1),
     accessTokenExpiresAt: z.string().datetime(),
     refreshTokenExpiresAt: z.string().datetime(),
   }).strict();
   ```
2. **Un solo casing** (camelCase, el del backend). Eliminar la duplicación snake_case y los casts.
3. **Sin `.passthrough()`** → `.strict()` para que campos inesperados también fallen.
4. **Actualizar los mocks MSW** para devolver el formato canónico (si no, rompen en dev).
5. **Mantener el tipo de salida** que consumen containers/queries, o migrarlos en el mismo paso.

### Riesgos
- Endurecer **auth/login** sigue requiriendo coordinación con backend para no romper compatibilidad, pero la pieza 2FA ya no es una divergencia abierta: el envelope `requires_2fa`/`challengeToken` está alineado y el mock solo cubre el offline dev.
- Cada contrato endurecido obliga a alinear su mock.

---

## 6. Decisiones pendientes

| # | Decisión | Estado |
|---|---|---|
| D1 | ¿Empezar el patrón por `profile` (sin riesgo prod) o por `auth/login` (toca prod + 2FA)? | **RESUELTA**: por `profile` (hecho, fase 1). Decisión "honesto + merge" (CS). |
| D2 | Flujo 2FA: cómo señala el backend el reto (status / endpoint) — alinear FE | requiere Pedro (TV-705) |
| D3 | Casing canónico confirmado camelCase (backend serializa camelCase por defecto, `Program.cs`) | confirmado |

---

## 7. Acciones recomendadas (orden por riesgo)

1. ✅ Endurecer `profile.contract.ts` como **patrón de referencia** (response strict, casing único, mock alineado). Sin riesgo de prod. — hecho (fase 1, commit `bf31ee9`).
2. ✅ Replicar el patrón a los contratos de `account` y `onboarding`. — hecho (fase 2, commit `18dc893`).
3. ⏳ **Con Pedro:** endurecer la base de auth (`_shared.ts`) alineada a `AuthSessionResponse` + resolver la señalización 2FA. — pendiente (toca login en prod; ver TV-705).
4. ✅ Documentar cada contrato endurecido como spec FE↔BE. — cada contrato lleva sus findings en cabecera; consolidado en TV-705.
