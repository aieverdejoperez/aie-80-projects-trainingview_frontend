"""Creates TrainingView_Frontend_Registry.xlsx (9 sheets) at project root.

Mirrors docs/registry.json structure for operational use.
ID schema: see docs/FRONTEND_ID_SCHEMA.md
"""

from pathlib import Path
from datetime import datetime

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

PROJECT_ROOT = Path(__file__).resolve().parents[2]
OUT = PROJECT_ROOT / "TrainingView_Frontend_Registry.xlsx"
TODAY = datetime.now().strftime("%Y-%m-%d")

HEADER_FILL = PatternFill(start_color="1E40AF", end_color="1E40AF", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=11)
HEADER_ALIGN = Alignment(horizontal="left", vertical="center")


def style_header(ws, cols):
    for i, _ in enumerate(cols, start=1):
        c = ws.cell(row=1, column=i)
        c.fill = HEADER_FILL
        c.font = HEADER_FONT
        c.alignment = HEADER_ALIGN
    ws.freeze_panes = "A2"
    for i, width in enumerate(cols, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width[1]


def add_sheet(wb, name, headers, initial_rows=None):
    ws = wb.create_sheet(name)
    ws.append([h[0] for h in headers])
    style_header(ws, headers)
    for row in initial_rows or []:
        ws.append(row)
    return ws


wb = openpyxl.Workbook()
wb.remove(wb.active)

# 00_README
ws = wb.create_sheet("00_README")
readme = [
    ["TrainingView Frontend — Registro operativo de la fase de desarrollo web-desktop."],
    [""],
    ["Fuente única de verdad: frontend/docs/registry.json"],
    ["Este Excel se auto-sincroniza desde registry.json vía `pnpm registry:sync:xlsx`."],
    [""],
    ["Hojas:"],
    ["  01_PAGES              — Páginas de la app (PAGE-*)"],
    ["  02_COMPONENTS         — Componentes (CMP-*)"],
    ["  03_API_CONTRACTS      — Endpoints + DTOs (API-* / DTO-*)"],
    ["  04_MOCK_FIXTURES      — JSON mocks (MOCK-*)"],
    ["  05_FLOWS              — Transiciones entre frames (FLW-*)"],
    ["  06_JIRA_MAP           — Mapping artefacto ↔ issue Jira"],
    ["  07_DEPENDENCIES_BACK  — Qué necesitamos del backend para cada contrato"],
    ["  08_CHANGELOG          — Registro de cambios"],
    ["  09_OPEN_QUESTIONS     — Preguntas abiertas al equipo"],
    [""],
    [f"Creado: {TODAY}"],
    ["Mantenido por: frontend-team"],
    [""],
    ["Naming convention completo: frontend/docs/FRONTEND_ID_SCHEMA.md"],
    ["Doctrina API-ready: frontend/docs/FRONT_API_CONTRACTS.md"],
]
for r in readme:
    ws.append(r)
ws.column_dimensions["A"].width = 100
ws["A1"].font = Font(bold=True, size=14, color="1E40AF")

# 01_PAGES
ws = add_sheet(
    wb,
    "01_PAGES",
    [
        ("PAGE_ID", 40),
        ("FRAME_ID", 14),
        ("NAME", 30),
        ("FILE", 40),
        ("ROUTE", 20),
        ("ROLE_ACCESS", 20),
        ("STATUS", 20),
        ("FIGMA_URL", 45),
        ("NOTES", 50),
    ],
    [
        [
            "PAGE-R07-home-default",
            "R07",
            "Home (Dashboard placeholder)",
            "app/(app)/page.tsx",
            "/",
            "authenticated",
            "placeholder-fase-0",
            "YYxnM1ZL3VM9VXW3c0NPYj",
            "Real R07 Dashboard migra en Fase 2.",
        ],
        [
            "PAGE-R01.C01-login-default",
            "R01.C01",
            "Login Default",
            "app/(auth)/login/page.tsx",
            "/login",
            "public",
            "fase-0-seed",
            "YYxnM1ZL3VM9VXW3c0NPYj",
            "Seed. Full R01.C01-C05 Login suite en Fase 1.",
        ],
    ],
)

# 02_COMPONENTS
ws = add_sheet(
    wb,
    "02_COMPONENTS",
    [
        ("CMP_ID", 42),
        ("FRAME_ID", 14),
        ("DOMAIN", 10),
        ("NAME", 24),
        ("FILE", 40),
        ("USED_BY_PAGES", 40),
        ("STATUS", 18),
        ("NOTES", 40),
    ],
    [
        [
            "CMP-R06-NAV-AppShell",
            "R06",
            "NAV",
            "AppShell",
            "components/nav/app-shell.tsx",
            "PAGE-R07-home-default",
            "fase-0-seed",
            "Layout protegido. Incluye sidebar + logout.",
        ],
        [
            "CMP-R06-NAV-Sidebar",
            "R06",
            "NAV",
            "Sidebar",
            "components/nav/app-shell.tsx",
            "PAGE-R07-home-default",
            "fase-0-seed",
            "Placeholder. Full sidebar Fase 2.",
        ],
        [
            "CMP-R06-NAV-LogoutButton",
            "R06",
            "NAV",
            "LogoutButton",
            "components/nav/app-shell.tsx",
            "PAGE-R07-home-default",
            "fase-0-seed",
            "Dispara FLW-R06-logout-to-login.",
        ],
        [
            "CMP-R01-AUTH-PublicLayout",
            "R01",
            "AUTH",
            "PublicLayout",
            "app/(auth)/layout.tsx",
            "PAGE-R01.C01-login-default",
            "fase-0-seed",
            "Layout compartido para auth routes.",
        ],
        [
            "CMP-R01.C01-AUTH-LoginForm",
            "R01.C01",
            "AUTH",
            "LoginForm",
            "components/auth/login-form.tsx",
            "PAGE-R01.C01-login-default",
            "fase-0-seed",
            "Form + submit mock auth.",
        ],
        [
            "CMP-R01.C01-AUTH-EmailField",
            "R01.C01",
            "AUTH",
            "EmailField",
            "components/auth/login-form.tsx",
            "PAGE-R01.C01-login-default",
            "fase-0-seed",
            "react-hook-form + Zod.",
        ],
        [
            "CMP-R01.C01-AUTH-PasswordField",
            "R01.C01",
            "AUTH",
            "PasswordField",
            "components/auth/login-form.tsx",
            "PAGE-R01.C01-login-default",
            "fase-0-seed",
            "Toggle visibility pendiente Fase 1.",
        ],
        [
            "CMP-R01.C01-AUTH-SubmitButton",
            "R01.C01",
            "AUTH",
            "SubmitButton",
            "components/auth/login-form.tsx",
            "PAGE-R01.C01-login-default",
            "fase-0-seed",
            "Estados disabled/loading incluidos.",
        ],
    ],
)

# 03_API_CONTRACTS
ws = add_sheet(
    wb,
    "03_API_CONTRACTS",
    [
        ("API_ID", 34),
        ("METHOD", 10),
        ("PATH", 24),
        ("DTO_REQUEST", 26),
        ("DTO_RESPONSE", 26),
        ("MOCK_ID", 30),
        ("FILE", 40),
        ("USED_BY_FRAMES", 24),
        ("STATUS", 14),
        ("NOTES", 40),
    ],
    [
        [
            "API-POST-auth-login",
            "POST",
            "/auth/login",
            "DTO-AuthLoginRequest",
            "DTO-AuthLoginResponse",
            "MOCK-auth-login-success",
            "lib/api/contracts/auth.contract.ts",
            "R01.C01",
            "mocked",
            "Fase 1: añadir 2FA + error states.",
        ],
        [
            "API-POST-auth-logout",
            "POST",
            "/auth/logout",
            "—",
            "—",
            "MOCK-auth-logout-success",
            "lib/api/contracts/auth.contract.ts",
            "R06,R07",
            "mocked",
            "204 en prod.",
        ],
        [
            "API-GET-auth-current-user",
            "GET",
            "/auth/me",
            "—",
            "DTO-AuthCurrentUser",
            "MOCK-auth-current-user",
            "lib/api/contracts/auth.contract.ts",
            "R07",
            "mocked",
            "Hidrata usuario al entrar a rutas protegidas.",
        ],
    ],
)

# 04_MOCK_FIXTURES
ws = add_sheet(
    wb,
    "04_MOCK_FIXTURES",
    [
        ("MOCK_ID", 30),
        ("FIXTURE_FILE", 50),
        ("CONTRACT_DTO", 26),
        ("SCENARIO", 16),
        ("USED_BY_API", 28),
        ("STATUS", 14),
        ("NOTES", 40),
    ],
    [
        [
            "MOCK-auth-login-success",
            "lib/api/mocks/fixtures/auth/login-success.json",
            "DTO-AuthLoginResponse",
            "success",
            "API-POST-auth-login",
            "active",
            "Happy path atleta demo.",
        ],
        [
            "MOCK-auth-current-user",
            "lib/api/mocks/fixtures/auth/current-user.json",
            "DTO-AuthCurrentUser",
            "success",
            "API-GET-auth-current-user",
            "active",
            "Atleta demo.",
        ],
    ],
)

# 05_FLOWS
ws = add_sheet(
    wb,
    "05_FLOWS",
    [
        ("FLOW_ID", 34),
        ("FROM_FRAME", 14),
        ("TO_FRAME", 14),
        ("TRIGGER", 40),
        ("SIDE_EFFECTS", 50),
        ("STATUS", 14),
    ],
    [
        [
            "FLW-R01.C01-login-to-home",
            "R01.C01",
            "R07",
            "submit LoginForm valid",
            "setMockAuth(true) + useAuthStore.login(email) + router.push('/')",
            "active",
        ],
        [
            "FLW-R01.C01-login-to-error",
            "R01.C01",
            "R01.C01",
            "loginRequest throws",
            "error state in form",
            "active",
        ],
        [
            "FLW-R06-logout-to-login",
            "R07",
            "R01.C01",
            "click CMP-R06-NAV-LogoutButton",
            "clearMockAuth() + useAuthStore.logout() + router.push('/login')",
            "active",
        ],
    ],
)

# 06_JIRA_MAP
ws = add_sheet(
    wb,
    "06_JIRA_MAP",
    [
        ("JIRA_KEY", 14),
        ("ISSUE_TYPE", 18),
        ("SUMMARY", 60),
        ("ARTIFACT_IDS", 60),
        ("STATUS", 14),
        ("URL", 50),
    ],
    [
        [
            "TV-1",
            "Epic",
            "Fase 0 - Setup Frontend Next.js + arquitectura API-ready",
            "FASE-0",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-1",
        ],
        [
            "TV-2",
            "User Story",
            "Simular ciclo completo Login -> Home -> Logout con mock auth",
            "FLW-R01.C01-login-to-home, FLW-R06-logout-to-login",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-2",
        ],
        [
            "TV-3",
            "Technical Task",
            "Scaffold Next.js 15 + TS strict + Tailwind 4 en frontend/",
            "package.json, tsconfig, biome, postcss, commitlint, .env.example, app/layout",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-3",
        ],
        [
            "TV-4",
            "Technical Task",
            "Capa API-ready: contratos Zod + MSW + fixtures (auth seed)",
            "API-POST-auth-login, API-POST-auth-logout, API-GET-auth-current-user, DTO-Auth*, MOCK-auth-*",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-4",
        ],
        [
            "TV-5",
            "Technical Task",
            "Middleware mock auth + session helpers + Zustand store",
            "middleware.ts, lib/auth/*, CMP-R01.C01-AUTH-LoginForm, CMP-R06-NAV-LogoutButton",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-5",
        ],
        [
            "TV-6",
            "Technical Task",
            "Documentacion: FRONTEND_ID_SCHEMA.md + FRONT_API_CONTRACTS.md + registry.json",
            "docs/FRONTEND_ID_SCHEMA.md, docs/FRONT_API_CONTRACTS.md, docs/registry.json, README.md",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-6",
        ],
        [
            "TV-7",
            "Technical Task",
            "Crear TrainingView_Frontend_Registry.xlsx (9 hojas)",
            "scripts/create_registry_xlsx.py, TrainingView_Frontend_Registry.xlsx",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-7",
        ],
        [
            "TV-8",
            "Technical Task",
            "Initial commit + push a rama destrozos_marti",
            "git commit, git push origin destrozos_marti",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-8",
        ],
        [
            "TV-9",
            "Enabler",
            "Configurar Husky + commitlint + lint-staged (pre-commit quality gate)",
            ".husky/pre-commit, .husky/commit-msg, lint-staged config",
            "Borrador",
            "https://trainingview.atlassian.net/browse/TV-9",
        ],
    ],
)

# 07_DEPENDENCIES_BACK
ws = add_sheet(
    wb,
    "07_DEPENDENCIES_BACK",
    [
        ("API_ID", 32),
        ("BACKEND_REQUIREMENT", 60),
        ("CRITICAL", 10),
        ("JIRA_BACK", 14),
        ("STATUS", 14),
        ("NOTES", 40),
    ],
    [
        [
            "API-POST-auth-login",
            "Implementar endpoint que valide email+pwd, devuelva user+token JWT, señale requires_2fa.",
            "Y",
            "",
            "pending-back",
            "Coordinar con Locutor 3 tras Fase 1 front.",
        ],
        [
            "API-POST-auth-logout",
            "Invalidar refresh token server-side.",
            "Y",
            "",
            "pending-back",
            "",
        ],
        [
            "API-GET-auth-current-user",
            "Endpoint protegido que devuelve usuario autenticado desde el JWT.",
            "Y",
            "",
            "pending-back",
            "",
        ],
    ],
)

# 08_CHANGELOG
ws = add_sheet(
    wb,
    "08_CHANGELOG",
    [
        ("CHG_ID", 22),
        ("DATE", 14),
        ("AUTHOR", 20),
        ("SCOPE", 30),
        ("DESCRIPTION", 80),
        ("RELATED_IDS", 50),
    ],
    [
        [
            f"CHG-{TODAY.replace('-', '')}-001",
            TODAY,
            "Martí + Claude",
            "FASE-0",
            "Setup inicial Next.js 15 + TS strict + Tailwind 4 + Zod + MSW + TanStack + Zustand. Middleware auth mock. Contratos auth + mocks.",
            "PAGE-R07-home-default, PAGE-R01.C01-login-default, API-POST-auth-login, API-POST-auth-logout, API-GET-auth-current-user",
        ],
    ],
)

# 09_OPEN_QUESTIONS
ws = add_sheet(
    wb,
    "09_OPEN_QUESTIONS",
    [
        ("OQ_ID", 14),
        ("DATE", 12),
        ("TOPIC", 28),
        ("QUESTION", 70),
        ("OWNER", 16),
        ("STATUS", 14),
        ("RESOLUTION", 50),
    ],
    [
        [
            "OQ-001",
            TODAY,
            "i18n locales",
            "¿Qué idiomas lanzamos con MVP además de castellano? (afecta a next-intl config)",
            "Martí",
            "open",
            "",
        ],
        [
            "OQ-002",
            TODAY,
            "Admin portal",
            "¿Admin portal va en mismo repo frontend/ (carpeta app/admin) o repo aparte?",
            "Martí+Carles",
            "open",
            "Locutor 3 sugirió repos separados pero sin decisión.",
        ],
        [
            "OQ-003",
            TODAY,
            "SSO providers",
            "¿Google + Apple confirmados en R01.C04? ¿Microsoft también (B2B)?",
            "Martí",
            "open",
            "",
        ],
    ],
)

wb.save(OUT)
print(f"OK -> {OUT}")
