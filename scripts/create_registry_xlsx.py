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
    ["TrainingView Frontend - Registro operativo del desarrollo web-desktop."],
    [""],
    ["Fuente unica de verdad: frontend/docs/registry.json"],
    ["Este Excel se regenera desde ese JSON via `python frontend/scripts/create_registry_xlsx.py`."],
    [""],
    ["Hojas:"],
    ["  01_PAGES              - Paginas de la app (PAGE-*)"],
    ["  02_COMPONENTS         - Componentes (CMP-*)"],
    ["  03_API_CONTRACTS      - Endpoints + DTOs (API-* / DTO-*)"],
    ["  04_MOCK_FIXTURES      - JSON mocks (MOCK-*)"],
    ["  05_FLOWS              - Transiciones entre frames (FLW-*)"],
    ["  06_JIRA_MAP           - Issues activos Jira con parent + status"],
    ["  07_DEPENDENCIES_BACK  - Lo que necesitamos del backend para cada contrato"],
    ["  08_CHANGELOG          - Registro de cambios"],
    ["  09_OPEN_QUESTIONS     - Preguntas abiertas al equipo"],
    ["  10_EPIC_STRUCTURE     - Resumen 6 epics funcionales + breakdown por tipo (NEW 2026-04-26)"],
    [""],
    [f"Version: 0.3.0 - Actualizado: {TODAY}"],
    ["Mantenido por: frontend-team"],
    [""],
    ["Naming convention completo: frontend/docs/FRONTEND_ID_SCHEMA.md"],
    ["Doctrina API-ready: frontend/docs/FRONT_API_CONTRACTS.md"],
    ["Spec Jira: frontend/docs/JIRA_TASK_SPEC.md"],
    ["Estructura epics por bloque funcional (no por fase) - 2026-04-26 reorg"],
]
for r in readme:
    ws.append(r)
ws.column_dimensions["A"].width = 100
ws["A1"].font = Font(bold=True, size=14, color="1E40AF")

# 01_PAGES
pages_rows = [
    ["PAGE-R001.C001-home-default", "R001.C001", "Landing / Home publico", "app/(landing)/page.tsx", "/", "public", "fase-3-implemented", "YYxnM1ZL3VM9VXW3c0NPYj (node 8454:6)", "Figma canonico. TopBar + Hero + Features x6 + Sports x8 + Audiences x3 + Testimonials + FinalCTA + Footer."],
    ["PAGE-R07-home-default", "R07", "Home / Dashboard (protegido)", "app/(app)/inicio/page.tsx", "/inicio", "authenticated", "fase-2-skeleton", "YYxnM1ZL3VM9VXW3c0NPYj", "Hero + 4 stats + widgets placeholder. Movido de / a /inicio. API data en Fase 4+."],
    ["ROUTE-logout-server", "-", "/logout (server route)", "app/logout/route.ts", "/logout", "public", "fase-3-implemented", "-", "Server-side: limpia cookie + redirige a /?logout=1. Consumido por AvatarMenu y bundle antiguo."],
    ["PAGE-R01.C01-login-default", "R01.C01", "Login Default (+ C02 Error + C04 SSO integrados)", "app/(auth)/login/page.tsx", "/login", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "Incluye error states y SSO buttons."],
    ["PAGE-R01.C03-login-magic-link", "R01.C03", "Login Magic Link", "app/(auth)/login/magic-link/page.tsx", "/login/magic-link", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "Request + sent state + cooldown."],
    ["PAGE-R01.C04-login-2fa", "R01.C04", "Login 2FA Input", "app/(auth)/login/2fa/page.tsx", "/login/2fa", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "OTP 6 digitos + recovery code link."],
    ["PAGE-R01.C06-register-role-select", "R01.C06", "Register Role Select", "app/(auth)/register/page.tsx", "/register", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "3 role cards."],
    ["PAGE-R01.C07-register-form", "R01.C07", "Register Form (+ C09 SSO + C12 Coupon + C13 License)", "app/(auth)/register/form/page.tsx", "/register/form", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "Email+pwd+T&C; coupon/license colapsables."],
    ["PAGE-R01.C08-register-verify-email", "R01.C08", "Register Email Verification", "app/(auth)/register/verify/page.tsx", "/register/verify", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "OTP 6 digitos + resend cooldown."],
    ["PAGE-R01.C16-recovery-request", "R01.C16", "Recovery Request (anti-enum)", "app/(auth)/recovery/page.tsx", "/recovery", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "Request + sent state."],
    ["PAGE-R01.C17-recovery-confirm", "R01.C17", "Recovery Confirm", "app/(auth)/recovery/confirm/page.tsx", "/recovery/confirm", "public", "fase-1-implemented", "YYxnM1ZL3VM9VXW3c0NPYj", "Set new password from link token."],
]
add_sheet(
    wb,
    "01_PAGES",
    [("PAGE_ID", 40), ("FRAME_ID", 14), ("NAME", 40), ("FILE", 44), ("ROUTE", 24), ("ROLE_ACCESS", 18), ("STATUS", 22), ("FIGMA_URL", 28), ("NOTES", 50)],
    pages_rows,
)

# 02_COMPONENTS
cmps_rows = [
    ["CMP-R001.C001-LND-TopBar", "R001.C001", "LND", "TopBar", "components/landing/top-bar.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "Sticky header publico con logo + nav + CTA login/register."],
    ["CMP-R001.C001-LND-Hero", "R001.C001", "LND", "Hero", "components/landing/hero.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "Headline display + 2 CTAs + preview dashboard mockup."],
    ["CMP-R001.C001-LND-Features", "R001.C001", "LND", "Features", "components/landing/features.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "6 feature cards (SIKU AI, Calendario, Analytics, Train-Link, Social, Multi-deporte)."],
    ["CMP-R001.C001-LND-SportsStrip", "R001.C001", "LND", "SportsStrip", "components/landing/sports-strip.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "8 deportes soportados (running, trail, ciclismo, natacion, fuerza, yoga, triatlon, escalada)."],
    ["CMP-R001.C001-LND-Audiences", "R001.C001", "LND", "Audiences", "components/landing/audiences.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "3 audience cards (Deportistas, Entrenadores, Clubs)."],
    ["CMP-R001.C001-LND-Testimonials", "R001.C001", "LND", "Testimonials", "components/landing/testimonials.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "3 quotes de pioneros beta."],
    ["CMP-R001.C001-LND-FinalCTA", "R001.C001", "LND", "FinalCTA", "components/landing/final-cta.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "Dark hero con CTA dual Empieza gratis / Solicitar demo."],
    ["CMP-R001.C001-LND-Footer", "R001.C001", "LND", "Footer", "components/landing/footer.tsx", "PAGE-R001.C001-home-default", "fase-3-implemented", "Footer 4 columnas (Producto, Empresa, Soporte, Legal) + socials + status."],
    ["CMP-R06-NAV-AppShell", "R06", "NAV", "AppShell", "components/nav/app-shell.tsx", "todas rutas protegidas", "fase-2-implemented", "Sidebar + Header + overlays orquestrados."],
    ["CMP-R06-NAV-Sidebar", "R06", "NAV", "Sidebar", "components/nav/sidebar.tsx", "CMP-R06-NAV-AppShell", "fase-2-implemented", "3 secciones, 25+ items, acordeones, badges, tints."],
    ["CMP-R06-NAV-Header", "R06", "NAV", "Header", "components/nav/header.tsx", "CMP-R06-NAV-AppShell", "fase-2-implemented", "Crumb + search + lang + theme + notifs + avatar."],
    ["CMP-R06-FLOAT-ThemePicker", "R06", "FLOAT", "ThemePicker", "components/nav/theme-picker.tsx", "CMP-R06-NAV-Header", "fase-2-implemented", "Rueda radial 8 brand themes."],
    ["CMP-R06-FLOAT-CommandPalette", "R06", "FLOAT", "CommandPalette", "components/nav/cmdk.tsx", "CMP-R06-NAV-AppShell", "fase-2-implemented", "Cmd+K global search de rutas."],
    ["CMP-R06-FLOAT-NotifPanel", "R06", "FLOAT", "NotifPanel", "components/nav/notif-panel.tsx", "CMP-R06-NAV-AppShell", "fase-2-implemented", "Slide-over 400px con notifs agrupadas por dia."],
    ["CMP-R06-FLOAT-AvatarMenu", "R06", "FLOAT", "AvatarMenu", "components/nav/avatar-menu.tsx", "CMP-R06-NAV-AppShell", "fase-2-implemented", "Menu perfil + settings + logout."],
    ["CMP-R07-DASH-StatCard", "R07", "DASH", "StatCard", "components/dashboard/stat-card.tsx", "PAGE-R07-home-default", "fase-2-implemented", "KPI card con delta tone."],
    ["CMP-R07-DASH-WidgetCard", "R07", "DASH", "WidgetCard", "components/dashboard/widget-card.tsx", "PAGE-R07-home-default", "fase-2-implemented", "Card generico con header + icon + actions."],
    ["CMP-R01-AUTH-PublicLayout", "R01", "AUTH", "PublicLayout", "app/(auth)/layout.tsx", "todas las pages /login|/register|/recovery", "fase-0-seed", ""],
    ["CMP-R01.C01-AUTH-LoginForm", "R01.C01", "AUTH", "LoginForm", "components/auth/login-form.tsx", "PAGE-R01.C01-login-default", "fase-1-implemented", "react-hook-form + Zod + SSO + error states."],
    ["CMP-R01.C04-AUTH-SsoGoogle", "R01.C04", "AUTH", "SsoGoogle", "components/ui/social-button.tsx", "Login + Register", "fase-1-implemented", ""],
    ["CMP-R01.C04-AUTH-SsoApple", "R01.C04", "AUTH", "SsoApple", "components/ui/social-button.tsx", "Login + Register", "fase-1-implemented", ""],
    ["CMP-R01.C03-AUTH-MagicLinkForm", "R01.C03", "AUTH", "MagicLinkForm", "components/auth/magic-link-form.tsx", "PAGE-R01.C03-login-magic-link", "fase-1-implemented", "Request + sent state."],
    ["CMP-R01.C04-AUTH-TwoFaForm", "R01.C04", "AUTH", "TwoFaForm", "components/auth/two-fa-form.tsx", "PAGE-R01.C04-login-2fa", "fase-1-implemented", "OtpInput + attempts counter."],
    ["CMP-R01.C06-AUTH-RoleSelect", "R01.C06", "AUTH", "RoleSelect", "components/auth/role-select.tsx", "PAGE-R01.C06-register-role-select", "fase-1-implemented", "3 cards; atleta, coach, org."],
    ["CMP-R01.C07-AUTH-RegisterForm", "R01.C07", "AUTH", "RegisterForm", "components/auth/register-form.tsx", "PAGE-R01.C07-register-form", "fase-1-implemented", "Zod + T&C + coupon/license optional."],
    ["CMP-R01.C08-AUTH-VerifyEmailForm", "R01.C08", "AUTH", "VerifyEmailForm", "components/auth/verify-email-form.tsx", "PAGE-R01.C08-register-verify-email", "fase-1-implemented", "OtpInput + resend cooldown."],
    ["CMP-R01.C16-AUTH-RecoveryRequestForm", "R01.C16", "AUTH", "RecoveryRequestForm", "components/auth/recovery-request-form.tsx", "PAGE-R01.C16-recovery-request", "fase-1-implemented", "Anti-enum response."],
    ["CMP-R01.C17-AUTH-RecoveryConfirmForm", "R01.C17", "AUTH", "RecoveryConfirmForm", "components/auth/recovery-confirm-form.tsx", "PAGE-R01.C17-recovery-confirm", "fase-1-implemented", "Token from URL; expired/invalid error states."],
    ["CMP-UI-Button", "-", "UI", "Button", "components/ui/button.tsx", "transversal", "fase-1-implemented", "cva variants: primary/secondary/ghost/danger/link."],
    ["CMP-UI-Input", "-", "UI", "Input", "components/ui/input.tsx", "transversal", "fase-1-implemented", "invalid prop, ARIA."],
    ["CMP-UI-PasswordField", "-", "UI", "PasswordField", "components/ui/password-field.tsx", "transversal", "fase-1-implemented", "Eye toggle."],
    ["CMP-UI-OtpInput", "-", "UI", "OtpInput", "components/ui/otp-input.tsx", "transversal", "fase-1-implemented", "6-digit OTP with paste + arrows."],
    ["CMP-UI-SocialButton", "-", "UI", "SocialButton", "components/ui/social-button.tsx", "transversal", "fase-1-implemented", "Google + Apple icons."],
    ["CMP-UI-Divider", "-", "UI", "Divider", "components/ui/divider.tsx", "transversal", "fase-1-implemented", ""],
    ["CMP-UI-Checkbox", "-", "UI", "Checkbox", "components/ui/checkbox.tsx", "transversal", "fase-1-implemented", ""],
    ["CMP-UI-FormField", "-", "UI", "FormField", "components/ui/form-field.tsx", "transversal", "fase-1-implemented", "Label + error + hint."],
    ["CMP-UI-AuthCard", "-", "UI", "AuthCard", "components/ui/form-field.tsx", "transversal", "fase-1-implemented", "Card wrapper for auth pages."],
    ["CMP-UI-Alert", "-", "UI", "Alert", "components/ui/alert.tsx", "transversal", "fase-1-implemented", "4 tones: danger/warn/success/info."],
]
add_sheet(
    wb,
    "02_COMPONENTS",
    [("CMP_ID", 42), ("FRAME_ID", 14), ("DOMAIN", 10), ("NAME", 24), ("FILE", 44), ("USED_BY_PAGES", 44), ("STATUS", 22), ("NOTES", 50)],
    cmps_rows,
)

# 03_API_CONTRACTS
apis_rows = [
    ["API-POST-auth-login", "POST", "/auth/login", "DTO-AuthLoginRequest", "DTO-AuthLoginResponse", "MOCK-auth-login-success", "lib/api/contracts/auth.contract.ts", "R01.C01", "mocked", "Returns requires_2fa."],
    ["API-POST-auth-logout", "POST", "/auth/logout", "-", "-", "-", "lib/api/contracts/auth.contract.ts", "R06,R07", "mocked", "204 en prod."],
    ["API-GET-auth-current-user", "GET", "/auth/me", "-", "DTO-AuthCurrentUser", "MOCK-auth-current-user", "lib/api/contracts/auth.contract.ts", "R07", "mocked", ""],
    ["API-POST-auth-magic-link", "POST", "/auth/magic-link", "DTO-AuthMagicLinkRequest", "DTO-AuthMagicLinkResponse", "MOCK-auth-magic-link-sent", "lib/api/contracts/auth.contract.ts", "R01.C03", "mocked", "Anti-enum: same response always."],
    ["API-POST-auth-sso-start", "POST", "/auth/sso/start", "DTO-AuthSsoStartRequest", "DTO-AuthSsoStartResponse", "MOCK-auth-sso-start", "lib/api/contracts/auth.contract.ts", "R01.C01,R01.C07", "mocked", "Returns redirect_url."],
    ["API-POST-auth-register", "POST", "/auth/register", "DTO-AuthRegisterRequest", "DTO-AuthRegisterResponse", "MOCK-auth-register-success", "lib/api/contracts/auth.contract.ts", "R01.C07", "mocked", "No token hasta verify-email."],
    ["API-POST-auth-verify-email", "POST", "/auth/verify-email", "DTO-AuthVerifyEmailRequest", "DTO-AuthVerifyEmailResponse", "MOCK-auth-verify-email-success", "lib/api/contracts/auth.contract.ts", "R01.C08", "mocked", "Code 6 digits."],
    ["API-POST-auth-resend-verification", "POST", "/auth/resend-verification", "DTO-AuthResendVerificationRequest", "DTO-AuthResendVerificationResponse", "-", "lib/api/contracts/auth.contract.ts", "R01.C08", "mocked", "Cooldown 60s."],
    ["API-POST-auth-recovery-request", "POST", "/auth/recovery/request", "DTO-AuthRecoveryRequest", "DTO-AuthRecoveryRequestResponse", "MOCK-auth-recovery-sent", "lib/api/contracts/auth.contract.ts", "R01.C16", "mocked", "Anti-enum."],
    ["API-POST-auth-recovery-confirm", "POST", "/auth/recovery/confirm", "DTO-AuthRecoveryConfirmRequest", "DTO-AuthRecoveryConfirmResponse", "MOCK-auth-recovery-confirm-success", "lib/api/contracts/auth.contract.ts", "R01.C17", "mocked", "Token from URL."],
    ["API-POST-auth-2fa-verify", "POST", "/auth/2fa/verify", "DTO-Auth2faVerifyRequest", "DTO-Auth2faVerifyResponse", "MOCK-auth-2fa-verify-success", "lib/api/contracts/auth.contract.ts", "R01.C04", "mocked", "6-digit TOTP."],
    ["API-POST-auth-2fa-recovery", "POST", "/auth/2fa/recovery", "DTO-Auth2faRecoveryRequest", "DTO-Auth2faVerifyResponse", "-", "lib/api/contracts/auth.contract.ts", "R01.C04", "mocked", "Recovery code fallback."],
]
add_sheet(
    wb,
    "03_API_CONTRACTS",
    [("API_ID", 34), ("METHOD", 10), ("PATH", 28), ("DTO_REQUEST", 30), ("DTO_RESPONSE", 30), ("MOCK_ID", 32), ("FILE", 44), ("USED_BY_FRAMES", 22), ("STATUS", 14), ("NOTES", 40)],
    apis_rows,
)

# 04_MOCK_FIXTURES
mocks_rows = [
    ["MOCK-auth-login-success", "lib/api/mocks/fixtures/auth/login-success.json", "DTO-AuthLoginResponse", "success", "API-POST-auth-login", "active", ""],
    ["MOCK-auth-login-requires-2fa", "lib/api/mocks/fixtures/auth/login-requires-2fa.json", "DTO-AuthLoginResponse", "requires_2fa", "API-POST-auth-login", "active", "Trigger: email 2fa@*."],
    ["MOCK-auth-current-user", "lib/api/mocks/fixtures/auth/current-user.json", "DTO-AuthCurrentUser", "success", "API-GET-auth-current-user", "active", ""],
    ["MOCK-auth-magic-link-sent", "lib/api/mocks/fixtures/auth/magic-link-sent.json", "DTO-AuthMagicLinkResponse", "sent", "API-POST-auth-magic-link", "active", ""],
    ["MOCK-auth-sso-start", "lib/api/mocks/fixtures/auth/sso-start.json", "DTO-AuthSsoStartResponse", "success", "API-POST-auth-sso-start", "active", ""],
    ["MOCK-auth-register-success", "lib/api/mocks/fixtures/auth/register-success.json", "DTO-AuthRegisterResponse", "success", "API-POST-auth-register", "active", ""],
    ["MOCK-auth-verify-email-success", "lib/api/mocks/fixtures/auth/verify-email-success.json", "DTO-AuthVerifyEmailResponse", "success", "API-POST-auth-verify-email", "active", ""],
    ["MOCK-auth-recovery-sent", "lib/api/mocks/fixtures/auth/recovery-sent.json", "DTO-AuthRecoveryRequestResponse", "sent", "API-POST-auth-recovery-request", "active", ""],
    ["MOCK-auth-recovery-confirm-success", "lib/api/mocks/fixtures/auth/recovery-confirm-success.json", "DTO-AuthRecoveryConfirmResponse", "reset", "API-POST-auth-recovery-confirm", "active", ""],
    ["MOCK-auth-2fa-verify-success", "lib/api/mocks/fixtures/auth/2fa-verify-success.json", "DTO-Auth2faVerifyResponse", "verified", "API-POST-auth-2fa-verify", "active", ""],
]
add_sheet(
    wb,
    "04_MOCK_FIXTURES",
    [("MOCK_ID", 34), ("FIXTURE_FILE", 54), ("CONTRACT_DTO", 30), ("SCENARIO", 16), ("USED_BY_API", 34), ("STATUS", 14), ("NOTES", 40)],
    mocks_rows,
)

# 05_FLOWS
flows_rows = [
    ["FLW-R01.C01-login-to-home", "R01.C01", "R07", "submit LoginForm valid, requires_2fa=false", "setMockAuth(true) + useAuthStore.login", "active"],
    ["FLW-R01.C01-login-to-error", "R01.C01", "R01.C01", "loginRequest throws", "set errorKind", "active"],
    ["FLW-R01.C01-login-to-2fa", "R01.C01", "R01.C04", "requires_2fa=true", "router.push('/login/2fa?challenge=...')", "active"],
    ["FLW-R01.C01-to-magic-link", "R01.C01", "R01.C03", "click link", "-", "active"],
    ["FLW-R01.C01-to-recovery", "R01.C01", "R01.C16", "click '¿Olvidaste?'", "-", "active"],
    ["FLW-R01.C01-to-register", "R01.C01", "R01.C06", "click 'Registrate'", "-", "active"],
    ["FLW-R01.C03-magic-link-sent", "R01.C03", "R01.C03", "submit MagicLinkForm", "show sent + cooldown", "active"],
    ["FLW-R01.C04-2fa-to-home", "R01.C04", "R07", "submit OTP valid", "login + router.push('/')", "active"],
    ["FLW-R01.C06-to-register-form", "R01.C06", "R01.C07", "select role card", "registerStore.setRole + push('/register/form')", "active"],
    ["FLW-R01.C07-to-verify-email", "R01.C07", "R01.C08", "submit RegisterForm valid", "registerStore.setAfterRegister + push('/register/verify')", "active"],
    ["FLW-R01.C07-to-sso-redirect", "R01.C07", "external", "click SSO", "window.location = redirect_url", "active"],
    ["FLW-R01.C08-verify-to-home", "R01.C08", "R07", "submit code valid", "login + registerStore.reset + push('/')", "active"],
    ["FLW-R01.C16-recovery-sent", "R01.C16", "R01.C16", "submit RecoveryRequestForm", "show sent + cooldown", "active"],
    ["FLW-R01.C17-reset-to-home", "R01.C17", "R07", "submit RecoveryConfirmForm valid", "login + router.push('/')", "active"],
    ["FLW-R06-logout-to-login", "R07", "R01.C01", "click LogoutButton", "clearMockAuth + useAuthStore.logout + push('/login')", "active"],
]
add_sheet(
    wb,
    "05_FLOWS",
    [("FLOW_ID", 36), ("FROM_FRAME", 14), ("TO_FRAME", 14), ("TRIGGER", 44), ("SIDE_EFFECTS", 60), ("STATUS", 14)],
    flows_rows,
)

# 06_JIRA_MAP — todos los issues activos (72) post-reorg 2026-04-26
JIRA_BASE = "https://trainingview.atlassian.net/browse/"
jira_rows = [
    # EPIC R000 — Setup Frontend & Infra (TV-1)
    ["TV-1", "Epic", "-", "EPIC R000 — Setup Frontend Next.js & Infra base", "REFINEMENT BACKLOG", JIRA_BASE + "TV-1"],
    ["TV-2", "User Story", "TV-1", "Simular ciclo completo Login → Home → Logout con mock auth", "REFINEMENT BACKLOG", JIRA_BASE + "TV-2"],
    ["TV-3", "Technical Task", "TV-1", "Scaffold Next.js 15 + TS strict + Tailwind 4 en frontend/", "PENDING RELEASE", JIRA_BASE + "TV-3"],
    ["TV-4", "Technical Task", "TV-1", "Capa API-ready: contratos Zod + MSW + fixtures (auth seed)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-4"],
    ["TV-5", "Technical Task", "TV-1", "Middleware mock auth + session helpers + Zustand store", "REFINEMENT BACKLOG", JIRA_BASE + "TV-5"],
    ["TV-6", "Technical Task", "TV-1", "Documentación: FRONTEND_ID_SCHEMA.md + FRONT_API_CONTRACTS.md + registry.json", "REFINEMENT BACKLOG", JIRA_BASE + "TV-6"],
    ["TV-7", "Technical Task", "TV-1", "Crear TrainingView_Frontend_Registry.xlsx (9 hojas)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-7"],
    ["TV-8", "Technical Task", "TV-1", "Initial commit + push a rama destrozos_marti", "REFINEMENT BACKLOG", JIRA_BASE + "TV-8"],
    ["TV-9", "Enabler", "TV-1", "Configurar Husky + commitlint + lint-staged (pre-commit quality gate)", "Borrador", JIRA_BASE + "TV-9"],
    ["TV-50", "Enabler", "TV-1", "Enabler: next-intl activación + messages.ts ES base + ES/EN/CA prep", "Borrador", JIRA_BASE + "TV-50"],
    ["TV-51", "Enabler", "TV-1", "Enabler: registry-validate script + pre-commit hook + CI gate", "Borrador", JIRA_BASE + "TV-51"],
    ["TV-52", "Enabler", "TV-1", "Enabler: data-page-id + data-component-id audit + ESLint custom rule", "Borrador", JIRA_BASE + "TV-52"],
    # EPIC R001 — Auth & Landing (TV-10)
    ["TV-10", "Epic", "-", "EPIC R001 — Auth & Landing pública (login, register, recovery, 2FA, OAuth, RGPD)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-10"],
    ["TV-11", "User Story", "TV-10", "Iniciar sesión R01.C01 con email+password, SSO, magic link y 2FA", "REFINEMENT BACKLOG", JIRA_BASE + "TV-11"],
    ["TV-12", "User Story", "TV-10", "Crear cuenta con role select + email/password + SSO + verificación email", "REFINEMENT BACKLOG", JIRA_BASE + "TV-12"],
    ["TV-13", "User Story", "TV-10", "Recuperar contraseña con anti-enumeración + enlace + nueva contraseña", "REFINEMENT BACKLOG", JIRA_BASE + "TV-13"],
    ["TV-14", "Technical Task", "TV-10", "Extender auth.contract.ts con 8 endpoints nuevos (magic-link, SSO, register, verify-email, recovery, 2FA)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-14"],
    ["TV-15", "Technical Task", "TV-10", "MSW handlers + fixtures JSON para 10 scenarios auth (happy + error paths)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-15"],
    ["TV-16", "Technical Task", "TV-10", "Primitivos UI reutilizables (Button cva, Input, PasswordField, OtpInput, SocialButton, Checkbox, Alert, FormField, AuthCard, Divider)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-16"],
    ["TV-17", "Spike", "TV-10", "Validar compliance GDPR + cookies en el flujo auth (T&C, Privacidad, marketing opt-in)", "Borrador", JIRA_BASE + "TV-17"],
    ["TV-18", "Enabler", "TV-10", "Playwright E2E setup + smoke test ciclo login→home→logout", "Borrador", JIRA_BASE + "TV-18"],
    ["TV-19", "Technical Task", "TV-10", "Actualizar registry.json + Excel + FRONT_API_CONTRACTS.md con Fase 1", "REFINEMENT BACKLOG", JIRA_BASE + "TV-19"],
    ["TV-26", "User Story", "TV-10", "Ver Landing R001.C001 al aterrizar o tras Logout (puente a Login/Register)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-26"],
    ["TV-27", "Technical Task", "TV-10", "Refactor routing: / = Landing público + /inicio = Dashboard protegido + middleware v2.1", "REFINEMENT BACKLOG", JIRA_BASE + "TV-27"],
    ["TV-28", "Error", "TV-10", "Fix: botón 'Cerrar sesión' del bundle antiguo no hacía nada (div sin onClick)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-28"],
    ["TV-30", "User Story", "TV-10", "Redesign signature R001.C001 + nuevo logo CMP-LOGO-TRAININGVIEW", "Borrador", JIRA_BASE + "TV-30"],
    ["TV-34", "Spike", "TV-10", "Spike: SSO real provider election (Google + Apple + Microsoft)", "Borrador", JIRA_BASE + "TV-34"],
    ["TV-36", "User Story", "TV-10", "Login 2FA con recovery code (página /login/2fa/recovery faltante)", "Borrador", JIRA_BASE + "TV-36"],
    ["TV-41", "User Story", "TV-10", "Callbacks OAuth + Magic Link (stub frontend con MSW)", "Borrador", JIRA_BASE + "TV-41"],
    ["TV-42", "User Story", "TV-10", "Login + Register con Microsoft (Azure AD / MSA)", "Borrador", JIRA_BASE + "TV-42"],
    ["TV-43", "User Story", "TV-10", "Compliance RGPD edad mín 14 en register form (dob field)", "Borrador", JIRA_BASE + "TV-43"],
    ["TV-44", "User Story", "TV-10", "Anti-bot reCAPTCHA v3 en login + register + recovery + magic-link", "Borrador", JIRA_BASE + "TV-44"],
    ["TV-45", "User Story", "TV-10", "Cookie tv_mock_auth httpOnly + secure en producción", "Borrador", JIRA_BASE + "TV-45"],
    ["TV-46", "User Story", "TV-10", "Email verify ofrece link clickable alternativo (no solo OTP)", "Borrador", JIRA_BASE + "TV-46"],
    ["TV-47", "User Story", "TV-10", "Form contact con backend real + endpoint /public/contact", "Borrador", JIRA_BASE + "TV-47"],
    ["TV-48", "Enabler", "TV-10", "Enabler: Playwright config + 12 specs e2e auth (R001)", "Borrador", JIRA_BASE + "TV-48"],
    ["TV-49", "Enabler", "TV-10", "Enabler: Storybook setup + 8 stories componentes auth", "Borrador", JIRA_BASE + "TV-49"],
    ["TV-53", "Technical Task", "TV-10", "frontend(R01.Cxxx-2fa-recovery): página /login/2fa/recovery + form recovery_code", "Borrador", JIRA_BASE + "TV-53"],
    ["TV-54", "Technical Task", "TV-10", "frontend(CMP-R01.C04-AUTH-TwoFaForm): añadir link 'Usar recovery code'", "Borrador", JIRA_BASE + "TV-54"],
    ["TV-59", "Technical Task", "TV-10", "frontend(R01.C08-VerifyEmailForm): cambiar redirect post-verified a /onboarding", "Borrador", JIRA_BASE + "TV-59"],
    ["TV-64", "Technical Task", "TV-10", "backend+frontend(DTO-AuthRegisterRequest): añadir dob + age ≥14 RGPD validation", "Borrador", JIRA_BASE + "TV-64"],
    ["TV-65", "Technical Task", "TV-10", "infra(middleware): cookie httpOnly:true + secure:true en NODE_ENV=production", "Borrador", JIRA_BASE + "TV-65"],
    ["TV-66", "Technical Task", "TV-10", "backend+frontend(API-POST-public-contact): contrato Zod + handler MSW + integración ContactForm", "Borrador", JIRA_BASE + "TV-66"],
    # EPIC R006 — Shell & Navigation (TV-20)
    ["TV-20", "Epic", "-", "EPIC R006 — Shell & Navigation (Sidebar + Header + Cmd+K + Themes + Overlays)", "REFINEMENT BACKLOG", JIRA_BASE + "TV-20"],
    ["TV-21", "User Story", "TV-20", "Navegar por la app con Sidebar + Header + Cmd+K + 8 temas", "REFINEMENT BACKLOG", JIRA_BASE + "TV-21"],
    ["TV-22", "Technical Task", "TV-20", "Portar theme system (8 brands) + icon library + nav config desde bundle JSX a TS tipado", "REFINEMENT BACKLOG", JIRA_BASE + "TV-22"],
    ["TV-23", "Technical Task", "TV-20", "Implementar overlays: Cmd+K, NotifPanel, AvatarMenu, ThemePicker radial", "REFINEMENT BACKLOG", JIRA_BASE + "TV-23"],
    ["TV-74", "Subtarea", "TV-23", "Implementar CommandPalette Cmd+K (CMP-R06-FLOAT-CommandPalette)", "Borrador", JIRA_BASE + "TV-74"],
    ["TV-75", "Subtarea", "TV-23", "Implementar NotifPanel slide-over (CMP-R06-FLOAT-NotifPanel)", "Borrador", JIRA_BASE + "TV-75"],
    ["TV-76", "Subtarea", "TV-23", "Implementar AvatarMenu dropdown (CMP-R06-FLOAT-AvatarMenu)", "Borrador", JIRA_BASE + "TV-76"],
    ["TV-77", "Subtarea", "TV-23", "Implementar ThemePicker radial (CMP-R06-FLOAT-ThemePicker)", "Borrador", JIRA_BASE + "TV-77"],
    # EPIC R004 — Onboarding Atleta (TV-67)
    ["TV-67", "Epic", "-", "EPIC R004 — Onboarding Atleta (Welcome + Perfil + Deportes + Objetivo + Equipo)", "Borrador", JIRA_BASE + "TV-67"],
    ["TV-35", "Spike", "TV-67", "Spike: backend lógica user_role_assignments post-verify-email vs onboarding R004", "Borrador", JIRA_BASE + "TV-35"],
    ["TV-37", "User Story", "TV-67", "Onboarding atleta inicial post-registro (R004.C001-C005)", "Borrador", JIRA_BASE + "TV-37"],
    ["TV-38", "User Story", "TV-67", "Skip onboarding y entrar a /inicio con banner persistente", "Borrador", JIRA_BASE + "TV-38"],
    ["TV-55", "Technical Task", "TV-67", "infra(middleware): proteger /onboarding/* (auth + !onboarding_completed)", "Borrador", JIRA_BASE + "TV-55"],
    ["TV-56", "Technical Task", "TV-67", "backend(onboarding.contract.ts): 6 contratos Zod onboarding (profile, sports, objective, equipment, complete, skip)", "Borrador", JIRA_BASE + "TV-56"],
    ["TV-57", "Technical Task", "TV-67", "frontend(R004.C001): página /onboarding Welcome-Atleta + skip link", "Borrador", JIRA_BASE + "TV-57"],
    ["TV-58", "Technical Task", "TV-67", "frontend(R004.C002-C005): 4 pages onboarding (perfil, deportes, objetivo, equipo)", "Borrador", JIRA_BASE + "TV-58"],
    ["TV-70", "Subtarea", "TV-58", "Implementar página /onboarding/perfil R004.C002 (name, dob, género, país)", "Borrador", JIRA_BASE + "TV-70"],
    ["TV-71", "Subtarea", "TV-58", "Implementar página /onboarding/deportes R004.C003 (multi-select 8 deportes)", "Borrador", JIRA_BASE + "TV-71"],
    ["TV-72", "Subtarea", "TV-58", "Implementar página /onboarding/objetivo R004.C004 (objetivo + nivel)", "Borrador", JIRA_BASE + "TV-72"],
    ["TV-73", "Subtarea", "TV-58", "Implementar página /onboarding/equipo R004.C005 (equipamiento opcional + complete)", "Borrador", JIRA_BASE + "TV-73"],
    # EPIC R007 — Home Dashboard (TV-68)
    ["TV-68", "Epic", "-", "EPIC R007 — Home Dashboard (Hero + StatCards + WidgetCards + tokens compliance)", "Borrador", JIRA_BASE + "TV-68"],
    ["TV-24", "Technical Task", "TV-68", "Home/Dashboard R07 skeleton: hero + 4 StatCards + WidgetCards placeholder", "REFINEMENT BACKLOG", JIRA_BASE + "TV-24"],
    ["TV-40", "User Story", "TV-68", "Dashboard /inicio R007 placeholder real con tokens correctos", "Borrador", JIRA_BASE + "TV-40"],
    ["TV-63", "Technical Task", "TV-68", "frontend(R007-Dashboard): refactor StatCard + WidgetCard a tokens 100% + marca [mock]", "Borrador", JIRA_BASE + "TV-63"],
    # EPIC R-admin — Admin Portal (TV-69)
    ["TV-69", "Epic", "-", "EPIC R-admin — Admin Portal (subdomain admin.trainingview.dev + login estricto anti-enum)", "Borrador", JIRA_BASE + "TV-69"],
    ["TV-39", "User Story", "TV-69", "Login admin estricto anti-enum en subdomain (Spike + stub)", "Borrador", JIRA_BASE + "TV-39"],
    ["TV-60", "Technical Task", "TV-69", "infra(subdomain rewrite): admin.trainingview.dev → app/(auth-admin)/", "Borrador", JIRA_BASE + "TV-60"],
    ["TV-61", "Technical Task", "TV-69", "frontend(R-admin.C001): página /admin/login estricta + layout admin", "Borrador", JIRA_BASE + "TV-61"],
    ["TV-62", "Technical Task", "TV-69", "backend(API-POST-auth-admin-login): contrato Zod + handler MSW anti-enum", "Borrador", JIRA_BASE + "TV-62"],
]
add_sheet(
    wb,
    "06_JIRA_MAP",
    [("JIRA_KEY", 12), ("ISSUE_TYPE", 16), ("PARENT", 12), ("SUMMARY", 90), ("STATUS", 22), ("URL", 50)],
    jira_rows,
)

# 07_DEPENDENCIES_BACK
deps_rows = [
    ["API-POST-auth-login", "POST /auth/login devuelve user+token+requires_2fa. Validar email+password contra hash; incrementar contador intentos; tras 5 -> account_blocked 15min.", "Y", "", "pending-back", "Anti-enum."],
    ["API-POST-auth-logout", "POST /auth/logout invalida refresh token server-side.", "Y", "", "pending-back", ""],
    ["API-GET-auth-current-user", "GET /auth/me devuelve user autenticado desde JWT.", "Y", "", "pending-back", ""],
    ["API-POST-auth-magic-link", "POST /auth/magic-link genera token de 1 uso, envia email, devuelve misma respuesta existe/no existe.", "Y", "", "pending-back", "Anti-enum obligatorio."],
    ["API-POST-auth-sso-start", "POST /auth/sso/start inicia flow OAuth con provider, genera state CSRF, devuelve redirect_url.", "Y", "", "pending-back", "Google + Apple OAuth apps."],
    ["API-POST-auth-register", "POST /auth/register crea usuario no-verificado, envia codigo verificacion. role, coupon_code, license_code todos opcionales.", "Y", "", "pending-back", "T&C + Privacy obligatorios (GDPR)."],
    ["API-POST-auth-verify-email", "POST /auth/verify-email valida codigo 6 digitos, activa cuenta, emite JWT.", "Y", "", "pending-back", ""],
    ["API-POST-auth-resend-verification", "POST /auth/resend-verification reenvia codigo con cooldown 60s.", "Y", "", "pending-back", ""],
    ["API-POST-auth-recovery-request", "POST /auth/recovery/request genera token 1 uso, envia enlace email, devuelve misma respuesta siempre.", "Y", "", "pending-back", "Anti-enum."],
    ["API-POST-auth-recovery-confirm", "POST /auth/recovery/confirm valida token, actualiza password, emite JWT.", "Y", "", "pending-back", "Token expires en 60 min."],
    ["API-POST-auth-2fa-verify", "POST /auth/2fa/verify valida TOTP 6 digitos contra secret del usuario.", "Y", "", "pending-back", "challenge_token de login response."],
    ["API-POST-auth-2fa-recovery", "POST /auth/2fa/recovery valida uno de 10 recovery codes, single-use.", "Y", "", "pending-back", ""],
]
add_sheet(
    wb,
    "07_DEPENDENCIES_BACK",
    [("API_ID", 34), ("BACKEND_REQUIREMENT", 80), ("CRITICAL", 10), ("JIRA_BACK", 14), ("STATUS", 16), ("NOTES", 44)],
    deps_rows,
)

# 08_CHANGELOG
chg_rows = [
    [f"CHG-{TODAY.replace('-', '')}-001", TODAY, "Marti + Claude", "FASE-0", "Setup inicial: Next.js 15 + TS strict + Tailwind 4 + MSW + TanStack + Zustand. Middleware mock auth + contratos auth.", "PAGE-R07, PAGE-R01.C01, API-POST-auth-login, API-POST-auth-logout, API-GET-auth-current-user"],
    [f"CHG-{TODAY.replace('-', '')}-002", TODAY, "Marti + Claude", "JIRA-SPEC", "Jira Task Spec fijado tras inspeccion metadata proyecto TV. Plantillas por tipo, labels, priority, Estado avance. Docs en frontend/docs/JIRA_TASK_SPEC.md.", "JIRA_TASK_SPEC.md"],
    [f"CHG-{TODAY.replace('-', '')}-003", TODAY, "Marti + Claude", "FASE-1", "R01 Auth completo desktop: Login+Error+MagicLink+SSO+2FA, Register+Verify+Coupon+License, Recovery+Confirm. 8 endpoints nuevos. 10 mock fixtures. 11 primitivos UI y auth. 15 flows. Typecheck limpio.", "R01.C01, R01.C03, R01.C04, R01.C06, R01.C07, R01.C08, R01.C16, R01.C17 + APIs + DTOs + MOCKs"],
    [f"CHG-{TODAY.replace('-', '')}-004", TODAY, "Marti + Claude", "FASE-2", "Migracion bundle trainingview-app/ a Next.js: R06 Shell completo (Sidebar 3 secciones + Header + 4 overlays) + R07 Home Dashboard skeleton. Sistema 8 themes radial. Icon library 50+ SVGs. Nav config tipado con 30+ rutas. CmdK global search. Typecheck limpio.", "R06, R07, CMP-R06-NAV-*, CMP-R06-FLOAT-*, CMP-R07-DASH-*, lib/nav/config.ts, lib/theme/themes.ts, components/ui/icon.tsx"],
    [f"CHG-{TODAY.replace('-', '')}-005", TODAY, "Marti + Claude", "FASE-3", "Figma-aligned routing refactor: / es Landing R001.C001 publico (NO Dashboard). Dashboard movido a /inicio. Logout redirige a Landing (NO directo a /login). Creado /logout server route que limpia cookie cross-origin. 8 componentes Landing (TopBar, Hero, Features, SportsStrip, Audiences, Testimonials, FinalCTA, Footer) basados en node Figma 8454:6. Middleware v2.1 con ?logout=1 bypass. Bundle antiguo parcheado. Descubierto 177 frames reales en Figma con nomenclatura R001-R006 (no R01).", "R001.C001, PAGE-R001.C001-home-default, CMP-R001.C001-LND-*, /logout route, FLW-logout-to-landing, FLW-R001.C001-to-login, FLW-R001.C001-to-register"],
]
add_sheet(
    wb,
    "08_CHANGELOG",
    [("CHG_ID", 22), ("DATE", 14), ("AUTHOR", 20), ("SCOPE", 20), ("DESCRIPTION", 90), ("RELATED_IDS", 70)],
    chg_rows,
)

# 09_OPEN_QUESTIONS
oq_rows = [
    ["OQ-001", TODAY, "i18n locales", "Que idiomas lanzamos con MVP ademas de castellano? (next-intl config).", "Marti", "open", ""],
    ["OQ-002", TODAY, "Admin portal", "Admin portal va en mismo repo frontend/ (carpeta app/admin) o repo aparte?", "Marti+Carles", "open", ""],
    ["OQ-003", TODAY, "SSO providers", "Google + Apple confirmados en R01.C04/C09? Microsoft tambien (B2B)?", "Marti", "open", ""],
    ["OQ-004", TODAY, "2FA apps", "Que apps TOTP soportamos? Solo TOTP estandar o push notifications tipo Authy/Duo?", "Marti+BE", "open", ""],
    ["OQ-005", TODAY, "Menor de edad", "Como detectamos y gestionamos menores en registro? (R01.C14 del UIUX Spec, no implementado aun).", "Marti+Legal", "open", "Pendiente Fase 1.5 o dedicado."],
    ["OQ-006", TODAY, "License KYC", "Que flujo sigue tras introducir license_code? Validacion sincrona o asincrona?", "Marti+BE", "open", ""],
    ["OQ-007", TODAY, "Captcha", "Activamos hCaptcha/Turnstile en login tras 3 intentos fallidos?", "Marti+Security", "open", ""],
    ["OQ-008", TODAY, "Roles mostrados", "En RoleSelect mostramos solo atleta/coach/org o tambien health_professional, business_owner, etc?", "Marti", "open", "Impacta UI R01.C06."],
]
add_sheet(
    wb,
    "09_OPEN_QUESTIONS",
    [("OQ_ID", 10), ("DATE", 12), ("TOPIC", 22), ("QUESTION", 80), ("OWNER", 18), ("STATUS", 12), ("RESOLUTION", 44)],
    oq_rows,
)

# 10_EPIC_STRUCTURE — vista alto nivel 6 epics funcionales (post-reorg 2026-04-26)
epic_rows = [
    ["TV-1", "R000", "Setup Frontend Next.js & Infra base", "infra+setup transversal", 11, 0, 8, 0, 0, 3, 0, "REFINEMENT BACKLOG", "Scaffold + tooling + docs base. TV-3 PENDING RELEASE."],
    ["TV-10", "R001", "Auth & Landing pública", "auth + landing + RGPD + reCAPTCHA + Microsoft SSO", 30, 9, 11, 0, 2, 3, 1, "REFINEMENT BACKLOG", "Bloque más grande. Cubre 12 SKUs canónicos + 2FA TOTP + 14 RGPD."],
    ["TV-20", "R006", "Shell & Navigation", "Sidebar + Header + Cmd+K + Themes + Overlays", 7, 1, 2, 4, 0, 0, 0, "REFINEMENT BACKLOG", "TV-23 partido en 4 subtareas (overlays). 8 themes brand. ⌘K MVP pg_trgm."],
    ["TV-67", "R004", "Onboarding Atleta", "5 steps Welcome→Perfil→Deportes→Objetivo→Equipo + skip", 11, 2, 4, 4, 1, 0, 0, "Borrador", "RN-A-000: athlete role insert al entrar C001. TV-58 partido en 4 subtareas (C002-C005)."],
    ["TV-68", "R007", "Home Dashboard", "Hero + 4 StatCards + 5 WidgetCards + tokens 100%", 3, 1, 2, 0, 0, 0, 0, "Borrador", "Theme-token compliance vinculante. APIs reales fase posterior."],
    ["TV-69", "R-admin", "Admin Portal", "subdomain admin.trainingview.dev + anti-enum login estricto", 4, 1, 3, 0, 0, 0, 0, "Borrador", "Desktop only (Audio 3). Super-admin via DB seed init script. Stub Fase 3."],
]
add_sheet(
    wb,
    "10_EPIC_STRUCTURE",
    [("EPIC_KEY", 12), ("BLOCK", 10), ("EPIC_NAME", 36), ("SCOPE", 60), ("CHILDREN_TOTAL", 16), ("STORIES", 10), ("TECH_TASKS", 12), ("SUBTASKS", 10), ("SPIKES", 10), ("ENABLERS", 10), ("BUGS", 8), ("STATUS", 22), ("NOTES", 60)],
    epic_rows,
)

wb.save(OUT)
print(f"OK -> {OUT}")
print(f"   Sheets: {len(wb.sheetnames)} ({', '.join(wb.sheetnames)})")
