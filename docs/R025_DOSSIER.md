# R025 — Backoffice/Admin Portal · Dossier

> **Índice de documentos R025** · plantilla replicable R0NN. Punto de entrada único para cualquier ingeniero que toque el backoffice. Toda decisión durable se ancla aquí o en sus sub-dossiers.

---

## Documentos canónicos R025

| Doc | Propósito | Estado |
|---|---|---|
| [`R025_BACKOFFICE_SPEC.md`](R025_BACKOFFICE_SPEC.md) | Spec funcional + UI + roles + APIs + skills por fase | ✅ vivo |
| [`R025_BACKOFFICE_EXECUTION_PLAN.md`](R025_BACKOFFICE_EXECUTION_PLAN.md) | Plan ejecución 18 sesiones · tareas T0X.YY · skills imperativas | ✅ vivo |
| `R025_DOSSIER_FIGMA.md` | Specs Figma extraídos R25.C01–C19 | 🔴 pendiente (cuando frames diseñados) |
| `R025_DOSSIER_FLOWS.md` | Mermaid sequence + state diagrams | 🔴 pendiente |
| `R025_DOSSIER_HANDOFF.md` | Specs Figma↔código | 🔴 pendiente |
| `R025_DOSSIER_GAPS.md` | Tracking pendientes | 🔴 pendiente |
| `R025_DOSSIER_DOCS.md` | Refs PRD §22.3 / §18.14 / §15 / §16 / Q&A old | 🔴 pendiente |
| `R025_JIRA_PLAN.md` | Resumen ejecutivo Jira (epics+stories+subtareas) | 🔴 pendiente (EJECUCIÓN 18) |

---

## ADRs vinculantes (ligar antes de tocar código)

| ADR | Decisión |
|---|---|
| [`adrs/admin-001-routing-strategy.md`](adrs/admin-001-routing-strategy.md) | Routing dev path-based · staging/prod subdomain |
| [`adrs/admin-002-cookie-strategy.md`](adrs/admin-002-cookie-strategy.md) | Cookie SSO `domain=.trainingview.com` + step-up auth |
| [`adrs/admin-003-impersonate-readonly.md`](adrs/admin-003-impersonate-readonly.md) | Impersonate read-only 30min + 2FA mandatory + audit |

---

## Quick start dev local

1. `git pull && npm install` en `frontend/`.
2. `npm run dev` — server en `http://localhost:3100`.
3. **Visita `http://localhost:3100/admin/login`** (path-based dev).
4. Login mock con cualquiera de:
   - `super.admin@trainingview.test` / `Test1234!` (rol super_admin)
   - `platform.admin@trainingview.test` / `Test1234!` (rol platform_admin)
   - `compliance@trainingview.test` / `Test1234!` (rol compliance_officer)
5. Tras login válido → `/admin/dashboard`.

**Nota:** En dev NO hay 2FA real (mock siempre acepta `123456` cuando se implemente EJECUCIÓN 03).

---

## Decisiones resueltas (resumen)

Ver [`R025_BACKOFFICE_SPEC.md` §0.1](R025_BACKOFFICE_SPEC.md#01--decisiones-resueltas-2026-05-04--vinculantes) para tabla completa de 12 decisiones D-01 a D-12.

Hitos clave:
- Theme admin = **`data-executive`** (extraído `lib/theme/themes.ts`)
- Routing dev = **path-based** (`localhost:3100/admin/*`)
- Auth = **mocks MSW completos** (super-admin + platform_admin + compliance_officer hardcoded)
- 19 frames todos sin distinción MVP/Post-MVP
- Charts = **Recharts**
- Idioma = **multi-idioma es/en** con next-intl

---

## Equipo y ownership

- **Frontend lead:** Carles Siles (CTO)
- **Backend:** Pedro González (cableado real cuando Spike TV-276 cierre)
- **Sponsor:** Martí Verdejo (CEO)
- **Compliance:** TBD (rol `compliance_officer` mock por ahora)

---

## Convenciones obligatorias R025

- IDs canónicos: `PAGE-R025.C0NN-<slug>` · `CMP-R025.C0NN-<Name>` · `API-<METHOD>-admin-<resource>` · `DTO-Admin<Name>` · `MOCK-admin-<resource>-<state>` · `FLW-admin-<flow>`
- Atributos DOM: `data-page-id` + `data-component-id` obligatorios
- Theme tokens: SOLO `var(--color-*)` / `var(--radius-*)` / `var(--shadow-*)` (NO hardcoded hex · validador `npm run tokens:audit`)
- i18n: TODOS los strings via `next-intl` · NO strings hardcoded
- Audit log: TODA mutation admin emite `auditClient.emit(...)` (helper a crear EJECUCIÓN 04)
- Permission check: client (`useAdminPermission(p)`) + server (middleware) · doble validación

---

## Estado EJECUCIONES

| Ej | Foco | Estado |
|---|---|---|
| 01 | Foundation: middleware + shell + routing + theme | 🟡 en curso |
| 02 | Login estricto anti-enum (R-admin.C001) | ⏸ pendiente |
| 03 | 2FA + recovery + step-up | ⏸ pendiente |
| 04 | Permission system + audit emitter + impersonate | ⏸ pendiente |
| 05 | R25.C01 Dashboard | ⏸ pendiente |
| 06 | R25.C02 Users | ⏸ pendiente |
| 07–15 | R25.C03–C19 (13 ejecuciones) | ⏸ pendiente |
| 16 | E2E + visual regression + a11y | ⏸ pendiente |
| 17 | Audit security + RGPD + perf | ⏸ pendiente |
| 18 | Docs + Jira bulk + PR + Excel | ⏸ pendiente |

**Update cada cierre:** marcar ✅ + linkar PR mergeado.
