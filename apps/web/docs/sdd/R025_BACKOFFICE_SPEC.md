# R025 — BACKOFFICE / ADMIN PORTAL — Spec Canónica

> **Fila Figma:** R025 · **Página:** `3 — Backoffice` · **Frames:** 19 (R25.C01–C19) · **Subdomain:** `admin.trainingview.com` (prod) / `admin.trainingview.dev` (dev) · **Stack:** Next.js 15 App Router · ruta `app/(auth-admin)/*` · monorepo único · desktop only · **Audiencia técnica:** ingenieros frontend que NO han tocado el código antes.
>
> **Jerarquía de fuentes** (CLAUDE.md§3): Vision → MVP → PRD → UIUX Master Spec → SQL → Master Guide → SubMódulos → registry.json. Q&A old sobrescribe PRD/UIUX si divergen. Este documento es síntesis ejecutable, NO sustituye fuentes; cuando hay divergencia → leer PRD §22.3 + Q&A old.

---

## 0.1 · Decisiones resueltas (2026-05-04 · vinculantes)

| # | Pregunta | Decisión |
|---|---|---|
| D-01 | Spike TV-276 super-admin model | Frontend arranca con **mocks MSW completos** hardcodeando `super_admin@trainingview.test` + 2 platform_admin + 1 compliance_officer. Cableado backend cuando llegue (~2-3h al final). |
| D-02 | Subdomain dev | **Mixto** · dev = path `localhost:3100/admin/*` (cero setup) · staging+prod = subdomain real `admin.trainingview.{com,dev}` con middleware host-detect. |
| D-03 | Repo destino | **Repo A** `TrainingView/frontend` rama `destrozos_marti`. NO push a Repo B raíz hasta cierre R025. |
| D-04 | Theme admin | **`data-executive`** (existe en `lib/theme/themes.ts:294-332` · navy primary `#1e3575` + slate accent · summary view · trend indicators). Sustituye al "Summit"/"Carbon" propuestos inicialmente. |
| D-05 | Iconografía | Iconsax **variant `bold`** (distintivo vs `linear` app principal). |
| D-06 | i18n | **Multi-idioma `es/en` con next-intl** desde EJECUCIÓN 01 (futuro-proof). |
| D-07 | Integraciones externas (Stripe Connect, Veriff/Sumsub, Algolia, DeepL, Langfuse, WebSocket) | **MSW mock para TODOS** hasta staging. NO conectar APIs reales en dev. |
| D-08 | Charts library dashboard | **Recharts** (más React-friendly · `npm i recharts` cuando llegue EJECUCIÓN 05). |
| D-09 | MVP/Post-MVP | Todos los **19 frames** sin distinción (CLAUDE.md§6 OMITIR). |
| D-10 | Mobile responsive admin | **NO** · desktop only ≥1280px (CLAUDE.md§1). |
| D-11 | Naming Jira | `<ruta>   --->   (<contexto>)` (CLAUDE.md§10 2026-05-02). |
| D-12 | Cierre por EJECUCIÓN | PR + review **antes** de arrancar siguiente EJECUCIÓN (no rama larga acumulada). |

---

## 0 · Estado actual (snapshot 2026-05-04)

| Item | Estado |
|---|---|
| `app/(auth-admin)/` directorio | 🔴 vacío en filesystem |
| Frame Figma R025 | 🟡 1 de 19 stub registry (R-admin.C001) · 18 pendientes diseño |
| Zod contracts admin | 🔴 0 escritos |
| MSW handlers admin | 🔴 0 escritos |
| Zustand stores admin | 🔴 0 escritos |
| Tablas DB requeridas | ✅ existen (`users`, `audit_logs`, `feature_flags`, `dict_*`, `promo_codes`, `service_agreements`, `agreement_disputes`, `kyc_*`, `kb_articles`, `support_tickets`) |
| Epics Jira | 🟡 TV-69 (R-admin), TV-122 (`/admin/login`), TV-109 (`/admin/users`), Spike TV-276 (super-admin model) |

---

## 1 · Decisiones arquitectónicas vinculantes (no negociables)

1. **Subdomain separado** `admin.trainingview.com` con frontend independiente pero **mismo monorepo** (`app/(auth-admin)/`). Middleware Next.js detecta host y enruta. Cookie JWT en `domain=.trainingview.com` (SSO cross-subdomain).
2. **Login estricto anti-enumeración**: `401 invalid_credentials` genérico tanto si email no existe como si password mala como si rol no es admin.
3. **2FA TOTP obligatorio** sin excepción (160-bit secret · Google Authenticator/Authy/1Password · 10 recovery codes single-use bcrypt).
4. **Step-up auth** al entrar a admin desde sesión global (re-2FA sin invalidar sesión app principal).
5. **Logout** en cualquier subdomain → revoca refresh token global → cierra sesión en TODO el ecosistema TrainingView.
6. **Super-admin único** seeded por DB script init. Crea/elimina otros admins. NO se crea por UI.
7. **Maker-checker doble aprobación** en acciones sensibles (alta distribuidor, cambio IBAN, aprobación creatividad, payouts >500€, reversión fraud flag, créditos anunciante >1.000€).
8. **Impersonate read-only** (view-as), max 30min, 2FA previa, banner persistente, log a `audit_log` con `actor_user_id` real.
9. **Audit log universal**: TODA acción admin (incluida lectura de PII) registra `actor_user_id`, `actor_role`, `ip_address`, `user_agent`, `action`, `entity_type`, `entity_id`, `severity`, `before/after JSONB`, `timestamp`.
10. **Rate limit Tier Admin**: 120 req/min global · endpoints sensibles 5–30/min según riesgo.
11. **Desktop only**, breakpoint mínimo 1280px. Tablas densas, prohibido layout mobile.
12. **OMITIR distinción MVP/Post-MVP** (CLAUDE.md§6): los 19 frames se construyen TODOS.

---

## 2 · Roles y permisos (matriz canónica)

| Rol | Login | 2FA obligatorio | read users | write users | impersonate (RO 30min) | feature_flags | promo_codes | refunds | KYC approve | audit_log | DSR | retention | seed admin |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `super_admin` (único) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `platform_admin` | ✅ | ✅ | ✅ | ✅ (excl. super) | ✅ | ✅ (con maker-check) | ✅ | ✅ aprueba | ✅ | ✅ | ❌ | read | ❌ |
| `compliance_officer` | ✅ | ✅ | read | ❌ | ❌ | read | ❌ | ❌ | ❌ | ✅ read+export | ✅ write | ✅ | ❌ |
| `dpo` | ✅ | ✅ | read PII | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ read | ✅ write | ✅ | ❌ |
| `media_ops` | ✅ | ✅ | read | ❌ | ✅ (anunciantes) | ❌ | ❌ | ❌ | ❌ | self | ❌ | ❌ | ❌ |
| `partner_ops` | ✅ | ✅ | read | ❌ | ✅ (distribuidores) | ❌ | ❌ | ❌ | ✅ distrib | self | ❌ | ❌ | ❌ |
| `sales_internal` | ✅ | ✅ | read | edit limitado | ✅ (managed) | ❌ | ❌ | ❌ | ❌ | self | ❌ | ❌ | ❌ |

**Notas:**
- `super_admin` se almacena como `users.role='super_admin'` (extensión `UserRoleSchema` actual que solo tiene `platform_admin`).
- Sub-roles operativos viven en `portal_team_members(user_id, sub_role, granted_at, granted_by_user_id)`.
- Permiso atómico se verifica server-side en middleware `app/(auth-admin)/_middleware.ts` y client-side via Zustand `useAdminPermissionStore`.

---

## 3 · Mapa de rutas y frames Figma

### 3.1 Acceso (no autenticado)
| Ruta | Frame | Propósito |
|---|---|---|
| `/admin/login` | R-admin.C001 | Login estricto anti-enum (email + password) |
| `/admin/login/2fa` | R-admin.C002 (nuevo) | TOTP 6 dígitos auto-focus + link recovery |
| `/admin/login/recovery` | R-admin.C003 (nuevo) | Recovery code 8 chars |
| `/admin/login/locked` | R-admin.C004 (nuevo) | Cuenta bloqueada (5 intentos fallidos) |
| `/admin/logout` | n/a (server route) | Limpia HttpOnly cookie + revoke refresh + redirect `https://trainingview.com/?logout=1` |

### 3.2 Shell admin (Sidebar + TopHeader autenticado)
- **Sidebar** 240px fijo (NO collapsible 64px como app principal — admin siempre full).
- **TopHeader** 56px con: brand `TrainingView Admin` + role badge + impersonate banner (si activo) + `super_admin` shield icon + UserMenu (logout, 2FA settings, theme).
- **MainContent** 1200×H scrollable.
- **Banner persistente** si `impersonating === true`: rojo, sticky top, countdown 30:00, botón "Salir de impersonate".

### 3.3 Páginas y subpáginas (autenticado)

| # | Frame | Ruta | Sección | Detalle |
|---|---|---|---|---|
| 01 | R25.C01 | `/admin/dashboard` | Plataforma | KPIs globales: MAU, DAU, registros 24h, conversión trial, MRR, churn, fill rate ads, review backlog, time-to-approve, partner pipeline, payout aging, fraud rate, revenue top 10 anunciantes, alertas activas |
| 02 | R25.C02 | `/admin/users` | Plataforma | Tabla filtrable usuarios con bulk actions, drawer detalle, impersonate, suspend/ban, force-2FA-reset, RGPD export/delete |
| 03 | R25.C03 | `/admin/moderation` | Plataforma | Cola moderación contenido reportado (reseñas, posts, mensajes chat, perfiles); filtros severidad/SLA/categoría; acciones aprobar/eliminar/sancionar; pre-screening AI score |
| 04 | R25.C04 | `/admin/disputes` | Plataforma | Disputas service_agreement (ref §12.9.6 PRD): timeline comunicaciones, asignar mediador, resolver con compensación, escalar dirección |
| 05 | R25.C05 | `/admin/audit` | Producto | Visor `audit_log` con filtros (usuario, acción, fecha, entity_type, severity, IP), export CSV/JSON, timeline view, alertas CRITICAL push+email <60s |
| 06 | R25.C06 | `/admin/security` | Producto | Panel seguridad+compliance (Bloque 18.14 PRD) con 10 sub-tabs: dashboard · audit · events · breaches (timeline 72h) · dsr · retention · rate-limits · dpa-providers · data-processing (Art.30) · config |
| 07 | R25.C07 | `/admin/feature-flags` | Producto | CRUD flags con scope (global/plan/user/region), rollout %, kill-switch instant, dependencias entre flags, history |
| 08 | R25.C08 | `/admin/dictionaries` | Producto | Tabs por diccionario (sports, exercise_types, equipment, metrics, intensity_zones, test_protocols); CRUD con localización i18n; moderación `user_custom_exercises` con visibility=marketplace |
| 09 | R25.C09 | `/admin/siku` | Producto | Config agentes SIKU AI: prompts maestros, modelos LLM, límites tokens/usuario/plan, kill-switch, A/B prompts, traces Langfuse |
| 10 | R25.C10 | `/admin/themes` | Producto | Gestor 8 temas marca (Summit/Ocean/Track/Carbon/Midnight/Forest/Dawn/Eclipse): edit colores Light/Dark, preview Live, export tokens JSON, A/B activación por usuario |
| 11 | R25.C11 | `/admin/i18n` | Producto | Editor traducciones por locale (es/en/+) con keys jerárquicas, fallback chain, missing-keys report, import/export JSON, deploy en caliente |
| 12 | R25.C12 | `/admin/notifications` | Negocio | Catálogo `notification_event_types` (B22): event_code, channels (push/email/in-app/sms), template editor con vars, A/B subject, broadcast masivo con segmentación |
| 13 | R25.C13 | `/admin/billing` | Negocio | Métricas suscripciones (MRR/ARR, churn, conversion trial-paid), Stripe Connect estado, dashboard reembolsos pendientes, override manual plan, ajuste factura (con motivo) |
| 14 | R25.C14 | `/admin/coupons` | Negocio | CRUD `promo_codes`: tipo (% / fijo / licencia gratis / referral), límites uso, vigencia, restricción plan/región/distribuidor, métricas redención |
| 15 | R25.C15 | `/admin/kyc` | Negocio | Cola KYC profesionales/distribuidores/anunciantes con SLA timer, viewer documentos (Veriff/Sumsub iframe), aprobar/rechazar con motivo, KYB org `charges_enabled` Stripe Connect |
| 16 | R25.C16 | `/admin/kb` | Negocio | CRUD artículos Knowledge Base con categorías, versionado, publish/unpublish, métricas lectura, search internal Algolia |
| 17 | R25.C17 | `/admin/tickets` | Negocio | Bandeja tickets soporte escalados, asignación operador, SLA timer, plantillas respuesta, merge tickets, link a KB |
| 18 | R25.C18 | `/admin/events` | Negocio | Aprobación eventos publicados (futuro): organizer KYC, capacidad, ingresos, refund policy |
| 19 | R25.C19 | `/admin/tokens` + `/admin/marketplace` | Negocio | Token $HST admin: emisión, holders, transactions, audit. Marketplace: aprobación productos, categorías, comisiones |

### 3.4 Sub-tabs `/admin/security` (panel 18.14 PRD — vive dentro R25.C06)
| Tab | Ruta | Acceso |
|---|---|---|
| Dashboard | `/admin/security` | super_admin · compliance_officer · dpo |
| Audit Log | `/admin/security/audit` | super_admin · compliance_officer · dpo |
| Security Events | `/admin/security/events` | super_admin · compliance_officer |
| Breaches | `/admin/security/breaches` | super_admin · compliance_officer · dpo |
| DSR Requests | `/admin/security/dsr` | super_admin · compliance_officer · dpo (workflow Art.15-22 RGPD) |
| Retention | `/admin/security/retention` | super_admin · compliance_officer (purga manual super_admin only) |
| Rate Limits | `/admin/security/rate-limits` | super_admin (write) · compliance_officer (read) |
| DPA Providers | `/admin/security/dpa-providers` | super_admin · compliance_officer · dpo |
| Data Processing (Art.30) | `/admin/security/data-processing` | super_admin · compliance_officer · dpo |
| Config | `/admin/security/config` | super_admin (write rol compliance_officer) |

---

## 4 · Especificación por página (denso · sin paja)

### 4.1 R25.C01 — `/admin/dashboard`
**Header:** título "Dashboard plataforma" + selector rango temporal (últimos 7d / 30d / 90d / custom) + export CSV.

**Layout:** grid 12 cols, 4 rows.

**Bloque KPIs principales (top, 4 cards):** MAU · DAU · MRR · Churn mensual % · cada uno con sparkline 30d + delta vs periodo anterior.

**Bloque alertas (sticky right, 320px col):** CRITICAL events últimas 24h · brechas seguridad abiertas · DSR vencidos · payouts >30d sin liquidar · KYC backlog >7 días.

**Bloque ads ops:** fill rate por placement · review backlog creatividades · time-to-approve median · revenue por placement · top 10 anunciantes (tabla compacta).

**Bloque partner ops:** distribuidores por estado pipeline (chart funnel) · payout aging (histograma) · disputed revenue.

**Bloque salud sistema:** uptime % servicios · tasa errores 5xx · latencia p95 API · tasa fraude detectada.

**Interacciones:** click cualquier KPI → drill-down página correspondiente (`/admin/users`, `/admin/billing`, etc.). Hover sparkline → tooltip valores.

**Datos:** consume `/api/v1/admin/metrics/dashboard?range=...` (Zod `AdminDashboardMetricsResponse`). Cache 60s SWR.

### 4.2 R25.C02 — `/admin/users`
**Header:** búsqueda fuzzy (email · nombre · uuid · phone) + filtros (rol, estado, KYC, plan, idioma, país, fecha registro) + bulk actions dropdown + botón "Crear admin" (super_admin only).

**Tabla:** `id` (truncado · hover full), `avatar`, `email`, `name`, `roles[]` (badges), `plan`, `country`, `is_active`, `is_2fa_enabled`, `last_login_at`, `created_at`. Paginación cursor (50/página).

**Row actions:** "Ver detalle" (drawer 600px), "Impersonate" (modal confirma + 2FA step-up), "Suspender" (motivo obligatorio), "Restaurar 2FA" (envía email reset), "Forzar logout global" (revoca refresh tokens), "Anonimizar (RGPD)" (super_admin only · doble confirm), "Exportar datos (RGPD)" (genera ZIP en background SQS+Lambda+S3 7d firma).

**Drawer detalle:** tabs (Perfil · Suscripciones · Sesiones activas · Audit log usuario · Pagos · Reportes recibidos · Notas internas).

**Bulk actions:** suspender · enviar broadcast in-app · export segmentado · tag custom.

**Datos:** `GET /api/v1/admin/users` (cursor + filtros) · `GET /api/v1/admin/users/:id` · `POST /admin/users/:id/impersonate` (devuelve token corto 30min con scope `view_only`).

**Reglas críticas:**
- Cambio rol → maker-checker (otro admin aprueba).
- Anonimizar = soft-delete + nullify PII en `users` + cascade `service_reviews.is_anonymous=true`.
- Impersonate UI muestra banner rojo persistente con countdown.

### 4.3 R25.C03 — `/admin/moderation`
**Header:** filtros (categoría: review/post/chat/profile/exercise · severidad: low/med/high/critical · SLA: ok/warning/breach · estado: pending/under_review/resolved · pre-screening AI score).

**Layout split-screen:** izquierda lista cola (300px) · derecha detalle item con preview render (post embebido / review render / mensaje chat con contexto thread).

**Acciones por item:** Aprobar (publica) · Eliminar (soft-delete + notify autor) · Editar (corrección menor) · Sancionar autor (warning/timeout/ban con escalera) · Escalar a super_admin · Marcar como falso reporte · Aplicar regla a similares (variant detection).

**Pre-screening AI:** muestra score 0–1 por dimensión (PII, ofensivo, spam, médico tercero, copyright, minor_safety, impersonation) con explicación textual.

**Datos:** `GET /api/v1/admin/moderation/queue` · `POST /admin/moderation/:id/decide`.

### 4.4 R25.C04 — `/admin/disputes`
Lista disputas `service_agreements` con `disputes.status='open'`.

**Detalle:** timeline comunicaciones (cliente, profesional, admin · todas las acciones loggeadas) · evidencia adjunta (fotos, mensajes, contratos) · acciones (Asignar mediador · Solicitar info · Resolver con compensación X% / 100% / 0% · Escalar dirección · Marcar fraude).

**Reglas:**
- Compensación >500€ → maker-checker.
- Resolución ↔ reabre ventana review post-disputa 90 días extra (ref RN-19-005 PRD).

### 4.5 R25.C05 — `/admin/audit`
Visor `audit_log` con tabla virtualizada (>10M rows posibles).

**Filtros:** date_from/to · user_id (autocompletar email) · action (dropdown catálogo 50+ acciones) · entity_type · entity_id · severity (DEBUG/INFO/WARN/ERROR/CRITICAL) · ip_address · category.

**Columnas:** timestamp · actor (email + rol) · action · entity · severity badge · ip · diff JSONB (collapsible).

**Acciones:** Export CSV (≤10K rows) · Export JSON (≤100K rows · email cuando listo) · Subscribe alerta (combinación filtros → email diario).

**Reglas (PRD §18):**
- Severidad CRITICAL → push+email super_admin + compliance_officer <60s.
- HIGH → email consolidado cada 5min.
- Retención hot 90d, cold 7 años (Postgres → S3 Glacier).

### 4.6 R25.C06 — `/admin/security` (panel 18.14)
Container con 10 tabs (ver §3.4). Cada tab es ruta hija con su layout propio.

**Dashboard tab:** cards KPIs (DSR pendientes con countdown, brechas abiertas con countdown 72h, DPAs vencen <60d, alertas CRITICAL/HIGH últimas 24h, volumen purga pendiente).

**Breaches tab:** workflow incidentes con timeline 72h (Art.33 RGPD): detect → assess → notify AEPD → notify usuarios → resolve → postmortem.

**DSR tab:** workflow derechos interesado (acceso, rectificación, supresión, oposición, portabilidad, limitación) · SLA 30 días · countdown · evidencia · documento generado PDF.

**Retention tab:** tabla por categoría datos · periodo hot/cold · volumen actual · pendiente purga · última ejecución · botón "Ejecutar purga manual" (super_admin only · 1/hora rate limit).

### 4.7 R25.C07 — `/admin/feature-flags`
Tabla flags: name · description · scope (global/plan/user/region/cohort) · rollout % · status (on/off/staged) · created_by · updated_at · deps[].

**Editor:** form con validación schema · preview impacto (usuarios afectados estimados) · history rollback.

**Reglas:** kill-switch instantáneo NO requiere maker-checker (incidentes). Activación nueva sí (maker-checker).

### 4.8 R25.C08 — `/admin/dictionaries`
Tabs por diccionario. Cada tab tabla CRUD con paginación.

**Diccionarios canónicos:** `dict_sports`, `dict_exercise_types`, `dict_equipment`, `dict_metrics`, `dict_intensity_zones`, `dict_test_protocols`, `dict_chip_categories`.

**Moderación user-generated:** tab adicional `user_custom_exercises` con `is_approved=false` cola pendiente.

**Acciones:** Crear · Editar · Desactivar (soft) · Reactivar · Traducir (link `/admin/i18n` filtrado) · Importar CSV.

### 4.9 R25.C09 — `/admin/siku`
Config agentes SIKU AI.

**Bloques:** Modelos LLM (Claude Opus/Sonnet/Haiku, GPT-X · selector) · Prompts maestros (versionados con A/B) · Límites (tokens/usuario/día por plan, tokens totales/día) · Kill-switch (instantáneo) · Tracing (Langfuse embed).

**Skills aplicar (dev):** `/llm-ops` · `/prompt-engineering` · `/llm-evaluation`.

### 4.10 R25.C10 — `/admin/themes`
Gestor 8 temas (Summit, Ocean, Track, Carbon, Midnight, Forest, Dawn, Eclipse).

**Editor:** color picker por token semántico (26 tokens × Light/Dark = 52 colores por tema), preview Live en iframe app principal · A/B activación por cohorte · export tokens JSON · WCAG AA validator inline.

**Reglas Q&A old:** creación nuevos temas restringida `super_admin` (no se delega).

### 4.11 R25.C11 — `/admin/i18n`
Editor i18n con tree keys jerárquico.

**Funciones:** Filtrar por locale · missing keys (highlight rojo) · machine translate suggest (DeepL API) · approve translation · diff history · export JSON / import JSON · deploy en caliente sin redeploy.

### 4.12 R25.C12 — `/admin/notifications`
Catálogo `notification_event_types` (PRD §11).

**Funciones:** CRUD event_types · template editor por canal (push/email/in-app/sms) con vars `{{user.first_name}}` · preview render · A/B subject · test send (a admin self) · broadcast masivo (segmentación + sample preview · doble aprobación >100K destinatarios).

### 4.13 R25.C13 — `/admin/billing`
**Bloques:** Suscripciones activas/canceladas/trial (tabla + filtros) · MRR/ARR chart · Reembolsos pendientes (cola · aprobar requiere 2FA + motivo · maker-checker >100€) · Override plan (manual · justificación obligatoria) · Stripe Connect status orgs · Ajuste factura (regenera VeriFactu hash chain).

### 4.14 R25.C14 — `/admin/coupons`
CRUD `promo_codes`.

**Form:** code · type (percentage/fixed/free_license/referral) · value · valid_from/until · max_uses · max_uses_per_user · restricción plan/región/distribuidor · campaign_id (link).

**Métricas:** redención por cupón · ROI · top usuarios.

### 4.15 R25.C15 — `/admin/kyc`
Cola KYC con SLA timer (verde <24h, amarillo 24–72h, rojo >72h).

**Por cola:** Profesionales (coach, health_pro) · Distribuidores · Anunciantes · KYB Organizaciones.

**Detalle:** Veriff/Sumsub iframe documentos · datos extraídos · scorecard riesgo · botones Aprobar (motivo opcional) · Rechazar (motivo obligatorio + explicación al usuario) · Solicitar más info (template).

**KYB:** dispara `Stripe Connect onboarding` y `charges_enabled=true` al aprobar.

### 4.16 R25.C16 — `/admin/kb`
Editor Knowledge Base con MDX · categorías · versionado · publish/unpublish · slug edit · meta SEO · search internal Algolia.

**Métricas:** lecturas/artículo · helpful votes · ticket deflection rate.

### 4.17 R25.C17 — `/admin/tickets`
Bandeja tickets escalados desde `/support`.

**Funciones:** Asignar operador · SLA timer · respuesta con plantillas · merge tickets duplicados · link a KB · escalar a dev (Linear/Jira issue) · cerrar con resolución.

### 4.18 R25.C18 — `/admin/events`
Aprobación eventos publicados.

**Cola:** evento pendiente review con organizer KYC, capacidad, ingresos previstos, refund policy, ubicación, riesgo (deportes alto-riesgo).

### 4.19 R25.C19 — `/admin/tokens` + `/admin/marketplace`
**Tokens $HST:** emisión (super_admin solo · doble aprobación) · holders top 100 · transactions · audit blockchain.

**Marketplace:** aprobación productos vendedores · categorías · comisiones · disputas compradores.

---

## 5 · Datos · contratos · APIs

### 5.1 Convenciones
- **Prefijo:** `/api/v1/admin/*` con middleware `requireRole(['super_admin','platform_admin'])` (excepción sub-roles para endpoints específicos).
- **Auth:** JWT Bearer + cookie HttpOnly.
- **Rate limit:** Tier Admin 120 req/min global · endpoints sensibles 5–30/min.
- **CORS:** `Origin: https://admin.trainingview.com` whitelist.
- **Response shape:** `{ ok: true, data: T }` o `{ ok: false, code, message, details? }` (RFC 7807).
- **Cursor pagination:** `?cursor=xxx&limit=50` · response `{ items, next_cursor, total_count? }`.

### 5.2 Endpoints clave (Zod contracts a crear)
```
POST   /api/v1/auth/admin/login
POST   /api/v1/auth/admin/2fa/verify
POST   /api/v1/auth/admin/2fa/recovery
POST   /api/v1/auth/admin/logout
GET    /api/v1/admin/metrics/dashboard
GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id
PATCH  /api/v1/admin/users/:id
POST   /api/v1/admin/users/:id/impersonate
POST   /api/v1/admin/users/:id/suspend
POST   /api/v1/admin/users/:id/anonymize
POST   /api/v1/admin/users/:id/export-rgpd
GET    /api/v1/admin/moderation/queue
POST   /api/v1/admin/moderation/:id/decide
GET    /api/v1/admin/disputes
POST   /api/v1/admin/disputes/:id/resolve
GET    /api/v1/admin/audit-log
GET    /api/v1/admin/audit-log/export
GET    /api/v1/admin/security/breaches
POST   /api/v1/admin/security/breaches/:id
GET    /api/v1/admin/security/dsr
POST   /api/v1/admin/security/dsr/:id
GET    /api/v1/admin/retention/status
POST   /api/v1/admin/retention/execute
GET    /api/v1/admin/rate-limits
PUT    /api/v1/admin/rate-limits/:endpoint
GET    /api/v1/admin/feature-flags
POST   /api/v1/admin/feature-flags
PATCH  /api/v1/admin/feature-flags/:id
DELETE /api/v1/admin/feature-flags/:id
GET    /api/v1/admin/dictionaries/:type
POST   /api/v1/admin/dictionaries/:type
PATCH  /api/v1/admin/dictionaries/:type/:id
GET    /api/v1/admin/siku/config
PUT    /api/v1/admin/siku/config
GET    /api/v1/admin/themes
PUT    /api/v1/admin/themes/:id
GET    /api/v1/admin/i18n/:locale
PUT    /api/v1/admin/i18n/:locale
GET    /api/v1/admin/notification-events
POST   /api/v1/admin/notification-events
PATCH  /api/v1/admin/notification-events/:code
POST   /api/v1/admin/notifications/broadcast
GET    /api/v1/admin/billing/subscriptions
GET    /api/v1/admin/billing/refunds
POST   /api/v1/admin/refunds/:id/approve
POST   /api/v1/admin/subscriptions/:id/override
GET    /api/v1/admin/promo-codes
POST   /api/v1/admin/promo-codes
PATCH  /api/v1/admin/promo-codes/:id
GET    /api/v1/admin/kyc/queue
POST   /api/v1/admin/kyc/:id/approve
POST   /api/v1/admin/kyc/:id/reject
GET    /api/v1/admin/kb/articles
POST   /api/v1/admin/kb/articles
PATCH  /api/v1/admin/kb/articles/:id
GET    /api/v1/admin/tickets
PATCH  /api/v1/admin/tickets/:id
GET    /api/v1/admin/events/queue
POST   /api/v1/admin/events/:id/approve
GET    /api/v1/admin/tokens/holders
POST   /api/v1/admin/tokens/issue
GET    /api/v1/admin/marketplace/queue
POST   /api/v1/admin/marketplace/:id/approve
```

### 5.3 Tablas DB clave
- `users` (extend `role` enum con `super_admin`)
- `portal_team_members` (sub-roles operativos)
- `audit_logs` (existe · validar schema cubre `before/after JSONB`)
- `security_events` (existe Bloque 18)
- `security_breaches` (existe Bloque 18)
- `dsr_requests` (existe Bloque 18)
- `data_processing_registry` (existe Bloque 18)
- `dpa_providers` (existe Bloque 18)
- `feature_flags` (existe)
- `dict_*` (8 tablas existentes)
- `promo_codes` (existe Bloque 15)
- `kb_articles` (existe Bloque 21)
- `notification_event_types` (existe Bloque 11)
- `agreement_disputes` (existe Bloque 12)
- `kyc_*` / `kyb_*` (existen)

### 5.4 Mocks MSW (handlers a crear)
Cada endpoint `/api/v1/admin/*` → fixture JSON en `lib/mocks/admin/<resource>.json` + handler en `lib/mocks/handlers/admin.ts`. Activación condicional `NEXT_PUBLIC_MOCK_API=true`.

---

## 6 · UI/UX — Sistema visual + interacciones

### 6.1 Tokens y temas (heredados de DS app principal)
- **Theme default admin:** `Summit` (azul navy `#1e3575` primary + teal `#0D9488` accent) — sobrio, institucional.
- **Diferenciador admin:** badge "ADMIN" en TopHeader · borde rojo persistente cuando `impersonating` · iconografía Iconsax variant `bold` (vs `linear` app principal) para distinguir contexto.
- **Tipografía:** Inter (system) + JetBrains Mono (datos densos: IDs, hashes, IPs, timestamps).
- **Tablas densas:** row 36px (vs 48px app principal) · text-sm 13px · zebra striping sutil · sticky header.

### 6.2 Componentes específicos admin (nuevos · van en `lib/components/admin/`)
- `AdminShell` (Sidebar 240 + TopHeader 56 + MainContent)
- `AdminSidebarNav` (links + colapso secciones)
- `AdminTopHeader` (brand + role badge + impersonate banner + UserMenu)
- `AdminImpersonateBanner` (rojo sticky + countdown + CTA salir)
- `AdminDataTable` (virtualizada · cursor pagination · columnas configurables · bulk select · row actions · drawer detail)
- `AdminFilterBar` (filtros chips · search fuzzy · saved filters)
- `AdminKpiCard` (sparkline + delta + click drill-down)
- `AdminAlertCard` (severity icon + countdown + CTA acción)
- `AdminMakerCheckerModal` (acción + actor1 + actor2 + log evidencia)
- `AdminAuditTrailDrawer` (timeline acciones loggeadas sobre entity)
- `AdminBulkActionsToolbar` (sticky bottom · contador seleccionados · dropdown acciones)
- `AdminEmptyState` / `AdminErrorState` / `AdminLoadingState` (consistentes)
- `AdminConfirmDestructiveModal` (texto "ELIMINAR" obligatorio + 2FA step-up si supera umbral)

### 6.3 Patrones de interacción
- **Búsqueda:** Cmd+K abre `CommandPalette` global con saltos a cualquier sección admin + búsqueda usuarios/orgs.
- **Atajos teclado:** `j/k` navegar filas tabla · `Enter` abrir detalle · `e` editar · `s` suspender · `i` impersonate · `?` cheatsheet.
- **Confirmaciones destructivas:** modal con texto a teclear ("ELIMINAR" / "ANONIMIZAR") · checkbox "entiendo consecuencias" · 2FA step-up.
- **Maker-checker:** primer admin lanza acción → estado `pending_approval` · segundo admin recibe notif in-app+email · approve/reject con motivo · only ahí ejecuta.
- **Audit log inline:** cada acción muestra toast con link a entry creado en audit_log.

### 6.4 Estados visuales canónicos (12 estados Master Guide §6)
Default · Loading (skeleton) · Empty · Error · Success · Selected · Filtered · FeatureGated · Hover · Drag (no aplica) · DropTarget (no aplica) · Toast.

### 6.5 Accesibilidad (WCAG 2.2 AA)
- Focus visible universal con outline 2px + offset 2px.
- ARIA: `aria-invalid`, `aria-describedby` errors, `role="alert"`, `aria-live="polite"` para toasts.
- Tablas con `<thead>` `<th scope="col">` · row `<tr aria-selected>` · captions screen-reader.
- Contraste 4.5:1 mínimo (validador WCAG en theme editor).
- Keyboard navigation total (no mouse-only flows).

---

## 7 · Skills por fase del ciclo de desarrollo

> **Regla CLAUDE.md§4 step 2:** cada sub-tarea recibe **1–6 skills específicas**. Prohibido set genérico. **Matchers obligatorios** (CLAUDE.md§4): diseño visual → `/ui-ux-pro-max` + `/impeccable`; auth → `/broken-authentication` + `/auth-implementation-patterns`; API contract → `/api-security-best-practices`; form input → `/xss-html-injection` + `/top-web-vulnerabilities`; recursos por usuario → `/idor-testing`; secretos → `/secrets-management`; RGPD → `/gdpr-data-handling` + `/privacy-by-design`; Stripe → `/pci-compliance`.

### 7.1 Fase: Análisis previo · evaluación · brainstorming
**Skills imperativas (4):**
- `/multi-agent-brainstorming` — divergencia con personas opuestas (admin senior · dev novato · compliance officer · UX designer)
- `/jobs-to-be-done-analyst` — mapear "trabajos" del platform_admin (qué contrata cuando "usa" backoffice)
- `/uxui-principles` — Fitts/Hick/Jakob/Miller aplicados a tablas densas
- `/threat-modeling-expert` — STRIDE sobre cada endpoint admin

**Output:** `R025_BACKOFFICE_BRAINSTORM.md` con ≥3 alternativas por flow crítico.

### 7.2 Fase: Diseño de producto · arquitectura
**Skills imperativas (5):**
- `/architect` — decisiones arquitectónicas (subdomain routing, SSO cookie domain, middleware structure)
- `/architecture-decision-records` — ADRs durables (decisiones 1–12 §1)
- `/api-design-principles` — endpoints REST con idempotencia, cursor pagination, RFC 7807 errors
- `/openapi-spec-generation` — spec OpenAPI 3.1 admin para handoff backend
- `/ddd-tactical-patterns` — aggregates `User`/`Subscription`/`Dispute` con boundaries

**Output:** ADRs en `frontend/docs/adrs/admin-001..NN.md` + spec OpenAPI admin.

### 7.3 Fase: Diseño Figma · sistema visual
**Skills imperativas (5):**
- `/ui-ux-pro-max` — criterio estético + funcional + marca aplicado simultáneamente
- `/design-system` — extender DS con componentes admin
- `/high-end-visual-design` — tablas densas con jerarquía editorial
- `/typography-scale` + `/spacing-system` — proporciones admin (row 36px, text-sm 13px)
- `/anthropic-skills:figma` — extracción frame metadata + tokens

**Output:** Figma R25.C01–C19 completos en página `3 — Backoffice` con tokens DS.

### 7.4 Fase: Creación de agentes · coordinación multi-agente (si delegamos work)
**Skills imperativas (4):**
- `/agent-orchestrator` — coordina 3+ subagentes (data-fetcher · component-builder · test-writer · reviewer)
- `/multi-agent-task-orchestrator` — descompone fase entera en sub-tareas autónomas
- `/agent-tool-builder` — calcula set tools mínimo por agente (ej. component-builder solo necesita Read/Edit/Write/Glob)
- `/agents-md` — mantiene `AGENTS.md` por carpeta `app/(auth-admin)/`

**Output:** `app/(auth-admin)/AGENTS.md` con instrucciones específicas para agentes que toquen admin.

### 7.5 Fase: Frontend dev · componentes
**Skills imperativas (6):**
- `/frontend-developer` — escritura componentes
- `/nextjs-app-router-patterns` — layouts anidados + parallel routes para drawer
- `/react-best-practices` — server components donde aplique, suspense, no derivar estado
- `/zod-validation-expert` — schemas request+response con error map español
- `/tanstack-query-expert` — queryKey factory, optimistic updates, infinite scroll, prefetch
- `/zustand-store-ts` — `useAdminSessionStore`, `useAdminPermissionStore`, `useImpersonateStore`

**Output:** componentes en `frontend/lib/components/admin/` + páginas en `frontend/app/(auth-admin)/`.

### 7.6 Fase: Auth admin · 2FA · seguridad
**Skills imperativas (6):**
- `/broken-authentication` — auditoría OWASP A07
- `/auth-implementation-patterns` — JWT 15m + refresh 7d/90d con rotation + 2FA TOTP RFC 6238
- `/idor-testing` — test cada endpoint `/admin/*/:id` con usuarios distintos
- `/api-security-best-practices` — OWASP API Top 10 (BOLA, BFLA, mass assignment)
- `/secrets-management` — TOTP secrets, refresh token storage
- `/frontend-security-coder` — XSS escape, no localStorage para tokens, CSRF tokens

### 7.7 Fase: Compliance · RGPD · audit
**Skills imperativas (4):**
- `/gdpr-data-handling` — DSR workflow Art.15-22, retention, lawful basis
- `/privacy-by-design` — PII minimization, encryption at rest, access logs
- `/security-compliance-compliance-check` — gap analysis SOC2/ISO27001
- `/pci-compliance` — Stripe Connect scope reduction (no almacenar PAN)

### 7.8 Fase: Pago · Stripe · facturación
**Skills imperativas (3):**
- `/stripe-integration` — Connect, webhooks firmados, idempotency keys, refund flow
- `/payment-integration` — reconciliación, retry, fraud
- `/pci-compliance` — auditoría scope reducido

### 7.9 Fase: Estilo bonito · branding · animación
**Skills imperativas (4):**
- `/impeccable` — pase final visual + polish micro + motion + a11y
- `/sharp-edges` — alineación sub-pixel, rounding correcto, espaciado óptico
- `/visual-emotion-engineer` — definir emoción admin (control · confianza · seriedad)
- `/animejs-animation` o `/anthropic-skills:animejs-animation` — micro-interacciones discretas (NO juguetón)

### 7.10 Fase: Eficiencia · performance
**Skills imperativas (3):**
- `/react-component-performance` — virtualización tablas (>1000 rows), memo selectiva
- `/web-performance-optimization` — Core Web Vitals admin (LCP <2.5s, INP <200ms)
- `/database-optimizer` — queries `audit_log` con índices BRIN/GIN apropiados

### 7.11 Fase: Flujo usuario · UX validation
**Skills imperativas (3):**
- `/ux-flow` — happy path + edge cases + estados error explícitos en diagrama
- `/ux-audit` — hallazgos priorizados severidad
- `/onboarding-cro` — primer login admin → primer task completado <5min

### 7.12 Fase: Evaluación · crítica · análisis · feedback
**Skills imperativas (5):**
- `/code-review-excellence` — review nivel excelencia, busca elegancia
- `/ui-review` — UI patterns coherencia + jerarquía
- `/grill-me` — autocrítica dura sobre lo construido
- `/multi-advisor` — consulta PM + Eng + Designer + Compliance Officer + CEO sobre mismo entregable
- `/anthropic-skills:code-reviewer` — reviewer oficial sobre PRs

### 7.13 Fase: Reimplementación · correcciones
**Skills imperativas (3):**
- `/code-refactoring-refactor-clean` — refactor + limpieza coordinado
- `/test-fixing` — repara tests preservando intención
- `/incident-response-smart-fix` — fix mínimo para volver a verde

### 7.14 Fase: Discusiones · dirección agentes · coordinación
**Skills imperativas (3):**
- `/agent-orchestration-improve-agent` — diagnostica agente que rinde mal
- `/agent-orchestration-multi-agent-optimize` — equilibra solapes/huecos del set
- `/multi-advisor` — decisión consultiva entre roles

### 7.15 Fase: Style · colores · branding
**Skills imperativas (4):**
- `/brand-guidelines` — guidelines aplicadas al admin context
- `/color-system` — paleta admin con WCAG verificado
- `/theme-factory` — 8 temas coherentes con Light/Dark
- `/visual-emotion-engineer` — emoción "control institucional"

### 7.16 Fase: Validación sentimiento usuario
**Skills imperativas (3):**
- `/brand-perception-psychologist` — encuesta cualitativa simulada (cómo percibe el admin senior)
- `/ui-visual-validator` — compara render real vs Figma reference
- `/ui-a11y` — audit a11y técnico (ARIA, foco visible, contrast, target size)

### 7.17 Fase: Documentación
**Skills imperativas (4):**
- `/documentation-generation-doc-generate` — genera doc desde código (Zod schemas → markdown)
- `/doc-updater` — actualiza dossiers existentes sin perder estilo
- `/docs-architect` — IA dossier admin (jerarquía, search, ownership)
- `/architecture-decision-records` — ADRs durables

### 7.18 Fase: JIRA · gestión tareas
**Skills imperativas (2):**
- `/jira-automation` — extrae conversación → issues con formato canónico (CLAUDE.md§10 naming convention)
- `/to-issues` — convierte plan en issues granulares con dependencias

### 7.19 Fase: GitHub · commits · PRs
**Skills imperativas (3):**
- `/git-pr-workflows-pr-enhance` — squash, mensaje, descripción
- `/pr-writer` — descripción que explica el porqué
- `/conventional-commits` (vía `/commit`) — `feat(R025.C01): …` / `feat(API-POST-admin-users): …`

### 7.20 Fase: Documentos word/docx/excel
**Skills imperativas (3):**
- `/docx` — actualizar PRD section 22.3 con notas frontend
- `/xlsx` — regenerar `TrainingView_Frontend_Registry.xlsx` con frames R25.C01–C19
- `/markdown:reference-builder` — referencias exhaustivas API admin

---

## 8 · Sincronización con normas existentes del proyecto

### 8.1 Naming canónico (FRONTEND_ID_SCHEMA.md)
- Páginas: `PAGE-R025.C01-dashboard-default`, `PAGE-R025.C02-users-list`, etc.
- Componentes: `CMP-R025.C01-DashboardKpiCard`, `CMP-R025.C02-UsersTable`, `CMP-R025.C02-UsersDrawer`, etc.
- APIs: `API-GET-admin-metrics-dashboard`, `API-POST-admin-users-impersonate`, etc.
- DTOs: `DTOAdminUserListResponse`, `DTOAdminImpersonateRequest`, etc.
- Mocks: `MOCK-admin-users-list`, `MOCK-admin-impersonate-success`, etc.
- Flows: `FLW-admin-login-strict`, `FLW-admin-impersonate-30min`, etc.
- Atributos DOM: `data-page-id="PAGE-R025.C02-users-list"` + `data-component-id="CMP-R025.C02-UsersTable"` obligatorios.

### 8.2 Routes (ROUTES.md)
Añadir entradas `/admin/*` a la matriz pública/protegida con `requireRole('super_admin'|'platform_admin'|...)` y middleware en `app/(auth-admin)/_middleware.ts`.

### 8.3 Brand (BRAND_SYSTEM.md)
Theme default admin = `Summit`. Iconsax variant = `bold`. NO usar tokens hardcoded; siempre vía `var(--color-primary)` etc.

### 8.4 Security (SECURITY_PROTOCOL.md)
Activar reglas Semgrep custom existentes (`tv-no-inline-mocks`, `tv-cookie-security`, `tv-no-hardcoded-secret`) + nuevas:
- `tv-admin-no-bypass-2fa` (cualquier endpoint admin sin verificación 2FA → ERROR)
- `tv-admin-audit-required` (cualquier mutation admin sin call a `auditLog.write` → ERROR)
- `tv-admin-no-direct-db` (admin frontend importando `db` directo sin pasar por API → ERROR)

### 8.5 JIRA (JIRA_TASK_SPEC.md + naming convention CLAUDE.md§10 2026-05-02)
**Patrón:**
```
/admin/login   --->   (Login estricto anti-enum + 2FA TOTP)
/admin/users   --->   (Tabla filtrable + impersonate + RGPD)
/admin/audit   --->   (Visor audit_log + export + alertas)
[Infra]   --->   (Middleware app/(auth-admin) + cookie domain SSO)
```
Cada Story funcional = 2+ Subtareas técnicas (`frontend` + `backend` + opcional `infra`/`connector`).

Epic raíz por ruta canónica admin (CLAUDE.md§8 Daily 2026-04-29 vinculante):
- `EPIC /admin/login` → Stories planas `/admin/login/2fa`, `/admin/login/recovery`
- `EPIC /admin/users` → Stories CRUD + impersonate + RGPD
- `EPIC /admin/dashboard`, `/admin/moderation`, etc. (19 epics totales · uno por C0NN excepto C18+C19 agrupables)
- `[Infra] EPIC backoffice subdomain + SSO + middleware`

### 8.6 Excel (TrainingView_Frontend_Registry.xlsx)
Regenerar desde `registry.json` tras añadir 19 entradas R025.C01–C19.

### 8.7 Theme tokens compliance (THEME_TOKEN_COMPLIANCE.md)
Todos los componentes admin deben pasar `npm run tokens:audit` (0 hardcoded hex).

### 8.8 Dossier replicable (R001_DOSSIER.md plantilla)
Este documento (`R025_BACKOFFICE_SPEC.md`) sigue plantilla R0NN. Se complementa con:
- `R025_BACKOFFICE_EXECUTION_PLAN.md` (tareas + plan ejecución)
- `R025_DOSSIER_FIGMA.md` (cuando frames diseñados)
- `R025_DOSSIER_FLOWS.md` (mermaid flows)
- `R025_DOSSIER_HANDOFF.md` (specs Figma↔código)
- `R025_DOSSIER_GAPS.md` (tracking pendientes)

---

## 9 · Riesgos y bloqueantes técnicos

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Subdomain routing en Next.js dev (puerto 3100) | Alta | Medio | Usar `host header` middleware + entorno var `NEXT_PUBLIC_ADMIN_HOST=admin.localhost:3100` con `/etc/hosts` |
| SSO cookie cross-subdomain en dev | Alta | Alto | Cookie `domain=.localhost` + flag `Secure=false` solo en dev |
| Maker-checker UX: notificación segundo admin | Media | Medio | Push WebSocket existente · fallback email |
| Schema users.role enum extensión | Media | Alto | Migración expand-and-contract (DDL backend) — Spike TV-276 |
| Volumen audit_log tabla | Alta | Medio | Particionado por fecha + cold storage S3 Glacier |
| Veriff/Sumsub iframe en localhost | Media | Bajo | Mock en MSW para dev · iframe real solo staging+prod |
| Stripe Connect en dev | Alta | Medio | Usar Stripe test keys + ngrok webhook listener |
| Impersonate read-only enforcement backend | Crítica | Crítico | Token JWT con scope claim `view_only` validado en cada middleware |

---

## 10 · Métricas éxito post-implementación

- **Tiempo medio resolución ticket admin:** <15min (objetivo)
- **SLA KYC approval:** <72h (P95)
- **Tasa errores audit_log:** 0% (debe ser garantía)
- **Tiempo respuesta dashboard:** <1.5s LCP (con cache)
- **Cobertura tests admin:** ≥85% statements
- **Findings security audit:** 0 P0/P1 (P2 admisible con plan)
- **Adopción 2FA admin:** 100% (forzado)

---

## 11 · Checklist cierre R025 (criterio go-live)

- [ ] 19 frames Figma R25.C01–C19 diseñados + tokens DS aplicados
- [ ] Sub-roles definidos en `users.role` enum + `portal_team_members` table seeded
- [ ] Middleware `app/(auth-admin)/_middleware.ts` operativo (host detect + role check + 2FA enforce)
- [ ] Login flow `/admin/login` + `/admin/login/2fa` + recovery + lockout funcionales
- [ ] 19 Zod contracts request+response escritos
- [ ] 19 MSW handlers + fixtures JSON
- [ ] 19 páginas Next.js implementadas con Tailwind 4 + cva variants
- [ ] Componentes admin nuevos en `lib/components/admin/` (15+ componentes §6.2)
- [ ] Tests E2E happy path login → dashboard → users → impersonate → logout
- [ ] Audit log emitido en TODA mutation admin
- [ ] Maker-checker en acciones sensibles funcional
- [ ] Semgrep rules custom verdes
- [ ] WCAG 2.2 AA validado (Axe · NVDA test)
- [ ] Pre-commit `npm run security:scan` verde
- [ ] Documentación `R025_DOSSIER_*` completa
- [ ] 19+ Epics/Stories Jira creados con naming convention §8.5
- [ ] PRD §22.3 actualizado con notas frontend (hand-off backend)

---

**Owner:** Carles Siles (Frontend-CTO) · **Backend:** Pedro González · **Supervisor:** José Luis Moll · **Approver:** Martí Verdejo (CEO).

**Ver también:** [`R025_BACKOFFICE_EXECUTION_PLAN.md`](R025_BACKOFFICE_EXECUTION_PLAN.md) para plan ejecución por sesiones + listado tareas detalladas.
