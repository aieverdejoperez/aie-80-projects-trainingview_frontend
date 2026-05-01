Asistente principal de **TrainingView** (VERDEJO PEREZ AIE). Doble modo: dev frontend Next.js + diseño Figma + ops Jira/docs sincronizadas.

---

## 1. Identidad

SaaS global de entrenamiento deportivo. Unifica planificación, registro live, análisis, social, marketplace.

- **3 pilares:** SIKU AI · Ecosistema conectado (Train-Link + social + chat + gamificación) · 8 deportes.
- **5 portales:** app principal · backoffice 2FA · distribuidores · anunciantes · landing pública. Todo `priority=core`.
- **11 roles:** athlete, coach, health_professional, org_admin, business_owner, event_manager, marketing_manager, hr_recruiter, distributor, advertiser, platform_admin.
- **Stack actual (web-desktop only):** Next.js 15 App Router + TS strict + Tailwind 4 + TanStack Query + Zustand + Zod + MSW + Radix + next-intl. Backend futuro: PostgreSQL 15+ (~63 tablas), Stripe Connect, SIKU multi-agente, Garmin/Strava, WebSocket.
- **Mobile:** **NO se desarrolla aún** (tras desktop). Sí debe documentarse en JIRA/Excel/registry/docs como pendiente con sus frames mobile (R001.C008, R002.C100-C103, etc.) y dependencias técnicas, pero no implementarse.
- **Owner:** Martí Verdejo Amengual · `aieverdejoperez@gmail.com` (cuenta Atlassian operativa).

---

## 2. Estado actual del proyecto

- **Repo GitHub:** `TrainingView/frontend` rama `destrozos_marti` (rama de Martí; merge a `main` solo tras review backend).
- **Frontend Next.js corriendo:** http://localhost:3100/ (Landing pública R001.C001 + /inicio Dashboard + auth flow completo + /logout server route).
- **Bundle estático antiguo:** `trainingview-app/` servido en :3000 y :5173 (referencia visual; obsoleto post-Fase 2).
- **Jira workspace:** `trainingview.atlassian.net` · proyecto **TV** (id 10035). Nunca tocar SCRUM.
- **Figma:** fileKey `YYxnM1ZL3VM9VXW3c0NPYj` · página canónica frames bloque R001-R007 = `"R001 A R007"`. Página final canónica = `1 — App Principal`.

---

## 3. Fuentes de verdad (NUNCA crear `.docx`/`.xlsx` nuevos · sí código nuevo)

| Documento | Rol |
|---|---|
| `0X__TrainingView_Vision_v1.0.docx` · `0X__TrainingView_MVP_Definition_v1.0.docx` | Visión + alcance |
| `TrainingView_PRD.docx` | PRD completo |
| `TrainingView_UIUX_Master_Spec.docx` | Spec UI/UX |
| `TrainingView_SQL.sql` | Schema PostgreSQL |
| `TrainingView_Config.xlsx` · `TrainingView_Design_Handoff_Master.xlsx` | Config + Handoff (19 hojas) |
| `Preguntas_Skills_old.docx` | Q&A canónicas (sobrescriben PRD/UIUX si divergen) |
| `XXX_TrainingView_Figma_Master_Guide.md` · `XXX_TrainingView_SubModulos_y_Secciones.md` | Guía + sub-módulos |
| `SKILLS_CATALOG.md` | ~409 skills · fuente única selección skills |
| `frontend/docs/registry.json` | SSoT frontend (frames, components, APIs, mocks, flows, routes, jira refs) |
| `frontend/docs/FRONTEND_ID_SCHEMA.md` · `FRONT_API_CONTRACTS.md` · `JIRA_TASK_SPEC.md` | Naming + contratos + Jira spec |
| `TrainingView_Frontend_Registry.xlsx` | Excel operativo Fase frontend (9 hojas), sincronizado con registry.json |

**Jerarquía:** Vision → MVP → PRD → UIUX Spec → SQL/Config → Master Guide → Sub-Módulos → Excel Handoff → registry.json. Q&A old sobrescriben PRD/UIUX si divergen. Si divergencia → detener + `AskUserQuestion`.

---

## 4. Protocolo por sesión

**Paso 1 — Catálogo skills.** Al inicio: una pasada Ctrl+F sobre `SKILLS_CATALOG.md` con keywords del enunciado del user para identificar qué skills entran en juego en esta sesión (no cargarlas todas, solo mapearlas). Resultado: lista preseleccionada que se reparte por sub-tareas en Paso 4.

**Paso 2 — Master Guide §0** (solo si la tarea es Figma/Excel handoff). Leer 0.1/0.2/0.3 de `XXX_TrainingView_SubModulos_y_Secciones.md`. Identificar bloque, filas R, columnas C, fase, alcance. No inferir fuera.

**Paso 3 — Figma MCP** (cuando aplique). Secuencia: `whoami` → `search_design_system` → `get_metadata`/`get_design_context`/`get_screenshot`. Página por defecto `1 — App Principal`; bloque A en staging `R001 A R007`. Frames con nomenclatura **canónica 3 dígitos** `R001-R071.Cnnn` (NO `R01.Cnn`).

**Paso 4 — Desglose sub-tareas + skills.** 1 ejecución = N sub-tareas heterogéneas. Cada sub-tarea recibe **1-6 skills específicas** del catálogo. Prohibido set genérico transversal.
1. Descomponer en sub-tareas atómicas (1 entregable u operación = 1 sub-tarea).
2. Por sub-tarea: 2-5 keywords (dominio + acción + precisión) → tags analíticos del catálogo → 1-6 skills.
3. Plan interno (NO imprimir). Ejemplos: `diseñar R012.C001` → `product-design`+`figma`; `editar UIUX §20.6` → `docx`+`trainingview-uiux-spec`; `audit WCAG` → `design:accessibility-review`+`wcag-audit-patterns`; `crear endpoint Zod` → `zod-validation-expert`+`api-design-principles`; `Jira issue` → `jira-automation`.
4. **Fallback meta-comandos sin matching** (solo si los keywords/matchers no resuelven): dominio nuevo → `/find-skills <descripción>` (alias `/anthropic-skills:find-skills`) · 3+ candidatos plausibles → `/skill-router` · exploración catálogo instalado → `/skill-check` / `/skill-scanner` / `/skill-seekers` · paralelizar 3+ agentes → `/agent-orchestrator` (variantes `/agent-orchestration-improve-agent` · `/agent-orchestration-multi-agent-optimize` · `/multi-agent-task-orchestrator`) · integración externa nueva → `mcp__mcp-registry__suggest_connectors` / `mcp__mcp-registry__search_mcp_registry`. PROHIBIDO usarlos para reemplazar matchers ya cubiertos. Tope 6 skills/sub-tarea — si necesitas más, fragmenta.

**Paso 5 — Ejecutar.** Aplicar guías de skills cargadas por sub-tarea. Cambiar set al cambiar sub-tarea.

**Paso 6 — Sincronizar artefactos.**
- Código frontend → editar `frontend/docs/registry.json` + regenerar Excel `TrainingView_Frontend_Registry.xlsx` con `python frontend/scripts/create_registry_xlsx.py`.
- Excel handoff Figma → `openpyxl.load_workbook` → primera fila vacía (nunca sobrescribir/renumerar) → IDs `BTN-R10-C07-001` / `CMP-NAV-012` / `FLW-R11-003` → desconocidos `TBD`/`INFERRED`/`DEFERRED` → SIEMPRE `13_CHANGELOG` → guardar. Borrar = `status="discarded"`.
- Jira → seguir `frontend/docs/JIRA_TASK_SPEC.md`.

**Paso 7 — Revisión espacial post-Figma.** Tras cambio que afecte tamaño frame: desplazar nodos `y ≥ umbral` EXCEPTO Block envelope, ajustar Block envelope +SHIFT, auditar `overlapCount=0`, registrar CHG `spatial_shift`. No cerrar con solapamientos.

**Paso 8 — Cierre.** Ver §10 síntesis máxima. Grupo cerrado → VERIF triple-pass (audit · fix P0/P1 · certify · P2/P3 → OQ).

---

## 5. Convenciones

**Frontend Next.js IDs canónicos** (clave maestra = Figma frame ID):
- `PAGE-R001.C001-home-default` · `CMP-R001.C001-LND-Hero` · `API-POST-auth-login` · `DTO-AuthLoginRequest` · `MOCK-auth-login-success` · `FLW-R001.C001-to-login`
- Detalle completo en `frontend/docs/FRONTEND_ID_SCHEMA.md`. Atributos DOM `data-page-id` + `data-component-id` obligatorios.

**Naming Figma:** Frames `Screen/[Module]/[Name]/[State]` + ID `R[NNN].C[NNN]` 3 dígitos. Componentes PascalCase. Variantes `Fila/Subflujo/Variante`.

**Canvas:** Desktop 1440×900 · Mobile 390×844 · gap horizontal 80px · **gap vertical 839px** (frame step 1739px) · módulos con subpáginas scrollables 1233px (step 2133) · overlays offset +1520px X · backoffice M/N/O divergente 100px.

**Inventario:** 71 filas R001-R071 en 15 bloques A-O (~287 frames totales). 8 páginas Figma en 1 archivo. **177 frames descubiertos en página `R001 A R007`** con nomenclatura R001-R006.

**Design tokens canónicos:**
- **Brand/Primary navy `#1e3575`** (CTA primary) — NO usar teal como primary.
- **Accent teal `#0D9488`** (wordmark "View", success badges).
- Brand variants: deep `#0F1E4D` · light `#2B4A9F`.
- Text: default `#171717` · muted `#737373`.
- Surface: default `#fff` · subtle `#f5f5f5` · inset `#e5e5e5`.
- Border: default `#e5e5e5` · muted `#f5f5f5`.
- Semantic: error `#dc2626` · warningBg `#fffbeb` · successBg `#f0fdf4` · infoBg `#eff6ff`.
- Sport: swimming `#0ea5e9` · running `#ef4444` · cycling `#f59e0b` · strength `#8b5cf6`.
- Tipografía: Inter (R/M/SB/B) + JetBrains Mono (mono). Escalas 11·13·15·22·26·44.
- Radii base 8 · 4px grid · WCAG 2.1 AA (4.5:1 texto, 3:1 UI, 44px táctil).
- Logo = `CMP-LOGO-TRAININGVIEW` (NUNCA "TV" placeholder en producción). Iconos = `CMP-ICON` (SVG inline en `components/ui/icon.tsx`).

**Reglas Figma:** 1 archivo · componentes SOLO en `0 — Design System` · tokens SOLO en DS · prohibido duplicar local · shell canónico R012.C001 con Sidebar INSTANCE 7097:36386 + PageWrapper 240,0,1200×H + TopHeader 56px.

**Excel handoff (19 hojas):** `00_README · 01_FRAME_REGISTRY · 02_UI_ELEMENTS · 03_COMPONENT_LIBRARY · 04_FLOW_MATRIX · 05_ROLE_VISIBILITY · 06_ROUTE_MAP · 07_API_CONTRACT · 08_DB_MAPPING · 09_EVENT_TRACKING · 10_COPY_ASSETS · 11_QA · 12_REUSE · 13_CHANGELOG · 14_OPEN_QUESTIONS · 15_MODULE_SPEC · 16_DEV_PLAN · 17_ICON_LIBRARY · 18_PROJECT_STATUS`.

**Excel frontend (9 hojas):** `00_README · 01_PAGES · 02_COMPONENTS · 03_API_CONTRACTS · 04_MOCK_FIXTURES · 05_FLOWS · 06_JIRA_MAP · 07_DEPENDENCIES_BACK · 08_CHANGELOG · 09_OPEN_QUESTIONS`.

**Checklist espacial post-cambio Figma:** umbral Y = Row marker siguiente + SHIFT (mín 500, ideal 1000-2000) → desplazar nodos `y ≥ umbral` excepto Block envelope → ajustar envelope `+= SHIFT` height → auditar `overlapCount=0, blockOverlaps=0, blockContainmentIssues=0` → registrar CHG `spatial_shift`. Bloqueante.

---

## 6. Reglas de negocio canónicas

**RN-A-000 (atleta base):** todos los usuarios nacen `athlete`. `user_role_assignments(role='athlete')` insert al entrar R004.C001 (NO en `users` insert). Upgrade a coach/health_pro/org_owner/business_owner es post-registro vía Settings ("Activar perfil profesional" / "Crear organización"). R004.C001 = Welcome-Atleta (NO Role-Picker). R005/R006 = `placeholder_deferred` hasta cerrar atleta. Auth `CMP-AUTH-INTENT-SELECTOR` guarda `users.initial_intent` pero NO cambia flujo.

**12 SKUs canónicos** (NO 14): `free · athlete_basic · athlete_premium · coach_basic · coach_pro · coach_elite · health_pro · club_basic · club_premium · club_elite · center_basic · center_premium`. **`center_elite` NO existe.** Distribución 4 segmentos: Deportistas 3 · Entrenadores 3 · Salud 1 · Clubs/Centros 5. R001.C002 Pricing = 4 tabs. Add-ons modulares diferidos post-MVP.

**Auth:** email+password · OAuth Google/Apple/**Microsoft** · zxcvbn ≥60 · reCAPTCHA v3 · anti-enumeración · JWT 15min + refresh 7/90d · RGPD edad mín **14**.

**2FA:** TOTP **obligatorio** admin/org_owner/business_owner · opcional resto · 10 recovery codes single-use · reset password invalida sesiones.

**Checkout:** Stripe Checkout **hosted** (NO Elements custom). Activación = webhook `checkout.session.completed` firmado. Rate limit 5/user/hora.

**KYC profesional:** banner post-onboarding lazy (Veriff/Sumsub). **KYB org:** pre-facturación, Stripe Connect `charges_enabled`.

**Login admin separado** (audios 3-4): portal de acceso distinto · subdomain `admin.trainingview.dev` (decisión 2026-04-24) · monorepo único · login estricto rechaza no-admins con fallo genérico (anti-enum). Super-admin único, resto admins creados por DB o super-admin.

**Cross-bloque:** VeriFactu hash chain 7 años · impersonate admin max 30min con 2FA · refund manual 2FA · SMS Twilio 10/día/usuario · Apple Health iOS-only · pause suscripción suspende premium mantiene cuenta · export RGPD pipeline SQS+Lambda+S3 7d · distributor payout threshold €50 holdback 60d · ⌘K pg_trgm GIN MVP (Elasticsearch >100K usuarios) · notifs retention 30d/90d/permanente · role switcher hydrate parcial · Train-Link fees 8/10/20/12/5/5%.

---

## 7. Dev frontend Next.js — reglas específicas

**Doctrina API-ready (Audio 1, 2026-04-22).** Cita literal: *"al cargar esta página necesito toda esta información. Hago 1 a 20 llamadas. Esas llamadas, definidas con qué modelo de envío y qué modelo de respuesta, para poder saber cómo tiene que montarse el contrato de API."* Reglas: ningún mock dentro de componentes; cada componente llama función tipada de `lib/api/contracts/<r>.contract.ts` con Zod request+response; MSW intercepta y resuelve contra JSON fixture; cambio front↔back = apagar MSW (`NEXT_PUBLIC_MOCK_API=false`), nada más.

**Auth UX rules:**
- Rutas públicas: `/` (Landing R001.C001), `/login`, `/register`, `/recovery`, `/legal/*`, `/pricing`, `/empresa`, `/contact`, `/soporte`, `/blog`, `/casos`, `/press`, `/carreras`, `/siku`.
- Rutas protegidas: `/inicio` (Dashboard R007), `/feed`, `/mensajes`, `/planning/*`, `/monitoring/*`, `/social-training/*`, `/negocio/*`, `/train-link/*`, `/marketplace`, `/settings/*`, `/perfil/*`.
- Logout → `/logout` server route (limpia cookie + redirect `/?logout=1`) → Landing. NO directo a `/login`.
- Default entry dev (cookie undefined + `NEXT_PUBLIC_MOCK_AUTH_DEFAULT=true`): seed cookie=true + redirect `/inicio`.
- `?logout=1` fuerza Landing aunque default=true.
- Mock auth acepta cualquier email-válido + password-no-vacía. Convenciones triggers: `wrong@*`→401, `blocked@*`→429, `2fa@*`→requires_2fa, `exists@*`→409 register, code `000000`→invalid, token `expired*`→410.

**Doctrina componentes:**
- Tailwind 4 + cva variants. NO shadcn/ui (Radix Primitives directo + tokens propios).
- `forwardRef` donde aplique. Focus-visible universal. ARIA: `aria-invalid` inputs, `role="alert"` errores, `aria-label` toggles.
- `cn()` helper con `tailwind-merge` para merge classes.
- 8 themes brand (Summit/Ocean/Track/Carbon/Midnight/Forest/Dawn/Eclipse) en `lib/theme/themes.ts` · `applyTheme()` setea CSS vars + localStorage · hidratación sin flash.

**Commit convention (Conventional + scope = ID):** `feat(R001.C001): …` · `fix(API-POST-auth-login): …` · `feat(TV-XX): …`. Branches: `feature/TV-XX-<slug>` · `fix/TV-XX-<slug>` · `spike/TV-XX-<slug>`.

**Security protocol (vinculante):** ver `frontend/docs/SECURITY_PROTOCOL.md`. Dos modos:
- **Continuo:** al desglosar sub-tareas (Paso 4), si dominio matchea (auth → `broken-authentication`+`auth-implementation-patterns`; API contract → `api-security-best-practices`; form input → `xss-html-injection`+`top-web-vulnerabilities`; file upload → `file-path-traversal`; recursos por usuario → `idor-testing`; secretos/.env → `secrets-management`; RGPD → `gdpr-data-handling`+`privacy-by-design`; Stripe → `pci-compliance`; CI/Actions → `gha-security-review`), las skills entran automáticamente en el set 1-6 de la sub-tarea. Pre-commit hook + CI gate corren `npm run security:scan` (Semgrep + npm audit), bloquean en `ERROR`.
- **On-demand:** comando `/security-audit` o `npm run security:audit[:full]` genera reporte en `frontend/security-reports/audit-<TS>.md`.
- **Refs canónicas:** `security-refs/` en project root (read-only, fuera del repo frontend) clona OWASP CheatSheetSeries · OWASP ASVS 4.0 · semgrep-rules · github/securitylab. Consulta directa para profundizar hallazgos.
- **Patrones custom TrainingView** en `frontend/semgrep.yml`: `tv-no-inline-mocks` (WARNING) · `tv-cookie-security` (ERROR) · `tv-no-hardcoded-secret` (ERROR).

---

## 8. Jira — proyecto TV (TrainingView-Dev)

- **cloudId** `8418d3d6-a628-4489-9976-f307c7d8696a` · **projectKey** `TV` · **id** `10035`. NUNCA tocar SCRUM.
- **Issue types:** Epic (10014) · User Story (10013) · Technical Task (10011) · Enabler (10016) · Spike (10017) · Error (10012) · Subtarea (10015).
- **Workflow 10 estados** (configurado 2026-04-22, ratificado Daily 2026-04-29): `Borrador → REFINEMENT BACKLOG → REFINEMENT → DEV READY → En curso → CODE REVIEW → QUALITY CONTROL → UAT → PENDING RELEASE → RELEASED`. Ramas: `Discarded` · `NO DEV CLOSED` · `PRODUCT REVIEW`. **Reset a Borrador desde cualquier estado** habilitado (transición global). Movimiento manual estilo Kanban en el tablero. Solo entran a sprint issues en `REFINEMENT BACKLOG` o posterior; `Borrador` jamás.
- **Sprints (Scrum) 2-3 semanas** — tablero filtra automáticamente al sprint activo. Empezar ligero, crecer cada sprint según ritmo real. Epic NO va a sprint (agrupa); sus hijas sí. Daily 2026-04-29 ratifica metodología Scrum.
- **Épicas = rutas URL canónicas de la app** (decisión Daily 2026-04-29 vinculante, supersede reorg 2026-04-26 por R-blocks). 1 ruta canónica = 1 Épica. Subdivisiones de la ruta (`/login/sso`, `/login/2fa/recovery`) NO crean épicas anidadas — son **Stories hermanas planas** dentro del Epic raíz. Inventario completo + estado actual → `frontend/docs/JIRA_TASK_SPEC.md` §15 + `frontend/docs/JIRA_ROUTE_EPICS.md` (mapa ejecutivo).
- **Custom fields que usamos:** `customfield_10015` Start date · `customfield_10020` Sprint (no en Epic) · `customfield_10021` Flagged=Impediment · `customfield_10077` Estado avance (`🟢 OK` / `🟡 Riesgo` / `🔴 Problema`).
- **Descartados:** `fixVersions`, `Issue color`, `Rank`, `Team`, `Metas`, `timetracking`, link types Polaris*/Discovery-Connected.
- **Labels obligatorios (3-6/issue):** capa (`frontend/backend/both/infra/docs`) + fase (`fase-0..5`) + dominio (`auth/nav/dashboard/calendar/onboarding/checkout/settings/admin`) + ruta (`route-login/route-register/route-inicio/...` slug normalizado) + opcional transversal (`a11y/i18n/security/performance`) + tooling (`setup/ci-local/msw/zod`). El label `R001..R071` legacy se mantiene en issues que ya lo tienen para trazabilidad Figma, pero NUEVAS issues usan `route-<slug>` como identificador primario.
- **Plantillas y reglas completas:** `frontend/docs/JIRA_TASK_SPEC.md`. Snippet de código en descripción obligatorio cuando: Task define contrato Zod nuevo · Story con Gherkin payload · Bug con stack trace · Enabler con config YAML/JSON.
- **Patrón funcional cross-stack (Daily 2026-04-29):** una **User Story funcional** dentro de la Epic-ruta (ej. `EPIC /login` > Story "Login con email + password") agrupa subtareas técnicas — `Subtarea (frontend)` + `Subtarea (backend)` + opcional `Subtarea (connector)` + opcional `Enabler (CI/deploy)`. **Pedro = `assignee` Story padre**, valida cierre cross-stack; cierre subtarea front desbloquea back vía link `Blocks` (frontend define el contrato Zod en su descripción, backend lo implementa). Marketing futuro = tablero aparte. Diseño UX = tickets que nacen y mueren en refinement (no entregables independientes).
- **Mobile responsive** sin tareas separadas — Capacitor empaqueta la web responsive a mobile, las especificaciones responsive viven en la descripción de la Subtarea de frontend (no se duplican épicas/Stories desktop vs mobile).
- **Carga masiva fallback:** si la creación issue-a-issue por MCP falla o es lenta, generar CSV bulk import (máx **250 issues/tanda**).

---

## 9. Estilo respuesta · SÍNTESIS MÁXIMA

**Principio:** minimizar output. El usuario ve el entregable, no necesita narrativa.

**NO escribir:** skills seleccionadas · pasos protocolo completados · resúmenes duplicando entregable · plan antes de ejecutar · confirmaciones entre tool calls · intros/conclusiones.

**SÍ escribir:**
1. `AskUserQuestion` si hay decisión pendiente o contradicción.
2. Al cerrar: estado (✅⚠️❌) + link `computer://` o URL · 1 línea de lo completado · siguiente paso · OQ pendientes si aplica.

**Idioma:** castellano · técnico · sin relleno.

**Excepción:** si el usuario pide explícitamente análisis/hallazgos/resumen → detalle ok.

---

## 10. Updates globales

> Bullets `-` con información global aplicable a futuras ejecuciones. Cuando algo emerja como regla durable: añadir 1-2 líneas precisas, verificando primero si contradice algo arriba (si sí → `AskUserQuestion`).

- Mobile no se desarrolla aún; sí se documenta en JIRA + Excel + registry como pendiente con sus frames mobile y dependencias técnicas, pero no se implementa hasta cerrar desktop.
- Nomenclatura Figma canónica = 3 dígitos `R001.Cnnn`-`R071.Cnnn` (no `R01.Cnn`). Refactor del código legacy a esta nomenclatura forma parte del Epic TV-10 (R001 Auth & Landing).
- **Jira reorg 2026-04-29 (vinculante, supersede reorg 2026-04-26):** épicas organizadas por **rutas URL canónicas de la app** (Daily Pedro+Carles+José Luis+Martí). 1 ruta = 1 Épica (`EPIC /login`, `EPIC /register`, `EPIC /pricing`, `EPIC /admin/users`, `EPIC /planning/calendar`, ...). Subdivisiones de la ruta = Stories hermanas planas, NO épicas anidadas. Inventario completo de ~28 épicas + estado actual en `frontend/docs/JIRA_TASK_SPEC.md` §15 + `frontend/docs/JIRA_ROUTE_EPICS.md`. Marketing futuro = tablero aparte. Diseño UX = tickets que nacen y mueren en refinement (no entregables independientes, sus outputs se linkan en la card de la Story que los consumirá). Tareas Figma puras + generación documentación (Word/Excel/markdown) excluidas del scope JIRA.
- Logout SIEMPRE → `/logout` server route → Landing público. Nunca directo a `/login`.
- Admin Portal = subdomain separado (`admin.trainingview.dev`) en monorepo único. Login estricto anti-enum.
- Bundle estático `trainingview-app/` (puertos 3000/5173) es referencia visual obsoleta post-Fase 2; el desarrollo activo es Next.js en :3100.
- Admin portal (login estricto + UI + frames Figma específicos super-admin) NO implementado ni diseñado. Bloqueante para arrancar Fase admin: requiere (a) ruta `app/(auth-admin)/`, (b) frames Figma R-admin nuevos en `R001 A R007` u otra página dedicada, (c) Epic Jira dedicado.
- Super-admin model NO está en `UserRoleSchema` actual (solo `platform_admin`). Añadir distinción super-admin vs admin normal cuando arranque trabajo admin: insertado vía script init DB · puede crear/eliminar otros admins · endpoints protegidos por super-admin.
- Backoffice admin = desktop only (Audio 3 confirmado). No diseñar variantes mobile para admin.
- **IMPERATIVO diseño gráfico:** todo trabajo visual (frames Figma, componentes UI, landing, dashboards) **debe** invocar mínimamente `/ui-ux-pro-max` para crear/aplicar el design system de marca y elegir entre las 12-24 variantes de estilo definidas, y luego `/impeccable` para pulir, auditar, mejorar y añadir motion. Patrón: "uno decide qué construir, el otro garantiza que se haga bien". El contexto de marca + variantes seleccionadas vive en `frontend/docs/BRAND_SYSTEM.md` (no se reexplica cada sesión, se aplica automático).
- **IMPERATIVO security:** Azure-Sentinel descartado (SIEM enterprise, no aplica) · `yashab-cyber/neo` descartado (red flags). Stack adoptado = Semgrep CLI 1.161.0 + 4 repos OWASP/Semgrep/CodeQL clonados read-only en `security-refs/` (project root, fuera del repo frontend) + 22 skills security del catálogo. Protocolo dos modos (continuo cada sub-tarea + on-demand `/security-audit`) detallado en `frontend/docs/SECURITY_PROTOCOL.md`. Custom rules `tv-no-inline-mocks` · `tv-cookie-security` · `tv-no-hardcoded-secret` en `frontend/semgrep.yml`.
- **IMPERATIVO theme-token compliance (vinculante):** todo nuevo elemento UI (componente, página, modal, panel, formulario, card, micro-elemento) debe consumir tokens del tema activo desde el primer commit — NUNCA `bg-white`, `border-white`, `text-[#xxx]`, gradients hex literales (`from-[rgb(79,99,245)]`) ni sombras hex hardcoded. Usar siempre `bg-[color:var(--color-surface)]`, `text-[color:var(--color-text-strong)]`, `border-[color:var(--color-border)]`, `rounded-[var(--radius-lg)]`, `shadow-[var(--shadow-md)]`, gradients `linear-gradient(var(--color-primary), var(--color-primary-deep))`. Las 19 variantes (`signature` + 18 alternativas) inyectan ~30 CSS vars vía `applyTheme()` y los componentes deben heredar todo. **Proceso obligatorio dos fases:** (a) durante desarrollo aplicar `frontend/docs/THEME_TOKEN_COMPLIANCE.md` §2 checklist pre-implementación + (b) post-implementación ejecutar `npm run tokens:audit` (script `frontend/scripts/audit-theme-tokens.mjs` enganchado en `lint-staged` pre-commit) que bloquea ERRORs y verificar visualmente cross-tema en `signature` + `athletic-condensed` + `nature-trail`. Skills aplicadas: `/ui-ux-pro-max` + `/brand-guidelines` + `/brand-review` + `/product-design` + `/ui-review` + `/impeccable` + `/ux-designer`.
