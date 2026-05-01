> **Memoria unificada · CLAUDE.md raíz como SSoT.**
> Decisión vinculante 2026-04-25: el contenido completo (identidad, estado, fuentes, protocolo, convenciones, RN, dev frontend, JIRA, estilo, updates globales) vive en `../CLAUDE.md` (raíz del proyecto `Trainingview_2_AIE/`). Este archivo es **solo un puntero** para evitar drift entre las dos copias.
>
> Cuando se trabaja desde `frontend/` el archivo raíz se carga vía contexto de proyecto. Si algo aquí contradice al raíz → el raíz gana. Si necesitas añadir/cambiar algo durable → edita `../CLAUDE.md` (regla §10 "Updates globales") y deja este puntero intacto.

---

## Anclas rápidas (frontend-specific) — todo el detalle en raíz

- **Stack:** Next.js 15 App Router + TS strict + Tailwind 4 + TanStack Query + Zustand + Zod + MSW + Radix + next-intl. (`../CLAUDE.md` §1)
- **Repo A (este):** `TrainingView/frontend` rama `destrozos_marti`. Push tras review backend. (`../CLAUDE.md` §2 + §10 doble destino Git 2026-05-01)
- **Dev server:** http://localhost:3100/
- **Doctrina API-ready:** sin mocks en componentes; `lib/api/contracts/<r>.contract.ts` con Zod request+response; MSW intercepta. Cambio front↔back = `NEXT_PUBLIC_MOCK_API=false`. (`../CLAUDE.md` §7)
- **Doctrina componentes:** Tailwind 4 + cva + tokens propios (NO shadcn/ui). 19 themes brand · `applyTheme()` setea CSS vars. (`../CLAUDE.md` §7 + `docs/BRAND_SYSTEM.md`)
- **Theme-token compliance:** vinculante. NUNCA hex literales / `bg-white` / hardcoded shadows. Usar `var(--color-*)` / `var(--radius-*)` / `var(--shadow-*)`. Pre-commit `npm run tokens:audit` bloquea ERRORs. (`docs/THEME_TOKEN_COMPLIANCE.md`)
- **Security:** continuo (matchers en sub-tarea) + on-demand (`/security-audit` o `npm run security:audit`). Custom rules `tv-no-inline-mocks` · `tv-cookie-security` · `tv-no-hardcoded-secret` en `semgrep.yml`. (`docs/SECURITY_PROTOCOL.md`)
- **Routes:** matriz pública/protegida + mock triggers + logout server route en `docs/ROUTES.md`. Logout SIEMPRE → `/logout` → `/?logout=1` → Landing.
- **JIRA:** proyecto TV (id 10035). Épicas = rutas URL canónicas (Daily 2026-04-29). Detalle `docs/JIRA_TASK_SPEC.md` + `docs/JIRA_ROUTE_EPICS.md`. (`../CLAUDE.md` §8)
- **IDs canónicos:** `PAGE-R001.C001-home-default` · `CMP-R001.C001-LND-Hero` · `API-POST-auth-login` · `DTO-AuthLoginRequest` · `MOCK-auth-login-success` · `FLW-R001.C001-to-login`. Detalle `docs/FRONTEND_ID_SCHEMA.md`.

---

## Apuntes operativos frontend (no duplicar reglas del raíz)

- **Bundle estático obsoleto:** `../trainingview-app/` (puertos 3000/5173) — referencia visual post-Fase 2, NO desarrollo activo.
- **Staging:** auto-deploy en `trainingview./staging` por cada push a `destrozos_marti` (responsable Carles).
- **Backend integración futura:** cuando exista, cuelga al mismo dominio. Pedro arranca local con `git pull` + `npm install` + `npm run dev`; conexión real al backend = `NEXT_PUBLIC_MOCK_API=false`.
- **Mobile post-desktop:** empaquetado web responsive vía Capacitor/equivalente, NO reescritura nativa. NO se duplican tareas Jira mobile vs desktop.
