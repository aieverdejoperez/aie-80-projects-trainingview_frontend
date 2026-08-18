# Security audit · Frontend · <YYYY-MM-DD>

**Auditor:** <human or AI session id>
**Trigger:** <quarterly / pre-release / auth change / on-demand>
**Scope:** <vectors covered — env vars, token storage, cookies, console, CSP, XSS, URL params, source maps, RBAC, dependencies, etc.>
**Status:** ⏳ OPEN

## Summary

| Severity | Count | Status |
|---|---|---|
| 🔴 Critical | 0 | 0 / 0 fixed |
| 🟠 High | 0 | 0 / 0 fixed |
| 🟡 Medium | 0 | 0 / 0 fixed |
| 🟢 OK (validated clean) | 0 | n/a |

---

## 🔴 Critical

### [ ] C1 · <one-line title>

- **Files:** `path/to/file.tsx:LINE`
- **What leaks:** <concrete value or pattern that ends up in the wrong place>
- **Risk:** <impact in one sentence>
- **Fix sketch:** <code or steps, no full implementation>
- **PR title:** `fix(security): <short>`

---

## 🟠 High

### [ ] H1 · <title>

(Same structure)

---

## 🟡 Medium

### [ ] M1 · <title>

(Same structure)

---

## 🟢 OK · Validated clean

| Check | Outcome |
|---|---|
| <vector> | <brief evidence> |

---

## Doctrine reminders

<Anything in CLAUDE.md / DESIGN.md / SECURITY_PROTOCOL.md that should be updated as part of closing findings.>

## Closing this audit

When all findings are ✅ FIXED:

1. Update the box at the top of each section.
2. Move this file to `docs/audits/archive/`.
3. Open the next audit slot in `docs/audits/README.md`.
