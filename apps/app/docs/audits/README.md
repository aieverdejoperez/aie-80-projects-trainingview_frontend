# `docs/audits/`

Index of security audits performed against the frontend. Each audit is a dated markdown file that lists every finding as a checkbox so progress is visible at a glance.

## Cadence

Security audits are **not optional** and run on the following schedule:

| Cadence | Trigger | Scope |
|---|---|---|
| Quarterly | Calendar | Full scan: env vars · token storage · cookies · console logs · CSP · XSS sinks · URL params · source maps · RBAC client checks · session lifecycle · dependency vulns |
| Before each release to staging | Branch promotion | Delta scan: anything touched since last audit |
| After any auth/session change | PR touching `lib/auth/**`, `middleware.ts`, `features/auth/**` | Targeted: auth surface only |
| After any new third-party integration | PR adding a new SDK (Stripe, Veriff, social SDK) | Targeted: CSP + secrets + cookies |
| On-demand | Operator/CTO request | Whatever the request specifies |

## Status board

| Audit | Date | Critical | High | Medium | Status |
|---|---|---|---|---|---|
| [SECURITY_AUDIT_2026-05-21](./archive/SECURITY_AUDIT_2026-05-21.md) | 2026-05-21 | 3 | 4 | 5 | ✅ Closed · 12/12 fixed (2026-06-04), verificado en código 2026-06-07 · archivado |

When an audit reaches "all green", move it to `archive/` and add the next-quarter slot here.

**Próximo audit:** trimestral pendiente (Q3 2026). Requiere `semgrep` instalado para el SAST de `npm run security:scan` (hoy ausente en el entorno; `npm audit` = 0 vulns de deps). Único follow-up de seguridad abierto: **backend TV-679** (poblar `challenge_token` en la respuesta SSO real — completitud del flujo SSO+2FA, no es fuga).

## How to run an audit

1. Read [`../SECURITY_PROTOCOL.md`](../SECURITY_PROTOCOL.md) §3 to refresh the methodology.
2. Run the tooling once for baseline noise:
   ```bash
   npm run security:audit:full
   npm audit --omit=dev
   npx semgrep --config=p/owasp-top-ten --config=p/typescript --config=p/react --config=p/nextjs --config=p/jwt --config=p/secrets --config=semgrep.yml --severity=ERROR --severity=WARNING .
   ```
3. Manually inspect the 14 vector categories listed in `SECURITY_PROTOCOL.md` §3.1.
4. Copy `_TEMPLATE.md` into `SECURITY_AUDIT_<YYYY-MM-DD>.md`.
5. Fill the new audit with findings, sorted by severity (Critical → High → Medium → Low).
6. Open one PR per finding cluster (do NOT bundle unrelated fixes).
7. Tick each finding's checkbox in the audit doc as the PR lands.
8. When everything is green, move the file to `archive/`.

## Severity rubric

| Tier | Definition | Example |
|---|---|---|
| 🔴 Critical | Direct credential / token leak OR auth bypass with public reach | Hardcoded password in bundle, XSS-readable token, `httpOnly: false` auth cookie |
| 🟠 High | Defence-in-depth gap or partial leak that would matter under another flaw | Missing CSP, source maps in prod, tokens in URLs |
| 🟡 Medium | Information disclosure that helps an attacker correlate or escalate, but not directly exploitable | Console-logged audit IDs, unverified JWT decode used for UI only |
| 🟢 OK | Validated clean — re-check next audit | No `dangerouslySetInnerHTML`, HSTS present, etc. |

## What NOT to put in an audit

- **Fix code:** the audit names the problem, points at the file, and suggests a sketch. The actual fix lands in a separate PR so reviewers see one concern at a time.
- **Stack traces or copy-pasted secrets:** if a real credential is found, redact it in the document and rotate the credential immediately. Reference the leak by location, not by value.
- **Findings without evidence:** every finding cites at least one file path with line numbers. Otherwise it is noise.

## Cross-references

- [`../SECURITY_PROTOCOL.md`](../SECURITY_PROTOCOL.md) — security tooling stack + continuous vs on-demand scanning.
- [`../../semgrep.yml`](../../semgrep.yml) — custom SAST rules.
- [`../../CLAUDE.md`](../../CLAUDE.md) §7 Security baseline — top-level statements that audits verify.
- [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md) — PR checklist that includes security touchpoints.
