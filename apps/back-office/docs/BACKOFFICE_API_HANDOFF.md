# Backoffice API — Handoff backend (para Pedro)

> **Qué es esto:** spec **FE-first** completa del back-office. El FE (contratos Zod + mocks MSW + UI) ya está terminado y consume **HOY** todos estos paths bajo `/api/v1/backoffice/*`. El backend debe implementarlos **1:1** con la misma shape para que, al activar el módulo, conecten sin tocar el FE.
>
> **La fuente de verdad de cada shape es el contrato Zod del FE** (`frontend/apps/back-office/features/admin/api/contracts/<x>.contract.ts`). El FE hace `.parse()` de cada respuesta: si el backend no devuelve exactamente esos campos, el FE lo detecta. Datos de ejemplo realistas en `features/admin/api/mocks/*`.

## Convenciones
- **Prefijo global:** `/api/v1/backoffice/`. El FE llama los paths SIN `/api/v1` (los añade el `apiClient` vía `NEXT_PUBLIC_API_BASE_URL`). En este doc los paths se escriben relativos (ej. `users/{id}/suspend` ⇒ `GET /api/v1/backoffice/users/{id}/suspend`).
- **Serialización camelCase** (igual que `AppApi`/`BackofficeApi` actuales; `Program.cs` ya usa `JsonNamingPolicy.CamelCase`).
- **Auth:** Bearer (sesión admin); permisos por `BackofficePermissionCatalog`.
- **Fechas:** `DateOnly` → `"YYYY-MM-DD"`; timestamps → ISO 8601.
- **Casing transport estable:** algunos campos de respuesta/acción van en **snake_case** a propósito (consumidos ya por la UI): `requires_2fa`, `email_canonical`, `retry_after_seconds`, `remaining_codes`, `job_id`, `estimated_minutes`, `audit_id`, `recorded_at`, `scoped_token`, `expires_at`, `target_user_id`, `user_ids`. Se marcan en cada fila; **mantenerlos**.
- **Listas:** el FE espera el **array directo** salvo donde el contrato indique wrapper (`{items, nextCursor, totalCount}` en users, `{items}` en locales, `{items, totalCount}` en moderation/disputes). No añadir paginación sin coordinar con el contrato.

## Estado REAL vs MOCK — cómo se activa cada módulo

El flip mock→real es **selectivo por módulo** vía la env `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (CSV). Vacía = todo mock (dev local intacto). El matcher `isRealApiPath(path)` (en `@shared/auth/real-backoffice-modules.ts`) empareja **por substring `backoffice/<m>`**: por cada módulo `m` del CSV, todo path que contenga `backoffice/<m>` pega al backend real; el resto lo sigue interceptando MSW.

- **Cero cambio FE para activar:** cuando el BE implemente un módulo con la misma shape, basta añadir su segmento al CSV.
- **Activos hoy en `beta` (REAL, no tocar):** `auth`, `sports-catalog`, `billing-sales`, `audits`, `identity-access` (alias funcional para `backoffice/catalog/*` + `backoffice/roles/*/permissions` + `backoffice/catalog-sync`), `users`.
- ⚠️ **Cuidado con el matcher por substring:** empareja por `path.includes("backoffice/<m>")`. El segmento de flip de un módulo = el **primer segmento de su path** (`users`, `metrics`, `moderation`, `disputes`, `billing`, `notifications`, `kyc`, `kb`, `tickets`, `events`, `tokens`, `marketplace`, `feature-flags`, `dictionaries`, `siku`, `themes`, `i18n`, `security`, `impersonate`, `audit-log`). Ojo: `billing` como segmento activaría también `billing-sales/*`; usar `billing-sales` para coupons y mantener `billing` separado para refunds/subscriptions (confirmar grupo, ver mismatch #4).

| Estado | Módulos | Segmento(s) flip |
|---|---|---|
| ✅ **REAL** (ya en BD/backend, no tocar) | auth · sports-catalog · coupons · audit viewer | `auth`, `sports-catalog`, `billing-sales`, `audits` |
| ⛔ **MOCK** (FE listo, backend pendiente) | el resto (dashboard, moderation, disputes, kyc, kb, tickets, events, tokens, marketplace, notifications, billing, dictionaries, feature-flags, siku/themes/i18n, security, impersonate, audit emitter) | su 1er segmento |

---

## Inventario completo de endpoints (84 + 1 REAL-only)

Leyenda estado: ✅ REAL · ⛔ MOCK (pendiente backend). Función = export del contrato FE que lo invoca.

### Auth / sesión admin — `auth-admin.contract.ts` (diseño 2FA, MOCK) + `backoffice-auth.contract.ts` (REAL)
> ⚠️ **GAP-SHAPE crítico (login):** existen DOS contratos para el mismo path `POST /auth/login`:
> - **REAL** (`backoffice-auth.contract.ts` · `backofficeLoginRequest`): responde `AuthSessionResponse` = `{ userId, sessionId, accessToken, accessTokenExpiresAt, refreshTokenExpiresAt }` (refreshToken en cookie httpOnly). 403 Forbid si el rol no tiene acceso backoffice. **Sin 2FA.** Este es el que el backend YA implementa (`AuthEndpoints.cs`).
> - **MOCK/diseño** (`auth-admin.contract.ts` · `adminLoginRequest`): modela el flujo 2FA del diseño (R025.C001-003): responde `{ ok, requires_2fa, challenge, email_canonical }` y encadena `/2fa/verify` + `/recovery`. **La señalización 2FA real es un acuerdo FE↔BE pendiente.**

| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 1 | POST `auth/login` | `backofficeLoginRequest` (REAL) | `{ email, password, remember }` | `{ userId, sessionId, accessToken, accessTokenExpiresAt, refreshTokenExpiresAt }` ó `{ errorCode, errorMessage }` | ✅ |
| 1b | POST `auth/login` | `adminLoginRequest` (diseño 2FA) | idem | `{ ok:true, requires_2fa, challenge, email_canonical }` ó `{ ok:false, code, message, retry_after_seconds? }` | ⛔ (acuerdo 2FA pendiente) |
| 2 | POST `auth/2fa/verify` | `admin2FAVerifyRequest` | `{ challenge, code(6 díg) }` | `{ ok:true, user{id,email,name,role} }` ó error 2FA (lockout 5→24h) | ⛔ |
| 3 | POST `auth/recovery` | `adminRecoveryRequest` | `{ challenge, code([A-Z0-9]{8}) }` | `{ ok:true, user{…}, remaining_codes }` ó error | ⛔ |
| 4 | POST `auth/logout` | `adminLogoutRequest` / `backofficeLogoutRequest` | — | `{ ok:true }` (mock) / 200 (real) | ✅ |
| 5 | GET `me` | `backofficeMeRequest` | — | `UserAccessView` = `{ userId, username, email, emailVerified, accountStatus, assignments[], permissions[] }` | ✅ **(sin mock handler — REAL-only)** |

### Audit & seguridad — `audit.contract.ts` (emitter) · `audit-log.contract.ts` (viewer) · `security.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 6 | POST `audit-log` | `adminAuditEmitRequest` | `{ action, entity{type,id}, severity, before?, after?, reason? }` | `{ ok:true, audit_id, recorded_at }` | ⛔ (emitter; el BE persiste audit server-side en cada mutation) |
| 7 | GET `audits` | `fetchAuditLog` | — (filtra en cliente) | **array** de `AuditLogView` = `{ auditId, actorUserId?, eventType, category, message, createdAt, ipAddress?, userAgent? }` | ✅ |
| 8 | GET `security/dashboard` | `fetchSecurityDashboard` | — | `SecurityDashboardKpis` (8 contadores: dsrPending, breachesOpen, dpaExpiring…) | ⛔ |
| 9 | GET `security/breaches` | `fetchBreaches` | — | array `BreachItem` (Art.33 RGPD · timeline 72h) | ⛔ |
| 10 | GET `security/dsr` | `fetchDsrRequests` | — | array `DsrRequest` (Art.15-22 · SLA 30d) | ⛔ |
| 11 | GET `security/retention` | `fetchRetention` | — | array `RetentionCategory` | ⛔ |
| 12 | GET `security/rate-limits` | `fetchRateLimits` | — | array `RateLimitItem` | ⛔ |
| 13 | GET `security/dpa-providers` | `fetchDpaProviders` | — | array `DpaProvider` | ⛔ |
| 14 | GET `security/data-processing` | `fetchDataProcessing` | — | array `DataProcessingEntry` (Art.30) | ⛔ |
| 15 | GET `security/events` | `fetchSecurityEvents` | — | array `SecurityEvent` | ⛔ |
| 16 | POST `security/retention/{category}/purge` | — (**GAP: sin función de contrato**, hay handler mock) | — | `{ ok:true, purgedRecords }` | ⛔ |

### Impersonate — `impersonate.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 17 | POST `impersonate/start` | `impersonateStartRequest` | `{ target_user_id, reason(≥20) }` | `{ ok:true, scoped_token, expires_at(30min), target{id,email,name,role} }` ó error (`forbidden_super_admin`, `reason_too_short`…) | ⛔ |
| 18 | POST `impersonate/end` | `impersonateEndRequest` | — | `{ ok }` | ⛔ |

### Dashboard / métricas — `dashboard.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 19 | GET `metrics/dashboard?range=` | `fetchAdminDashboardMetrics` | query `range` (`7d`/`30d`/`90d`/`custom`) | `{ range, kpis{mau,dau,mrr,churnMonthly,fillRate,reviewBacklog,timeToApproveMinutes,fraudRate}, alerts[], topAdvertisers[], partnerPipeline[], payoutAging[], systemHealth }` (cada KPI: `{value, deltaPct, sparkline[30]}`) | ⛔ |

### Users + acciones — `users.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 20 | GET `users` | `fetchAdminUserList` | query: `cursor, limit, q, role, status, plan, country, kyc, twoFA, sort` | `{ items: AdminUserListItem[], nextCursor, totalCount }` (cursor pagination) | ✅ (lista) |
| 21 | GET `users/{id}/profile` | `fetchAdminUserProfileTab` | — | `{ access, profile }` (`profile` puede ser `null`) | ✅ |
| 21b | GET `users/{id}/subscriptions` | `fetchAdminUserSubscriptionsTab` | — | `UserDetailUnavailableTabView` | ✅ |
| 21c | GET `users/{id}/audits` | `fetchAdminUserAuditLogPage` | query `skip, take, category?` | `{ skip, take, hasMore, items[] }` | ✅ |
| 21d | GET `users/{id}/notes` | `fetchAdminUserNotesTab` | — | `UserDetailUnavailableTabView` | ✅ |
| 22 | POST `users/{id}/suspend` | `adminUserSuspend` | `{ reason(≥10) }` | `{ ok:true }` (400 `reason_too_short`) | ✅ |
| 23 | POST `users/{id}/reactivate` | `adminUserReactivate` | — | `{ ok:true }` | ✅ |
| 24 | POST `users/{id}/2fa/reset` | `adminUserForce2FAReset` | — | `{ ok:true }` | ✅ |
| 25 | POST `users/{id}/force-logout` | `adminUserForceLogout` | — | `{ ok:true }` | ✅ |
| 26 | POST `users/{id}/export-rgpd` | `adminUserExportRgpd` | — | `{ ok:true, job_id, estimated_minutes }` | ⛔ |
| 27 | POST `users/{id}/anonymize` | `adminUserAnonymize` | `{ reason(≥10) }` | `{ ok:true }` | ⛔ |
| 28 | POST `users/bulk` | `adminUserBulk` | `{ user_ids[], action(suspend/broadcast_inapp/export_segment/tag), payload? }` | `{ ok:true }` | ⛔ |

### Moderation — `moderation.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 29 | GET `moderation/queue` | `fetchModerationQueue` | query: `category, severity, status, sla` | `{ items: ModerationItem[] (union por contentType: review/post/chat_message/profile/exercise, con aiScore 7 dims), totalCount }` | ⛔ |
| 30 | POST `moderation/{itemId}/decide` | `moderationDecide` | `{ decision(approve/remove/edit/sanction_*/escalate/false_report/apply_to_similars), reason?, applyToVariants? }` | `{ ok:true }` | ⛔ |

### Disputes — `disputes.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 31 | GET `disputes` | `fetchAdminDisputeList` | query: `status, aging` | `{ items: AdminDisputeListItem[], totalCount }` | ⛔ |
| 32 | GET `disputes/{id}` | `fetchAdminDisputeDetail` | — | `AdminDisputeDetail` (+ timeline[], evidence[], resolution?) | ⛔ |
| 33 | POST `disputes/{id}/resolve` | `disputeResolveRequest` | `{ compensationPct, reason(≥20) }` | `{ ok:true, requiresApproval, newStatus }` (maker-checker si comp.>500€) ó error | ⛔ |
| 34 | POST `disputes/{id}/approve` | `disputeApproveRequest` | `{ reason }` | `{ ok:true }` | ⛔ |
| 35 | POST `disputes/{id}/escalate` | `disputeEscalateRequest` | `{ reason }` | `{ ok:true }` | ⛔ |

### Feature flags — `feature-flags.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 36 | GET `feature-flags` | `fetchFeatureFlags` | — | array `FeatureFlag` (scope, rolloutPct, dependencies[], history[]) | ⛔ |
| 37 | PATCH `feature-flags/{id}` | `patchFeatureFlag` | `{ status?, rolloutPct?, scopeFilter?, killSwitch? }` | `{ ok:true }` | ⛔ |

### Dictionaries — `dictionaries.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 38 | GET `dictionaries/{type}` | `fetchDictionary` | path `type` (sports/exercise_types/equipment/metrics/intensity_zones/test_protocols/chip_categories/user_custom_exercises) | array `DictionaryEntry` | ⛔ |
| 39 | PATCH `dictionaries/{type}/{id}` | `dictionaryToggleActive` | `{ isActive }` | `{ ok:true }` | ⛔ |
| 40 | POST `dictionaries/user_custom_exercises/{id}/approve` | `dictionaryApproveCustom(…, true)` | — | `{ ok:true }` | ⛔ |
| 41 | POST `dictionaries/user_custom_exercises/{id}/reject` | `dictionaryApproveCustom(…, false)` | — | `{ ok:true }` | ⛔ |

### SIKU AI config / Themes / i18n — `product-config.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 42 | GET `siku/config` | `fetchSikuConfig` | — | `SikuConfig` (defaultModel, killSwitchActive, limits, prompts[], metrics24h) | ⛔ |
| 43 | PATCH `siku/config` | `patchSikuConfig` | `{ defaultModel?, killSwitchActive?, globalDailyLimitTokens? }` | `{ ok:true }` | ⛔ |
| 44 | GET `themes` | `fetchThemesAdmin` | — | array `ThemeAdminEntry` (adoptionPct, wcagAaPass, primary/accent) | ⛔ |
| 45 | PATCH `themes/{id}` | `patchTheme` | `{ isActive? }` | `{ ok:true }` | ⛔ |
| 46 | GET `i18n/{locale}` | `fetchI18n(locale)` | path `locale` | `{ supportedLocales[], defaultLocale, entries[] }` | ⛔ |
| 47 | GET `i18n` | `fetchI18n()` | — | idem (todos los locales) | ⛔ |
| 48 | PATCH `i18n/{key}` | `patchI18nEntry` | `{ locale, value }` | `{ ok:true }` | ⛔ |

### Notifications + Billing — `comm-billing.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 49 | GET `notifications` | `fetchNotificationsAdmin` | — | `{ eventTypes[], broadcasts[], metrics24h }` | ⛔ |
| 50 | PATCH `notifications/{eventCode}/template` | `patchNotificationTemplate` | `{ channel, locale, subject?, templateBody }` | `{ ok:true }` | ⛔ |
| 51 | POST `notifications/broadcast/{id}/send` | `postBroadcastSend` | `{ reason }` | `{ ok:true }` | ⛔ |
| 52 | GET `billing` | `fetchBillingAdmin` | — | `{ subscriptions[], refunds[], connect[] (Stripe), mrrSeries30d[], metrics }` | ⛔ |
| 53 | POST `billing/refunds/{id}/decide` | `postRefundDecide` | `{ decision(approve/reject), reason }` | `{ ok:true }` | ⛔ |
| 54 | POST `billing/subscriptions/{id}/override` | `postSubscriptionOverride` | `{ newPlan, reason }` | `{ ok:true }` | ⛔ |

### Coupons (BillingSales) — `promo-kyc.contract.ts` ✅ REAL
> `CouponView` camelCase: `{ id, code, discountType("Percent"|"Amount"), discountValue, startsOn?, expiresOn?, maxRedemptions?, redemptionCount, isActive }`. **Asimetría enum:** el View serializa `discountType` como **string**; los Command lo reciben como **int** (`Percent=1, Amount=2`) porque `BackofficeApi` no registra `JsonStringEnumConverter`. El FE contempla ambas caras.

| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 55 | GET `billing-sales/coupons` | `fetchCoupons` | — | array `CouponView` | ✅ |
| 56 | GET `billing-sales/coupons/{id}` | `fetchCoupon` | — | `CouponView` | ✅ |
| 57 | POST `billing-sales/coupons` | `createCoupon` | `CreateCouponCommand` `{ code, discountType(1\|2), discountValue, startsOn?, expiresOn?, maxRedemptions?, isActive? }` | `CouponView` (201) | ✅ |
| 58 | PUT `billing-sales/coupons/{id}` | `updateCoupon` / `setCouponActive` | `UpdateCouponCommand` (todos opcionales) | `CouponView` (200) | ✅ |

### KYC / KYB — `promo-kyc.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 59 | GET `kyc` | `fetchKycAdmin` | — | `{ cases: KycCase[] (provider veriff/sumsub, riskScore, extractedData), queueCounts, slaBreachCount }` | ⛔ |
| 60 | POST `kyc/{id}/decide` | `postKycDecide` | `{ decision(approve/reject/request_info), reason }` | `{ ok:true }` | ⛔ |

### Knowledge Base + Tickets — `kb-tickets.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 61 | GET `kb` | `fetchKbAdmin` | — | `{ articles: KbArticle[], categoryCounts, metrics }` | ⛔ |
| 62 | PATCH `kb/{id}` | `patchKbArticle` | `{ title?, body?, metaDescription?, status? }` | `{ ok:true }` | ⛔ |
| 63 | GET `tickets` | `fetchTicketsAdmin` | — | `{ tickets: Ticket[] (messages[], SLA, priority), templates[], statusCounts, metrics }` | ⛔ |
| 64 | POST `tickets/{id}/reply` | `postTicketReply` | `{ body, templateId? }` | `{ ok:true }` | ⛔ |
| 65 | PATCH `tickets/{id}` | `patchTicketStatus` | `{ status, assignedTo? }` | `{ ok:true }` | ⛔ |

### Events + Tokens + Marketplace — `events-tokens.contract.ts`
| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 66 | GET `events` | `fetchEventsAdmin` | — | `{ events: EventCard[] (sport, riskLevel, organizerKyc, capacity, revenue), metrics }` | ⛔ |
| 67 | POST `events/{id}/decide` | `postEventDecide` | `{ decision(approve/reject), reason }` | `{ ok:true }` | ⛔ |
| 68 | GET `tokens` | `fetchTokensAdmin` | — | `{ supply, topHolders[], recentTransactions[], pendingMintRequests[] }` ($HST) | ⛔ |
| 69 | POST `tokens/mint/{id}/approve` | `postMintApprove` | `{ reason }` | `{ ok:true }` (2nd super_admin approval) | ⛔ |
| 70 | GET `marketplace` | `fetchMarketplaceAdmin` | — | `{ categories[], pendingProducts[], metrics }` | ⛔ |
| 71 | POST `marketplace/products/{id}/decide` | `postProductDecide` | `{ decision(approve/reject), reason }` | `{ ok:true }` | ⛔ |

### Sports Catalog — `sports-catalog.contract.ts` ✅ REAL
> Módulo `SportsCatalog` del `BackofficeApi`. Las mutaciones reusan los `*View` como response. `factors.appliesToAllSports` es derivado en BE (lista vacía ⇒ aplica a todos).

| # | Verbo · Path | Función contrato | Request | Response | Estado |
|---|---|---|---|---|---|
| 72 | GET `sports-catalog/sports` | `fetchSports` | — | array `SportView{id,name}` | ✅ |
| 73 | POST `sports-catalog/sports` | `createSport` | `{ name }` | `SportView` (201) | ✅ |
| 74 | PUT `sports-catalog/sports/{id}` | `updateSport` | `{ id, name }` | `SportView` | ✅ |
| 75 | GET `sports-catalog/disciplines` | `fetchDisciplines` | — | array `DisciplineView{id,sportId,name,exerciseIds[]}` | ✅ |
| 76 | POST `sports-catalog/disciplines` | `createDiscipline` | `{ sportId, name, exerciseIds? }` | `DisciplineView` (201) | ✅ |
| 77 | PUT `sports-catalog/disciplines/{id}` | `updateDiscipline` | `{ id, sportId, name, exerciseIds? }` | `DisciplineView` | ✅ |
| 78 | GET `sports-catalog/exercises` | `fetchExercises` | — | array `ExerciseView{id,sportId,name,requiredFactorIds[]}` | ✅ |
| 79 | POST `sports-catalog/exercises` | `createExercise` | `{ sportId, name, requiredFactorIds? }` | `ExerciseView` (201) | ✅ |
| 80 | PUT `sports-catalog/exercises/{id}` | `updateExercise` | `{ id, sportId, name, requiredFactorIds? }` | `ExerciseView` | ✅ |
| 81 | GET `sports-catalog/factors` | `fetchFactors` | — | array `FactorView{id,categoryId,name,applicableSportIds[],appliesToAllSports}` | ✅ |
| 82 | POST `sports-catalog/factors` | `createFactor` | `{ categoryId, name, applicableSportIds? }` | `FactorView` (201) | ✅ |
| 83 | PUT `sports-catalog/factors/{id}` | `updateFactor` | `{ id, categoryId, name, applicableSportIds? }` | `FactorView` | ✅ |
| 84 | GET `sports-catalog/training-factor-categories` | `fetchFactorCategories` | — | array `TrainingFactorCategoryView{id,name}` | ✅ |
| 85 | POST `sports-catalog/training-factor-categories` | `createFactorCategory` | `{ name }` | `TrainingFactorCategoryView` (201) | ✅ |
| 86 | PUT `sports-catalog/training-factor-categories/{id}` | `updateFactorCategory` | `{ id, name }` | `TrainingFactorCategoryView` | ✅ |
| 87 | GET `sports-catalog/locales` | `fetchSupportedLocales` | — | `{ items: SupportedLocaleView[] }` | ✅ |

---

## Recuento por módulo

| Módulo | Endpoints | Estado |
|---|---|---|
| Auth / sesión (login real + login 2FA diseño, 2fa/verify, recovery, logout, me) | 5 (+1 variante login 2FA) | mixto (login+logout+me REAL; 2FA diseño MOCK) |
| Audit & seguridad (emitter + viewer + 8 security GET + purge) | 11 | viewer REAL; resto MOCK |
| Impersonate | 2 | MOCK |
| Dashboard / métricas | 1 | MOCK |
| Users (+acciones) | 12 | lista + tabs profile/subscriptions/audits/notes REAL; resto MOCK |
| Moderation | 2 | MOCK |
| Disputes | 5 | MOCK |
| Feature flags | 2 | MOCK |
| Dictionaries | 4 | MOCK |
| SIKU / Themes / i18n (product-config) | 7 | MOCK |
| Notifications + Billing | 6 | MOCK |
| Coupons (BillingSales) | 4 | ✅ REAL |
| KYC / KYB | 2 | MOCK |
| KB + Tickets | 5 | MOCK |
| Events + Tokens + Marketplace | 6 | MOCK |
| Sports Catalog | 14 | ✅ REAL |
| **TOTAL** | **85 filas** (84 paths únicos + 1 variante login 2FA) | |

**Conciliación con los mocks:** el handler MSW (`features/admin/api/mocks/handlers.ts`) registra **84 `http.*`**. La fila 1b (login 2FA) comparte path con la 1 (un único handler), de ahí 85 filas de contrato sobre 84 handlers. Coincide 1:1 salvo los 2 gaps siguientes.

## Gaps detectados (contrato↔mock)
1. **`GET /me` (fila 5)** — tiene contrato (`backofficeMeRequest`, REAL) pero **no hay handler MSW**. Es REAL-only por diseño: en mock la sesión admin se resuelve por cookie/fixtures, no por este endpoint. El BE ya lo expone (`IdentityAccessMeEndpoints.cs`). No es un bug, queda anotado.
2. **`POST /security/retention/{category}/purge` (fila 16)** — tiene **handler MSW** (`{ ok:true, purgedRecords }`) pero **no hay función exportada en `security.contract.ts`** (se llama ad-hoc o pendiente de cablear desde la UI). El BE debe implementarlo igualmente; falta formalizar su shape en el contrato Zod. **Acción FE pendiente:** añadir la request fn al contrato.

## Mismatches / a confirmar antes de implementar
1. **login + 2FA** — el contrato real (`backoffice-auth`) NO tiene 2FA; el diseño (`auth-admin`) sí. Decidir si el flujo 2FA del back-office se implementa server-side (y con qué shape de señalización) o si el diseño se adapta al `AuthSessionResponse` plano. Acuerdo FE↔BE pendiente.
2. **coupons enum** — `CouponView.discountType` string vs `Create/UpdateCouponCommand` int. ¿Registrar `JsonStringEnumConverter` en `BackofficeApi` para simetría? Si se hace, avisar para alinear el contrato FE.
3. **users grupo** — `GET /users` (lista) ya existe colgando del base `/api/v1/backoffice`. Confirmar grupo exacto para `/users/{id}` + acciones y que casa con `backoffice/users/*`.
4. **billing grupo** — el FE usa `backoffice/billing/*` (refunds, subscriptions). El módulo real `billing-sales` hoy solo expone `coupons`. Confirmar si refunds/subscriptions van bajo `billing-sales/` o un grupo `billing/` nuevo → si cambia el prefijo, alinear el contrato FE (como se hizo con coupons).

## Orden sugerido de implementación (simplicidad → valor)
1. **users** (detalle + acciones) — la lista ya existe; alto valor operativo.
2. **dictionaries · feature-flags · themes · i18n** — CRUD/PATCH simples sobre catálogos.
3. **kyc · disputes · moderation** — colas con `decide`/`approve` (flujo revisión + maker-checker).
4. **billing** (refunds/subscriptions) · **notifications** — Stripe + comms.
5. **kb · tickets · events · marketplace · tokens** — backoffice de contenido/negocio.
6. **security** (8 sub-recursos + purge) · **dashboard/metrics** — agregados/RGPD; no bloquean operación diaria.

## Cómo conectar (cuando un módulo esté implementado)
1. El BE implementa los endpoints del módulo bajo `/api/v1/backoffice/<seg>/...` con el shape del contrato FE (camelCase).
2. Verificar contra el contrato Zod (el FE hace `.parse()`; si no casa, el FE lo detecta).
3. Añadir el segmento del módulo al CSV `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (en `beta-backoffice`, Railway). El flip es **selectivo por módulo** (no global): los módulos no listados siguen en mock MSW. Cero cambio de código FE.

_Generado desde los contratos FE del back-office (SSoT de shapes). Mantener sincronizado si cambia un contrato._
