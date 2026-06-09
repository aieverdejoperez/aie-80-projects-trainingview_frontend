# Backoffice API — Handoff backend (para Pedro)

> **Objetivo:** dejar el FE del back-office "todo listo" (contratos Zod + mocks MSW + UI) para que el backend implemente cada módulo bajo `/api/v1/backoffice/*` y, al poner `NEXT_PUBLIC_MOCK_API=false` en el servicio `beta-backoffice`, **conecte directo** sin tocar el FE.
>
> **La fuente de verdad de cada shape es el contrato Zod del FE** (`frontend/apps/back-office/features/admin/api/contracts/<x>.contract.ts`). El backend debe devolver exactamente esos campos en **camelCase** (el host ya serializa camelCase). Datos de ejemplo realistas en `features/admin/api/mocks/*`.

## Convenciones
- Prefijo global: **`/api/v1/backoffice/`**. El FE llama paths SIN `/api/v1` (los añade el `apiClient` vía `NEXT_PUBLIC_API_BASE_URL`).
- Serialización **camelCase** (igual que `AppApi`/`BackofficeApi` actuales).
- Auth: **Bearer** (sesión admin); permisos por `BackofficePermissionCatalog`.
- Fechas: `DateOnly` → `"YYYY-MM-DD"`; timestamps → ISO 8601.
- Listas: hoy el FE espera el array directo (o `{items:[...]}` donde el contrato lo indique). Si se añade paginación, coordinar el shape con el contrato antes.

---

## Estado por módulo

Leyenda: ✅ REAL (ya implementado) · ⛔ PENDIENTE (solo mock FE, a implementar).

### ✅ REAL (ya conectable)
| Módulo | Endpoints | Grupo backend |
|---|---|---|
| **auth** | `POST /auth/login` · `/auth/logout` · `/auth/refresh` · `GET /auth/me` (FE: `GET backoffice/me`) · `/auth/permissions` · `/auth/roles` · `POST/PUT /auth/administrators` | `/api/v1/backoffice/auth` |
| **coupons** | `GET/POST /billing-sales/coupons` · `GET/PUT /billing-sales/coupons/{id}` | `/api/v1/backoffice/billing-sales` |
| **sports-catalog** | `sports` · `disciplines` · `exercises` · `factors` · `locales` · `training-factor-categories` (GET list/{id}, POST, PUT, translations) | `/api/v1/backoffice/sports-catalog` |
| **users (parcial)** | `GET /users` (lista) ✅ · `GET /audits` (audit log) ✅ | base `/api/v1/backoffice` |

### ⛔ PENDIENTE (FE listo, backend a implementar)
Path = `/api/v1/backoffice/...`. Shape exacto en el contrato FE indicado.

| Módulo | Endpoints (método · path) | Contrato FE (shape) | Mock fixture |
|---|---|---|---|
| **dashboard / metrics** | `GET /metrics/dashboard?range=` | `dashboard.contract.ts` | `product-config`/`dashboard` |
| **users (acciones)** | `GET /users/{id}` · `POST /users/{id}/suspend` · `/reactivate` · `/anonymize` · `/force-2fa-reset` · `/force-logout` · `POST /users/bulk` | `users.contract.ts` | `users-fixtures` |
| **moderation** | `POST /moderation/{itemId}/decide` (+ `GET` cola, ver contrato) | `moderation.contract.ts` | `moderation-fixtures` |
| **disputes** | `POST /disputes/{id}/approve` · `/escalate` (+ `GET` lista/detalle) | `disputes.contract.ts` | `disputes-fixtures` |
| **billing** | `GET /billing` · `POST /billing/refunds/{id}/decide` · `POST /billing/subscriptions/{id}/override` | `comm-billing.contract.ts` | `comm-billing-fixtures` |
| **notifications** | `PATCH /notifications/{eventCode}/template` · `POST /notifications/broadcast/{id}/send` | `comm-billing.contract.ts` | `comm-billing-fixtures` |
| **dictionaries** | `GET /dictionaries/{type}` · `PATCH /dictionaries/{type}/{id}` | `dictionaries.contract.ts` | `dictionaries-fixtures` |
| **feature-flags** | `GET /feature-flags` · `PATCH /feature-flags/{id}` | `feature-flags.contract.ts` | `feature-flags-fixtures` |
| **siku (AI config)** | `GET/PATCH /siku/config` | `product-config.contract.ts` | `product-config-fixtures` |
| **themes** | `GET /themes` · `PATCH /themes/{id}` | `product-config.contract.ts` | `product-config-fixtures` |
| **i18n** | `GET /i18n[/{locale}]` · `PATCH /i18n/{key}` | `product-config.contract.ts` | `i18n-from-dictionaries` |
| **kyc** | `GET /kyc` · `POST /kyc/{id}/decide` | `promo-kyc.contract.ts` | `promo-kyc-fixtures` |
| **kb (knowledge base)** | `GET /kb` · `PATCH /kb/{id}` | `kb-tickets.contract.ts` | `kb-tickets-fixtures` |
| **tickets** | `GET /tickets` · `PATCH /tickets/{id}` · `POST /tickets/{id}/reply` | `kb-tickets.contract.ts` | `kb-tickets-fixtures` |
| **events** | `GET /events` · `POST /events/{id}/decide` | `events-tokens.contract.ts` | `events-tokens-fixtures` |
| **marketplace** | `GET /marketplace` · `POST /marketplace/products/{id}/decide` | `events-tokens.contract.ts` | `events-tokens-fixtures` |
| **tokens** | `GET /tokens` · `POST /tokens/mint/{id}/approve` | `events-tokens.contract.ts` | `events-tokens-fixtures` |

> Nota: varios módulos tienen el `GET` de lista implícito en la página (estado/fetch) además de las acciones listadas; el contrato Zod de cada `*.contract.ts` define el shape completo de request y response.

---

## Mismatches / a confirmar antes de implementar
1. **coupons** — ✅ ya corregido en FE: el contrato apunta a `billing-sales/coupons` (antes `backoffice/coupons`). Ojo asimetría de enum: `CouponView.discountType` se expone **string** (`"Percent"`/`"Amount"`) pero `Create/UpdateCouponCommand` lo reciben **int** (1/2) porque `BackofficeApi` no registra `JsonStringEnumConverter`. El FE ya contempla ambas caras. **Decidir**: ¿registrar `JsonStringEnumConverter` para simetría (string en ambas)? Si se hace, avisar para alinear el contrato FE.
2. **users** — el backend tiene `GET /users` (lista). El FE además espera `GET /users/{id}` (detalle) + acciones (`suspend`/`reactivate`/`anonymize`/`force-2fa-reset`/`force-logout`/`bulk`). Confirmar el **grupo exacto** de `/users` (hoy cuelga del base `/api/v1/backoffice`, no de un sub-grupo) y que el FE `backoffice/users/*` casa.
3. **billing** — el FE usa `backoffice/billing/*` (refunds, subscriptions). El módulo real `billing-sales` hoy solo expone `coupons`. Confirmar si refunds/subscriptions van bajo `billing-sales/` o un grupo `billing/` nuevo → si cambia el prefijo, alinear el contrato FE (como se hizo con coupons).
4. **audits** — backend tiene `GET /audits` ✅. Verificar que el contrato/visor de audit del FE (`/admin/audit`) casa con su shape.

---

## Orden sugerido de implementación (simplicidad → valor)
1. **users** (acciones) — la lista ya existe; faltan detalle + acciones. Alto valor operativo.
2. **dictionaries**, **feature-flags**, **themes**, **i18n** — CRUD/PATCH simples sobre catálogos.
3. **kyc**, **disputes**, **moderation** — colas con `decide`/`approve` (flujo de revisión).
4. **billing** (refunds/subscriptions), **notifications** — Stripe + comms (más integración).
5. **kb**, **tickets**, **events**, **marketplace**, **tokens** — backoffice de contenido/negocio.
6. **dashboard/metrics** — agregados (se puede dejar para el final; no bloquea operación).

---

## Cómo conectar (cuando un módulo esté implementado)
1. Backend implementa el endpoint bajo `/api/v1/backoffice/<modulo>/...` con el shape del contrato FE (camelCase).
2. Verificar contra el contrato Zod (el FE hace `.parse()` de la respuesta; si no casa, el FE lo detecta).
3. Cuando TODOS los endpoints que usa una pantalla estén reales, se puede poner `NEXT_PUBLIC_MOCK_API=false` en `beta-backoffice` (Railway) — pero ojo: el flag es **global**, así que conviene esperar a tener el grueso de módulos antes de flipear (si no, las pantallas de módulos aún-mock dan 404). Alternativa futura: flag por-módulo.

_Generado desde los contratos FE del back-office (SSoT de shapes). Mantener sincronizado si cambia un contrato._
