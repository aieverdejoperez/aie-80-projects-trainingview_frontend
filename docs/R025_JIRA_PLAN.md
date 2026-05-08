# R025 Backoffice · Plan Jira ejecutivo

**Fecha:** 2026-05-05 · **Cierre fase frontend:** EJ-01..EJ-18 cerradas · **Bulk CSV:** [`R025_jira_bulk.csv`](R025_jira_bulk.csv) (77 issues)
**Audiencia:** super_admin (Martí + CTO supervisor) · **Decisión Jira:** import bulk vía `/jira-automation` (>5 issues regla §3 ON_DEMAND_SYNC.md)

---

## 1 · Resumen ejecutivo

- **Frontend completo, backend pendiente.** Las 19 páginas admin están implementadas, testeadas, auditadas y documentadas. La integración backend depende del cierre Spike TV-276 (Pedro · backend Pedro arrancando .NET 10 + ORM + SQL).
- **77 issues bulk** distribuidos en: 1 master Epic + 19 sub-Epics (1 por ruta `/admin/*`) + 33 Technical Tasks (frontend ✅ DONE + backend pendientes 🔴) + 3 Infra/Audit completados ✅ + 1 Spike maestro TV-276 backend cierre + 3 Enablers (CSP · Lighthouse CI · Frontend admin split) + 1 Bug cross-app (R002 register-sso TS error).
- **Estado bulk:** todo el frontend admin marcado `🟢 OK` o `actual` sprint. Todo el backend marcado `🔴 Problema` (bloqueado por TV-276) o `futuro`.
- **Naming convention §10 CLAUDE.md 2026-05-02 aplicada** en todos los issues: `<ruta-canónica>   --->   (<contexto>)` o `[Infra]/[Cross-app]   --->   (...)` para transversales.

---

## 2 · Topología Jira

```
TV-R025 (Epic master · R025 Backoffice 19 frames)
├── TV-R025-EPIC-LOGIN (/admin/login)          · 5 tasks
├── TV-R025-EPIC-DASHBOARD (/admin/dashboard)  · 3 tasks
├── TV-R025-EPIC-USERS (/admin/users)          · 5 tasks (incluye RGPD anonymize backend)
├── TV-R025-EPIC-MODERATION                    · 2 tasks
├── TV-R025-EPIC-DISPUTES                      · 2 tasks
├── TV-R025-EPIC-AUDIT                         · 2 tasks (incluye cold storage 7 años)
├── TV-R025-EPIC-SECURITY                      · 2 tasks (10 sub-resources)
├── TV-R025-EPIC-FLAGS                         · 2 tasks
├── TV-R025-EPIC-DICTIONARIES                  · 1 task (frontend cerrado)
├── TV-R025-EPIC-SIKU                          · 2 tasks
├── TV-R025-EPIC-THEMES                        · 1 task
├── TV-R025-EPIC-I18N                          · 1 task
├── TV-R025-EPIC-NOTIFICATIONS                 · 2 tasks
├── TV-R025-EPIC-BILLING                       · 2 tasks (incluye VeriFactu)
├── TV-R025-EPIC-COUPONS                       · 2 tasks
├── TV-R025-EPIC-KYC                           · 3 tasks (Veriff + Sumsub + Stripe Connect)
├── TV-R025-EPIC-KB                            · 2 tasks
├── TV-R025-EPIC-TICKETS                       · 2 tasks
├── TV-R025-EPIC-EVENTS                        · 2 tasks
└── TV-R025-EPIC-TOKENS-MKT                    · 3 tasks (Web3 + Marketplace)

[Infra/Cross]
├── TV-276 Spike backend integration (Highest priority)
├── 3× Tasks Infra ✅ DONE (E2E suite + Audit + Docs)
├── 3× Enablers (CSP · Lighthouse CI · Frontend admin split)
└── 1× Bug TV-R002 (register-sso TS error · pre-existente · cross-app)
```

---

## 3 · Estado por categoría

| Categoría | Count | ✅ DONE frontend | 🔴 PENDING backend | 🟡 At Risk |
|---|---|---|---|---|
| Master Epic | 1 | — | — | 🟡 (depende backend) |
| Sub-epics (rutas) | 19 | 19 frontend ✅ | 19 backend pending | — |
| Technical Tasks frontend | 17 | 17 ✅ | 0 | — |
| Technical Tasks backend | 16 | 0 | 16 🔴 (TV-276 bloquea) | — |
| Infra ✅ DONE | 3 | 3 ✅ (E2E · Audit · Docs) | — | — |
| Spike maestro | 1 | — | TV-276 🔴 Highest | — |
| Enablers cross-app | 3 | — | 3 (CSP · Lighthouse · Split) | 🟡 |
| Bugs cross-app | 1 | — | 1 (R002 TS error) | 🔴 |
| **TOTAL** | **77** | **39 ✅** | **35 🔴** | **3 🟡** |

---

## 4 · Sprint planning recomendado

### Sprint actual (cierre fase frontend)

> **Sprint 12 / actual** — recibe únicamente los issues marcados `actual` en el CSV (39 issues frontend ✅ DONE + 3 Infra completadas + 3 Sub-epics completados frontend). **Cerrar todos a estado RELEASED** tras review CTO supervisor.

### Sprint siguiente (post backend arranque)

> **Sprint 13 / siguiente** (cuando TV-276 cierre) — abrir TV-276 en spike timeboxed 2 semanas. Bloqueante de los 16 backend tasks. **Sequencing recomendado:**
>
> 1. **Auth + audit + permissions** primero (sin esto nada funciona): admin/login + admin/login/2fa + admin/audit + admin/security DSR.
> 2. **Datos master** después: admin/users + admin/dictionaries + admin/themes + admin/i18n.
> 3. **Negocio core**: admin/billing + admin/notifications + admin/coupons + admin/kyc.
> 4. **Negocio extension**: admin/disputes + admin/moderation + admin/feature-flags + admin/siku + admin/kb + admin/tickets + admin/events.
> 5. **Web3 + marketplace** último (depende decisión chain L1/L2 + Stripe Connect ya integrado): admin/tokens + admin/marketplace.

### Sprint futuro (enablers)

- CSP Report-Only inventario dominios → enforce 1 sprint posterior.
- Lighthouse CI staging tras Carles config.
- Frontend admin split (repo separado o sub-app) cuando admin.trainingview.com subdomain arranque.

---

## 5 · Bulk import

```bash
# Local Anthropic Jira MCP
/jira-automation
> import bulk frontend/docs/R025_jira_bulk.csv
> dry-run primero para verificar parsing
> tras OK: import real con --confirm
```

**Validaciones pre-import:**
- ✅ Todos los Issue Types canónicos en TV (Epic · User Story · Technical Task · Spike · Enabler · Bug).
- ✅ Naming convention `<ruta>   --->   (<contexto>)` aplicada con separador 3 spaces + arrow.
- ✅ Epic Links apuntan a IDs canónicos (TV-R025 · TV-R025-EPIC-XXX).
- ✅ Labels normalizados (frontend|backend|admin|R025|R025.CXX|fase-3/4|tema-específico).
- ✅ Custom field 10077 = state semantics (🟢 OK / 🟡 Riesgo / 🔴 Problema).
- ✅ Reporter = aieverdejoperez@gmail.com (Martí · CEO).

**Validaciones post-import:**
- 77 issues creados en TV proyecto (id 10035 · cloudId 8418d3d6-a628-4489-9976-f307c7d8696a).
- Master Epic TV-R025 enlaza 19 sub-Epics + 4 Infra + 1 Spike + 3 Enablers + 1 Bug.
- Sub-Epics ruta enlazan sus tasks frontend (✅) + backend (🔴).
- Sprints: actual = 39 issues, futuro = 35 issues, siguiente = 3 issues.

---

## 6 · Workflow estados (CLAUDE.md §8 · 10-state config)

```
Borrador → REFINEMENT BACKLOG → REFINEMENT → DEV READY → En curso → CODE REVIEW → QUALITY CONTROL → UAT → PENDING RELEASE → RELEASED
```

**Estado tras bulk import:**
- Frontend ✅ DONE → directo a `PENDING RELEASE` (skip dev/CR/QC porque ya pasaron audit EJ-16/17).
- Backend 🔴 PENDING → `REFINEMENT BACKLOG` (waiting Spike TV-276 cierre).
- Spike TV-276 → `REFINEMENT` (timebox 2 semanas siguiente sprint).
- Enablers + Bug → `Borrador` (pending review CTO).

---

## 7 · Cierre

🎯 **R025 frontend = 100% cerrado.** 19 frames implementados · 171 tests E2E pass · audit security/RGPD/perf pasado con fixes inline · documentación completa.

🚧 **Backend bloqueado por TV-276.** Todos los contracts Zod admin están listos para que Pedro implemente con el mismo schema.

📋 **PR review request pendiente:** CTO supervisor (José Luis Moll Martí) + Pedro González (backend owner). PR descripción detallada enlaza a este plan + audit report + dossier.

---

## 8 · Anexos

- [`R025_BACKOFFICE_SPEC.md`](R025_BACKOFFICE_SPEC.md) — spec canónica
- [`R025_BACKOFFICE_EXECUTION_PLAN.md`](R025_BACKOFFICE_EXECUTION_PLAN.md) — 18 EJECUCIONES
- [`R025_DOSSIER.md`](R025_DOSSIER.md) — dossier maestro
- [`R025_AUDIT_REPORT.md`](R025_AUDIT_REPORT.md) — audit EJ-17
- [`R025_jira_bulk.csv`](R025_jira_bulk.csv) — CSV bulk import
- [`registry.json`](registry.json) v0.14.0 §frames R025.C01-C19
- [`JIRA_TASK_SPEC.md`](JIRA_TASK_SPEC.md) — naming convention vinculante
- [`JIRA_ROUTE_EPICS.md`](JIRA_ROUTE_EPICS.md) — mapa épicas-rutas global
