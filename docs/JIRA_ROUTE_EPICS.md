# JIRA Route Epics — Mapa ejecutivo

**Status:** vinculante a partir de Daily 2026-04-29. Reset JIRA from-scratch ejecutado 2026-04-30. Sync profundo 2026-05-01 incorpora avance R011 Calendar + R011.C002 Activities Catalog + R013 Seasons Editor.
**Fuente:** `JIRA_TASK_SPEC.md` §15 + `ROUTES.md` + Daily transcript 2026-04-29.
**Audiencia:** cualquier dev nuevo (front o back) debe poder leer este archivo y saber **qué épicas existen, qué se ha hecho, qué queda, qué está bloqueado por qué, y por dónde continuar**.

**Estado tablero TV (snapshot 2026-05-01 post-sync):**
- Epics: 38 (TV-91 a TV-128) · todos en `Borrador` (sin cambios estructura)
- Stories: 67 base + 4 nuevas sync 2026-05-01 → **TV-322** (Editor R013 Seasons) + **TV-325** (Catálogo actividades R011.C002) + **TV-326** (Biblioteca personal 4 tabs R011.C020) + **TV-327** (ReorderablePanel reusable component)
- Subtareas: 123 base + 6 nuevas (TV-323/324 Seasons FE+BE · TV-328 Catálogo FE · TV-329/330 Library FE+BE · TV-331 ReorderablePanel FE)
- Spikes: 1 (TV-276 super-admin model)
- Enablers: 3 (TV-319..TV-321 Testing Infra)
- Blocks links: 17 (cadena roadmap visible)
- **Avance frontend desbloqueado 2026-05-01:** R011.C001 Calendar implementado fase-4 (drag&drop + modal 2-step + 5 panels reordenables) · R011.C002 Activities Catalog implementado fase-4 (70 actividades · 5 categorías · search) · R013.C001 Seasons Editor implementado fase-4 (commit 288ce06).

---

## 1. Principios estructurales

1. **1 ruta URL canónica = 1 Épica** (`EPIC /login`, `EPIC /pricing`, `EPIC /admin/users`).
2. **Subdivisiones de la ruta = Stories hermanas planas** dentro del Epic raíz, NO épicas anidadas.
3. **Épicas no-ruta** solo para infraestructura sin URL (`EPIC Setup Frontend & Infra`, `EPIC Theme System`).
4. **Stories funcionales** dentro del Epic agrupan casos de uso completos (ej. "Iniciar sesión con email+password").
5. **Subtareas técnicas mínimo 2** por Story cross-stack: `frontend` + `backend`. Opcional `connector`/`infra`. Pedro = `assignee` Story padre.
6. **Mobile responsive** sin Stories separadas — la spec va en la Subtarea frontend.
7. **Diseño UX** vive en refinement (no genera Stories independientes).
8. **Marketing futuro** = tablero aparte (no en TV).
9. **Workflow:** `Borrador → REFINEMENT BACKLOG → REFINEMENT → DEV READY → En curso → CODE REVIEW → QUALITY CONTROL → UAT → PENDING RELEASE → RELEASED`. Reset a Borrador desde cualquier estado permitido.
10. **Sprints Scrum 2-3 semanas.** Tablero filtra al sprint activo. Epic NO va a sprint; sus hijas sí.

---

## 2. Inventario completo de épicas (38)

**Convención tabla:** `Stories` = lista TV-keys de Stories hijas. `Estado` = ✅ done · 🚧 partial · ⏳ pending · 💤 deferred. `Children TV` = rango aproximado de TV-keys hijos (Stories + Subtareas + Spike + Enabler).

### 2.1 Públicas — Landing & Auth (16 épicas)

| TV-key | Epic | Ruta | Estado | Stories | Notas |
|---|---|---|---|---|---|
| **TV-91** | EPIC / Landing pública | `/` | ✅ | TV-129 | R001.C001 redesign signature: Hero + SocialProof + Features + SportsStrip + Audiences + Testimonials + FinalCTA + Footer + CookieBanner. Logo `CMP-LOGO-TRAININGVIEW`. |
| **TV-92** | EPIC /login | `/login` + `/login/magic-link` + `/login/2fa` + `/login/2fa/recovery` (⏳) + `/login/sso` | 🚧 | TV-130, TV-131, TV-132, TV-133, TV-134 | Split-screen R002.C001 ✅ · Magic-link R01.C03 ✅ · 2FA R01.C04 ✅ · 2FA recovery page ⏳ pending · SSO callback R002.C010 ✅. Backend pendiente todos los endpoints. |
| **TV-93** | EPIC /register | `/register` + `/register/verify` + `/register/welcome` + `/register/sso` | 🚧 | TV-135, TV-136, TV-137, TV-138, TV-139 | Wizard 3 pasos R002.C006/C007/C008 ✅ · SSO callback R002.C009 ✅ · `/register/form` 301 ✅. RGPD edad ≥14 + reCAPTCHA v3 + cookie httpOnly compliance ⏳ pending. |
| **TV-94** | EPIC /recovery | `/recovery` + `/recovery/confirm` | ✅ | TV-140, TV-141 | R01.C16 + R01.C17 frontend ✅. Backend ⏳ pending. Anti-enum mensaje genérico. |
| **TV-95** | EPIC /logout | `/logout` (server route) | ✅ | TV-142 | Limpia cookie HttpOnly + redirect `/?logout=1` → Landing. NUNCA directo a `/login`. |
| **TV-96** | EPIC /pricing | `/pricing` | ✅ | TV-143 | R001.C002 réplica fiel Figma 4 segmentos · 12 SKUs · `?segment=` URL state. API plans deferred backend. |
| **TV-97** | EPIC /features | `/features` | ✅ | TV-144 | R001.C003 réplica fiel Figma 8454:14. 6 feature blocks alternados. FE only (estática). |
| **TV-98** | EPIC /faq | `/faq` | ✅ | TV-145 | R001.C004. 12 FAQ + 7 chips + search debounce. KB API deferred backend. |
| **TV-99** | EPIC /contact | `/contact` | 🚧 | TV-146 | R001.C005 form 8 fields + 5 channels ✅. API POST /public/contact ⏳ pending. |
| **TV-100** | EPIC /soporte | `/soporte` (alias `/help` 301) | ✅ | TV-147 | R001.C018 HelpHub + 6 categorías. KB API deferred backend. |
| **TV-101** | EPIC /blog | `/blog` + `/blog/[slug]` | ✅ | TV-148, TV-149 | R001.C019 hub + R001.C020 article ✅. CMS API deferred. |
| **TV-102** | EPIC /casos | `/casos` | ✅ | TV-150 | R001.C021. Casos hardcoded. FE only. |
| **TV-103** | EPIC /press | `/press` | ✅ | TV-151 | R001.C022. Press kit. FE only. |
| **TV-104** | EPIC /empresa | `/empresa` + `/empresa/carreras` + `/empresa/carreras/[slug]` | ✅ | TV-152, TV-153, TV-154 | R001.C015/C016/C017. 8 jobs hardcoded. Apply CTA mailto. ATS API deferred. |
| **TV-105** | EPIC /legal | `/legal/{privacy,terms,cookies,notice}` | ✅ | TV-155, TV-156, TV-157, TV-158 | R001.C024-C027. 4 páginas estáticas FE only. |
| **TV-106** | EPIC /siku | `/siku` | ⏳ | TV-232 | Landing pública SIKU AI multi-agente. Pendiente diseño + implementación. |

### 2.2 Protegidas — App (15 épicas)

| TV-key | Epic | Ruta | Estado | Stories | Notas |
|---|---|---|---|---|---|
| **TV-107** | EPIC /inicio | `/inicio` | 🚧 | TV-159 | R007 skeleton FE ✅. APIs reales ⏳: `users/me` + 4 StatCards endpoints. |
| **TV-108** | EPIC /onboarding | `/onboarding` + `/onboarding/{perfil,deportes,objetivo,equipo}` | ⏳ | TV-233, TV-234, TV-235, TV-236, TV-237 | 5 Stories pendientes. R004 frames. RN-A-000 disclaimer. Skip + banner. |
| **TV-109** | EPIC /admin/users | `/admin/users` (subdomain admin) | ⏳ priority | TV-239, TV-240, TV-241, TV-242, TV-243 | **Roadmap step 2.** CRUD + roles + impersonate (max 30min con 2FA) + delete. Bloqueada por: TV-238 admin login. |
| **TV-110** | EPIC /planning (calendar + actividades + temporadas + biblioteca + sesiones + performance + mi-equipo + mis-coaches) | `/planning/calendario` (canónica · alias `/planning/calendar` legacy) + `/planning/actividades` + `/planning/temporadas` + `/planning/biblioteca` + `/planning/sesiones` + `/planning/performance` + `/planning/mi-equipo` + `/planning/mis-coaches` | 🚧 frontend ✅ priority backend | TV-244, TV-245, TV-246, TV-247, **TV-322** (Editor R013 Periodización Seasons), **TV-325** (Catálogo actividades R011.C002), **TV-326** (Biblioteca personal 4 tabs R011.C020), **TV-327** (ReorderablePanel reusable) | **Roadmap step 4 — frontend completo 2026-05-01.** Implementadas 9 sub-rutas. Modal 2-step (browse 8 deportes + 6 píldoras salud + biblioteca personal con tabs → form). Reorderable-panels con grip handle + persist localStorage. race-countdown DESCARTADO. Backend deferred: 4 contratos Zod planning + 1 contrato library. R013 seasons contract Zod ✅ definido. |
| **TV-111** | EPIC /planning/activity | `/planning/activity/{swimming,cycling,running,strength,triathlon,trail,football,basketball}` | ⏳ | TV-248, TV-249, TV-250, TV-251, TV-252, TV-253, TV-254, TV-255 | **Roadmap step 5.** 8 deportes, 1 Story por deporte. Cada uno con FE + BE subtask especializada. |
| **TV-112** | EPIC /siku/generator | `/siku/generator/{swimming,cycling,...}` + `/siku/generator/edit` + `/siku/history` | ⏳ | TV-256, TV-257, TV-258, TV-259 | **Roadmap step 6 (último).** Generación individualizada SIKU AI · ajustar override · histórico. |
| **TV-113** | EPIC /feed | `/feed` | 💤 | — | Social feed (R013). Stories deferred — no precargar hasta sprint. |
| **TV-114** | EPIC /mensajes | `/mensajes` | 💤 | — | Chat WebSocket (R014). |
| **TV-115** | EPIC /monitoring | `/monitoring/*` | 💤 | — | Live monitoring + análisis (R010). |
| **TV-116** | EPIC /social-training | `/social-training/*` | 💤 | — | Grupos + retos (R013). |
| **TV-117** | EPIC /negocio | `/negocio/*` | 💤 | — | Backoffice business_owner (R015-R017). |
| **TV-118** | EPIC /train-link | `/train-link/*` | 💤 | — | Marketplace conexiones (R018). Fees 8/10/20/12/5/5%. |
| **TV-119** | EPIC /marketplace | `/marketplace` | 💤 | — | Marketplace productos (R019). |
| **TV-120** | EPIC /settings | `/settings/*` | 💤 | — | Settings + activación perfil profesional (RN-A-000). |
| **TV-121** | EPIC /perfil | `/perfil/*` | 💤 | — | Perfil público usuario (R021). |

### 2.3 Admin Portal — subdomain `admin.trainingview.dev` (1 épica)

| TV-key | Epic | Ruta | Estado | Stories | Notas |
|---|---|---|---|---|---|
| **TV-122** | EPIC /admin/login | `/admin/login` | ⏳ priority | TV-238 + Spike TV-276 | **Bloquea TV-109 admin/users.** Login estricto anti-enum + super-admin via DB seed. Spike TV-276 = "super-admin model en UserRoleSchema + DB seed script" timebox 2 días. |

### 2.4 Infraestructura — sin ruta URL (6 épicas)

| TV-key | Epic | Estado | Stories | Children clave | Notas |
|---|---|---|---|---|---|
| **TV-123** | EPIC Setup Frontend & Infra | ✅ | TV-160 | TV-216..TV-220 (5 Subtareas) | Scaffold Next.js + Husky + commitlint + lint-staged + middleware mock auth + cookie httpOnly + i18n next-intl + ESLint custom rules + registry-validate + GitHub Actions CI gate. |
| **TV-124** | EPIC Theme System & Design Tokens | ✅ | TV-161 | TV-221, TV-222 | 19 variantes brand (signature + 18) + applyTheme() + 30 CSS vars + tokens audit script + lint-staged hook. |
| **TV-125** | EPIC App Shell & Navigation | ✅ | TV-162 | TV-223, TV-224 | R06 Sidebar + Header + Cmd+K + 4 overlays (CommandPalette · NotifPanel · AvatarMenu · ThemePicker). Usado por todas las protegidas. |
| **TV-126** | EPIC API Layer & Hooks Globales | 🚧 | TV-163 | TV-225..TV-228 (4 Subtareas) | `lib/api/contracts/auth.contract.ts` ✅ + MSW handlers ✅ + TanStack Query setup ✅. Pendientes: contracts planning/activities/siku/users-me/admin. |
| **TV-127** | EPIC Security Stack | ✅ | TV-164 | TV-229..TV-231 (3 Enabler-as-Subtarea) | Semgrep CLI + 4 repos OWASP/CodeQL refs + custom rules `tv-no-inline-mocks` · `tv-cookie-security` · `tv-no-hardcoded-secret` + pre-commit + CI gate. 22 skills security catálogo. |
| **TV-128** | EPIC Testing Infra | ⏳ | TV-260, TV-261, TV-262 + Enablers TV-319, TV-320, TV-321 | — | Playwright E2E + Storybook + Vitest. 3 Stories + 3 Enablers. Pendientes implementar. |

---

## 3. Roadmap secuencial (Daily 2026-04-29)

Orden de cierre acordado:

1. **Acceso completo (en curso)** — `EPIC /login` (TV-92) + `EPIC /register` (TV-93) + `EPIC /recovery` (TV-94) + `EPIC /logout` (TV-95) + correcciones backend para que las APIs casen con el frontend ya implementado. Bloqueante: 9 Subtareas backend pendientes.
2. **Admin gestión usuarios** — `EPIC /admin/login` (TV-122) + `EPIC /admin/users` (TV-109). Bloqueado por: Spike TV-276 super-admin model.
3. **Dashboard inicial** — `EPIC /inicio` (TV-107) con datos reales. Bloqueado por: TV-130 (Login funcional) + TV-233 (Onboarding Welcome) + TV-162 (App Shell, ya ✅) + Subtask TV-215 BE (`API-GET-auth-current-user` + 4 StatCards endpoints).
4. **Calendario planificación** — `EPIC /planning/calendar` (TV-110). 4 Stories con FE+BE.
5. **Tipos de actividad** — `EPIC /planning/activity` (TV-111). 8 Stories (1 por deporte).
6. **Generador SIKU individualizado** — `EPIC /siku/generator` (TV-112). 4 Stories.

Cadena Blocks visible en JIRA: TV-130 + TV-233 → TV-159 (Dashboard); TV-238 → TV-239..243 (Admin); TV-162 → todas protegidas root; TV-245 → TV-248; TV-248 → TV-256; TV-249 → TV-257.

---

## 4. Reglas de uso de este documento

- **Update on-demand** cuando el user dispare "actualiza JIRA" o "actualiza documentación". El documento refleja el estado real del board JIRA tras cada reset/reorg.
- **Sincronización con Excel:** tras edición → regenerar `TrainingView_Frontend_Registry.xlsx` (`python frontend/scripts/create_registry_xlsx.py`) hojas `06_JIRA_MAP` + `10_EPIC_STRUCTURE`.
- **Sincronización con registry.json:** los frames trabajados llevan el campo `frames.{frame}.jira[]` actualizado a las claves Epic-ruta + Story + Subtask FE relevantes.
- **No inventar épicas no listadas aquí.** Si surge necesidad nueva → añadir entrada en este doc primero, luego crearla en JIRA.

---

## 5. Próximos pasos para devs nuevos

**Si entras al equipo backend (Pedro):**
- Revisa Subtareas `[backend]` en estado `Borrador` o `REFINEMENT BACKLOG` que ya tienen contrato Zod en su descripción (ej. TV-167 Login, TV-169 Magic Link, TV-171 2FA, TV-175 SSO, TV-177 Register, TV-189 Recovery Confirm, TV-197 Contact).
- Foco inicial: las 9 Subtareas backend pendientes de `EPIC /login` + `EPIC /register` + `EPIC /recovery` + `EPIC /contact`. El frontend ya consume estos contratos via MSW.
- Deferred backend (KB · CMS · ATS · plans · initial-intent): no urgente, después de auth.

**Si entras al equipo frontend (Carles):**
- Revisa Subtareas `[frontend]` pendientes: TV-172 (`/login/2fa/recovery` page), TV-184 (RGPD dob field + reCAPTCHA), TV-263 (`/siku` landing pública).
- Pendientes priority post-acceso: Onboarding 5 pages (TV-264..TV-272 even keys), Admin login (TV-274), Calendar (TV-287..TV-293 even keys).
- Conventions: ver `frontend/docs/FRONTEND_ID_SCHEMA.md` + `frontend/CLAUDE.md` §7.

**Si entras al equipo full-stack (nuevo dev):**
- Lee `CLAUDE.md` (root) + `frontend/CLAUDE.md` para contexto. Lee `JIRA_TASK_SPEC.md` para flujo issues. Lee `ROUTES.md` para mapa rutas.
- Para arrancar local: `git clone` → `cd frontend` → `npm install` → `npm run dev` (puerto 3100). Cookie auto-seeded en dev.
- Cambiar a backend real: `NEXT_PUBLIC_MOCK_API=false` en `.env.local` cuando backend esté disponible.

---

## 6. Referencias

- `frontend/docs/JIRA_TASK_SPEC.md` — plantillas, custom fields, workflow, labels, checklist refinement, reconstrucción §17
- `frontend/docs/ON_DEMAND_SYNC.md` §3 — triggers + procedimiento sync JIRA
- `frontend/docs/ROUTES.md` — matriz de rutas Next.js + reglas auth
- `frontend/docs/FRONTEND_ID_SCHEMA.md` — naming canónico IDs
- `frontend/docs/FRONT_API_CONTRACTS.md` — contratos Zod por endpoint
- `frontend/docs/registry.json` — SSoT frontend (frames, components, APIs, mocks, flows)
- `CLAUDE.md` §8 + `frontend/CLAUDE.md` §8 — reglas vinculantes JIRA proyecto

---

## 7. Changelog

| Fecha | Cambio |
|---|---|
| 2026-05-01 | **Sync profundo.** Avance R011 Calendar + R011.C002 Activities Catalog + R013 Seasons Editor + ReorderablePanel reflejado en TV-110. 5 Stories nuevas creadas dentro EPIC /planning (TV-NEW-*) + Subtareas FE/BE asociadas. race-countdown descartado en JIRA. |
| 2026-04-30 | **Reset from-scratch.** 89 issues legacy → DISCARDED. 38 epics nuevas (TV-91..TV-128) por ruta URL canónica per Daily 2026-04-29. 67 Stories + 123 Subtareas + 1 Spike + 3 Enablers + 17 Blocks links. Total 232 issues + 17 deps. |
| 2026-04-26 | (Legacy) Reorg por R-block: 6 epics TV-1, TV-10, TV-20, TV-67, TV-68, TV-69. **Superseded por reset 2026-04-30.** |
| 2026-04-22 | Workflow 10 estados configurado (`Borrador → REFINEMENT BACKLOG → ... → RELEASED` + ramas Discarded/NO DEV CLOSED/PRODUCT REVIEW). |
