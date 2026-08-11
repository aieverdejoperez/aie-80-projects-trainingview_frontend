# TrainingView Frontend — ID Schema

**Status:** fijo a partir de 2026-04-24. Cualquier cambio requiere PR + aprobación.

## Principio rector

El **frame ID de Figma** (`R01.C01`) es la **clave maestra** de todo el sistema. Cada artefacto (página, componente, API, DTO, mock, flow, issue JIRA) hereda trazabilidad de ese ID. Objetivo: dado un frame Figma, saber en qué archivos está, qué APIs dispara, qué mocks usa, qué issue lo cubre — y viceversa.

---

## Formato de IDs

| Tipo | Prefijo | Formato | Ejemplo |
|---|---|---|---|
| **Frame (Figma)** | — | `R[NN]` o `R[NN].C[NN]` | `R07`, `R01.C01` |
| **Página** | `PAGE-` | `PAGE-<frame>-<slug>` | `PAGE-R01.C01-login-default` |
| **Componente** | `CMP-` | `CMP-<frame>-<domain>-<Name>` | `CMP-R01.C01-AUTH-LoginForm` |
| **Subcomponente** | `CMP-` | igual, con sufijo descriptivo | `CMP-R01.C01-AUTH-PasswordField` |
| **API call** | `API-` | `API-<VERB>-<resource>-<action>` | `API-POST-auth-login` |
| **DTO request** | `DTO-` | `DTO-<Resource><Action>Request` | `DTO-AuthLoginRequest` |
| **DTO response** | `DTO-` | `DTO-<Resource><Action>Response` | `DTO-AuthLoginResponse` |
| **Mock fixture** | `MOCK-` | `MOCK-<resource>-<scenario>` | `MOCK-auth-login-success` |
| **Flow** | `FLW-` | `FLW-<source-frame>-<description>` | `FLW-R01.C01-login-to-home` |
| **JIRA issue** | `TV-` | autogenerado por Atlassian | `TV-42` |

### Reglas

- **Dominios** (`<domain>`) permitidos en componentes: `AUTH`, `NAV`, `OB` (onboarding), `CHK` (checkout), `DASH`, `CAL`, `SETT`, `UI` (primitivos sin dominio).
- **Nombres** en componentes: PascalCase (`LoginForm`, no `loginForm`).
- **Recursos** en API: kebab-case (`auth-login`, no `AuthLogin`).
- **Verbos** en API: GET, POST, PUT, PATCH, DELETE.
- **Escenarios** de mocks: `success`, `error-<tipo>`, `empty`, `edge-<tipo>`.

### Componentes transversales (sin frame Figma específico)

Excepción al formato `CMP-<frame>-<domain>-<Name>`: componentes utilitarios cross-frame que no se anclan a un R/C concreto usan `CMP-<DOMAIN-CONSTANT>` (todo mayúsculas, dominio descriptivo plano):

| Componente | ID | Path | Documentación |
|---|---|---|---|
| Sport icon (chips onboarding · resuelto por `code` del catálogo) | `CMP-SPORT-ICON` | [`components/ui/sport-icon.tsx`](../components/ui/sport-icon.tsx) | [`SPORT_ICONS.md`](./SPORT_ICONS.md) |
| Activity icon (calendar · catalog · session editor · string-typed icon-id) | `CMP-SPORT-ICON` (mismo data-attr) | [`components/ui/sport-icon.tsx`](../components/ui/sport-icon.tsx) | [`SPORT_ICONS.md`](./SPORT_ICONS.md) |

> El `data-component-id="CMP-SPORT-ICON"` es **único** para ambos wrappers (`<SportIcon>` y `<ActivityIcon>`) — el discriminador se hace por `data-sport="<icon-id>"` (e.g., `trail`, `mtb`, `swim-pool`). Esto facilita auditorías cross-app: `document.querySelectorAll('[data-component-id="CMP-SPORT-ICON"]')` devuelve TODOS los iconos de actividad, sin importar el wrapper o la página.

---

## Trazabilidad runtime

Todo componente trackeable lleva **atributos `data-*` en el DOM**:

```tsx
<form
  data-component-id="CMP-R01.C01-AUTH-LoginForm"
  data-figma-frame="R01.C01"
>
```

Toda página lleva:

```tsx
<section
  data-page-id="PAGE-R01.C01-login-default"
  data-figma-frame="R01.C01"
>
```

Uso:
- **Testing** (Playwright, RTL): selectores estables.
- **Analytics**: eventos vinculados al componente sin acoplarse a clases CSS.
- **Inspección**: abrir DevTools y leer el `data-component-id` de cualquier elemento → localizarlo en el registry.

---

## Registry maestro (`registry.json`)

Fichero único: [`docs/registry.json`](./registry.json). Estructura:

```json
{
  "frames": {
    "R01.C01": {
      "name": "Login Default",
      "page": "PAGE-R01.C01-login-default",
      "file": "app/(auth)/login/page.tsx",
      "components": ["CMP-R01.C01-AUTH-LoginForm", ...],
      "apis": ["API-POST-auth-login"],
      "mocks": ["MOCK-auth-login-success"],
      "flows": ["FLW-R01.C01-login-to-home"],
      "jira": ["TV-12"],
      "status": "in-progress"
    }
  },
  "contracts": { ... },
  "dtos": { ... },
  "flows": { ... }
}
```

Este JSON es la **fuente de verdad única**. El Excel (`TrainingView_Frontend_Registry.xlsx`) y las páginas de Confluence se **auto-generan desde aquí**.

### Validación
`pnpm registry:validate` — script (por implementar en Fase 0 completa) verifica:
- Todo `components`/`apis`/`mocks`/`flows` referenciado en `frames` existe en su sección.
- Todo archivo referenciado en `file` existe en disco.
- Todos los `data-component-id` / `data-page-id` del código están en el registry.

CI bloquea merge si `registry:validate` falla.

---

## Convención de archivos (feature-based colocation)

```
frontend/
  app/
    (auth)/                       # grupo de ruta — layout compartido
      login/page.tsx              # PAGE-R01.C01-login-default
      register/page.tsx           # PAGE-R01.C06-register-step1
      recovery/page.tsx           # PAGE-R01.C16-recovery-request
    (app)/                        # grupo protegido por middleware
      layout.tsx                  # CMP-R06-NAV-AppShell
      page.tsx                    # PAGE-R07-home-default
      dashboard/page.tsx          # PAGE-R07-dashboard
  components/
    auth/                         # dominio AUTH
      login-form.tsx              # CMP-R01.C01-AUTH-LoginForm
    nav/                          # dominio NAV
      app-shell.tsx
    ui/                           # primitivos sin dominio
  lib/
    api/
      contracts/<resource>.ts     # Zod schemas + fetch functions
      mocks/
        browser.ts                # MSW setup
        handlers.ts               # mapping endpoint → fixture
        fixtures/<resource>/      # JSON
    auth/
      session.ts                  # cookie helpers
      store.ts                    # Zustand
  docs/
    registry.json                 # SSoT
    FRONTEND_ID_SCHEMA.md         # este archivo
    FRONT_API_CONTRACTS.md        # detalle de contratos
```

---

## Commit convention

Conventional Commits con scope = ID del artefacto principal tocado:

```
feat(R01.C01): add LoginForm with email + password + remember
feat(API-POST-auth-login): define Zod request/response schemas
fix(CMP-R06-NAV-LogoutButton): redirect to /login after logout
docs(registry): add R02 onboarding frames
```

CI (`commitlint`) bloquea commits que no sigan el formato.
