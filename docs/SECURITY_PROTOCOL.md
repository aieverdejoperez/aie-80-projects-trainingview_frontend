# TrainingView — Security Protocol

**Status:** vinculante. Aplica a todo el código del repo `frontend/`.
**Versión:** 1.0.0 · 2026-04-25

> **Objetivo:** dos modos complementarios — **(a) analítico continuo** que se ejecuta automáticamente en cada cambio relevante, y **(b) auditoría integral on-demand** cuando se solicita explícitamente.

---

## 1. Stack de seguridad activo

| Capa | Herramienta | Activación |
|---|---|---|
| **SAST estático** | Semgrep CLI 1.161.0 + rulesets `p/owasp-top-ten` · `p/javascript` · `p/typescript` · `p/react` · `p/nextjs` · `p/jwt` · `p/secrets` · `p/security-audit` · `p/xss` · `p/sql-injection` · `p/cwe-top-25` + `frontend/semgrep.yml` (custom). | Continuo + on-demand |
| **Deps vulnerabilities** | `npm audit` | Continuo + on-demand |
| **Secrets scan** | regex grep (gitleaks-style) | On-demand `--full` |
| **Skills security** | 22+ skills curadas del `SKILLS_CATALOG.md` (security-review, security-auditor, top-web-vulnerabilities, broken-authentication, secrets-management, gdpr-data-handling, etc.) | Por sub-tarea (Audio 1 doctrina) |
| **Refs canónicas (read-only)** | `security-refs/` clonado en project root con: OWASP CheatSheetSeries · OWASP ASVS 4.0 · Semgrep rules · GitHub SecurityLab CodeQL. | Consulta on-demand |

---

## 2. Modo A — Analítico continuo

Disparadores y skills/herramientas que se invocan **automáticamente** cuando el dominio de la sub-tarea coincide:

| Dominio detectado en sub-tarea | Skill o tool obligatoria |
|---|---|
| Auth (login, register, recovery, 2FA, OAuth) | `security-review` + `broken-authentication` + `auth-implementation-patterns` |
| Cookies / sesiones | `secrets-management` + `frontend-security-coder` |
| API contract nuevo | `api-security-best-practices` + `zod-validation-expert` |
| Form input → backend | `top-web-vulnerabilities` + `xss-html-injection` |
| SQL / database query | `sql-injection-testing` + `postgresql-optimization` |
| File upload / paths | `file-path-traversal` |
| Recursos por usuario (perfil, sesiones) | `idor-testing` |
| Endpoint público | `api-fuzzing-bug-bounty` |
| GitHub Actions / CI | `gha-security-review` |
| Secretos / .env | `secrets-management` |
| Datos personales / RGPD | `gdpr-data-handling` + `privacy-by-design` |
| Pagos / Stripe | `pci-compliance` |
| Frontend XSS surface | `frontend-security-coder` + `xss-html-injection` |
| Backend endpoint nuevo | `backend-security-coder` + `api-security-testing` |
| Compliance | `security-compliance-compliance-check` |

**Regla operativa:**
1. Al desglosar sub-tareas (CLAUDE.md §4 Paso 4), si el dominio matchea con la tabla → la skill correspondiente entra automáticamente en el set 1-6.
2. **Pre-commit hook (vía Husky):** `npm run security:scan --quiet --severity=ERROR` bloquea commit si hay un `ERROR`. Pendiente activar tras Husky setup (TV-9 enabler).
3. **CI gate (vía GitHub Actions):** mismo comando, bloquea merge a `main`. Pendiente CI setup.

---

## 3. Modo B — Auditoría integral on-demand

Comando: `npm run security:audit` (modo quick ~30s) o `npm run security:audit:full` (~2-5min).

Genera `frontend/security-reports/audit-<TIMESTAMP>.md` con:

**Quick mode:**
1. Semgrep SAST (ERROR + WARNING).
2. `npm audit` summary.

**Full mode:** lo anterior +
3. Secrets scan regex (api_key/secret/password/token/jwt patterns).
4. Bundle size check (`npm run build` output).
5. Outdated packages count.

Tras la ejecución, para profundizar en hallazgos: invocar las skills security correspondientes del catálogo + consultar `security-refs/CheatSheetSeries/` para el patrón exacto.

**Cuándo dispararlo (mínimos):**
- Antes de merge feature → `main`.
- Antes de cualquier despliegue (cuando llegue el momento).
- Tras cambios en auth, payments, file upload, data export.
- Mensual mínimo aunque no haya cambios sensibles (deps drift).
- Cuando el user diga `/security-audit` o "audita la seguridad".

---

## 4. Refs read-only (`security-refs/` en project root)

Clonado en project root con `--depth=1` (no entra al repo `frontend/` por `.gitignore`):

| Repo | Path local | Uso primario |
|---|---|---|
| **OWASP/CheatSheetSeries** | `security-refs/CheatSheetSeries/cheatsheets/` | Cheatsheets canónicos por tema (Authentication, Session, JWT, CORS, XSS, SQLi, CSP, etc.). Markdown puro, lectura directa. |
| **OWASP/ASVS** | `security-refs/ASVS/4.0/en/` | Application Security Verification Standard. 286 controles para auditoría integral por niveles L1/L2/L3. |
| **semgrep/semgrep-rules** | `security-refs/semgrep-rules/` | Reglas SAST listas por lenguaje. Algunas ya cargadas vía rulesets `p/*` online; carpeta local sirve como fuente para custom rules futuras. |
| **github/securitylab** | `security-refs/securitylab/code-scanning/` | CodeQL queries oficiales. Reservado para análisis avanzado / vulnerability research. |

**Política:** **NUNCA** modificar `security-refs/`. Son fuentes externas read-only. Para sincronizar updates: `cd security-refs/<repo> && git pull --depth=1`.

---

## 5. Configuración archivos

- **`frontend/semgrep.yml`** — config principal: rulesets externos + 3 patrones custom TrainingView (no-inline-mocks · cookie-security · no-hardcoded-secret).
- **`frontend/.semgrepignore`** — excluye node_modules, .next, public, etc.
- **`frontend/scripts/security-audit.sh`** — orquestador modo quick/full.
- **`frontend/package.json`** scripts: `security:scan` · `security:audit` · `security:audit:full`.

---

## 6. Patrones custom TrainingView (`semgrep.yml`)

| Pattern ID | Severity | Detecta | Justificación |
|---|---|---|---|
| `tv-no-inline-mocks` | WARNING | `const mockData = ...` o `const FAKE_X = Y` dentro de `components/**` | Doctrina API-ready Audio 1: mocks fuera de componentes. |
| `tv-cookie-security` | ERROR | `document.cookie = ...` fuera de `lib/auth/session.ts` | Cookies con httpOnly + sameSite via NextResponse, no cliente. |
| `tv-no-hardcoded-secret` | ERROR | `(password\|secret\|api_key\|token) = "<≥16 chars>"` | Sin secretos hardcoded. Excluye mocks y tests. |

Añadir nuevos patrones aquí cuando emerjan reglas durables del proyecto.

---

## 7. Workflow integración con CLAUDE.md

Este protocolo se invoca desde el flujo principal documentado en CLAUDE.md §7 (Dev frontend) y §10 (Updates globales). Cualquier ejecución que toque dominios de §2 lleva auto su skill security en el set por sub-tarea.
