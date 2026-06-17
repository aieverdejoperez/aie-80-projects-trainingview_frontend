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
    ["FLW-R01.C01-login-to-home", "R01.C01", "R07", "submit LoginForm valid, requires_2fa=false", "setSessionFlag(true) + useAuthStore.login", "active"],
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

# 06_JIRA_MAP — issues activos (38 epics + 67 Stories + 123 Subtareas + 1 Spike + 3 Enabler = 232) post-reset 2026-04-30 epicas-por-ruta
JIRA_BASE = "https://trainingview.atlassian.net/browse/"
jira_rows = [
    ["TV-91", "Epic", "-", 'EPIC / Landing pública', "Borrador", JIRA_BASE + "TV-91"],
    ["TV-92", "Epic", "-", 'EPIC /login Login + 2FA + SSO + Magic Link', "Borrador", JIRA_BASE + "TV-92"],
    ["TV-93", "Epic", "-", 'EPIC /register Registro wizard 3 pasos + SSO', "Borrador", JIRA_BASE + "TV-93"],
    ["TV-94", "Epic", "-", 'EPIC /recovery Recuperación contraseña', "Borrador", JIRA_BASE + "TV-94"],
    ["TV-95", "Epic", "-", 'EPIC /logout Server route logout', "Borrador", JIRA_BASE + "TV-95"],
    ["TV-96", "Epic", "-", 'EPIC /pricing Pricing 4 segmentos · 12 SKUs', "Borrador", JIRA_BASE + "TV-96"],
    ["TV-97", "Epic", "-", 'EPIC /features Features producto', "Borrador", JIRA_BASE + "TV-97"],
    ["TV-98", "Epic", "-", 'EPIC /faq FAQ + categorías + KB', "Borrador", JIRA_BASE + "TV-98"],
    ["TV-99", "Epic", "-", 'EPIC /contact Contact form + channels', "Borrador", JIRA_BASE + "TV-99"],
    ["TV-100", "Epic", "-", 'EPIC /soporte HelpHub + KB articles', "Borrador", JIRA_BASE + "TV-100"],
    ["TV-101", "Epic", "-", 'EPIC /blog Blog hub + article detail', "Borrador", JIRA_BASE + "TV-101"],
    ["TV-102", "Epic", "-", 'EPIC /casos Casos de éxito', "Borrador", JIRA_BASE + "TV-102"],
    ["TV-103", "Epic", "-", 'EPIC /press Press kit', "Borrador", JIRA_BASE + "TV-103"],
    ["TV-104", "Epic", "-", 'EPIC /empresa Empresa + Carreras', "Borrador", JIRA_BASE + "TV-104"],
    ["TV-105", "Epic", "-", 'EPIC /legal Legal terms · privacy · cookies · notice', "Borrador", JIRA_BASE + "TV-105"],
    ["TV-106", "Epic", "-", 'EPIC /siku Landing SIKU AI', "Borrador", JIRA_BASE + "TV-106"],
    ["TV-107", "Epic", "-", 'EPIC /inicio Dashboard atleta', "Borrador", JIRA_BASE + "TV-107"],
    ["TV-108", "Epic", "-", 'EPIC /onboarding Onboarding atleta 5 pasos', "Borrador", JIRA_BASE + "TV-108"],
    ["TV-109", "Epic", "-", 'EPIC /admin/users Admin gestión usuarios', "Borrador", JIRA_BASE + "TV-109"],
    ["TV-110", "Epic", "-", 'EPIC /planning/calendar Calendario planificación', "Borrador", JIRA_BASE + "TV-110"],
    ["TV-111", "Epic", "-", 'EPIC /planning/activity Tipos actividad 8 deportes', "Borrador", JIRA_BASE + "TV-111"],
    ["TV-112", "Epic", "-", 'EPIC /siku/generator Generador SIKU sesiones', "Borrador", JIRA_BASE + "TV-112"],
    ["TV-113", "Epic", "-", 'EPIC /feed Social feed', "Borrador", JIRA_BASE + "TV-113"],
    ["TV-114", "Epic", "-", 'EPIC /mensajes Chat / mensajería', "Borrador", JIRA_BASE + "TV-114"],
    ["TV-115", "Epic", "-", 'EPIC /monitoring Live monitoring + análisis', "Borrador", JIRA_BASE + "TV-115"],
    ["TV-116", "Epic", "-", 'EPIC /social-training Social training grupos/retos', "Borrador", JIRA_BASE + "TV-116"],
    ["TV-117", "Epic", "-", 'EPIC /negocio Backoffice business_owner', "Borrador", JIRA_BASE + "TV-117"],
    ["TV-118", "Epic", "-", 'EPIC /train-link Train-Link marketplace conexiones', "Borrador", JIRA_BASE + "TV-118"],
    ["TV-119", "Epic", "-", 'EPIC /marketplace Marketplace productos', "Borrador", JIRA_BASE + "TV-119"],
    ["TV-120", "Epic", "-", 'EPIC /settings Configuración cuenta + activación pro', "Borrador", JIRA_BASE + "TV-120"],
    ["TV-121", "Epic", "-", 'EPIC /perfil Perfil público usuario', "Borrador", JIRA_BASE + "TV-121"],
    ["TV-122", "Epic", "-", 'EPIC /admin/login Admin login estricto anti-enum', "Borrador", JIRA_BASE + "TV-122"],
    ["TV-123", "Epic", "-", 'EPIC Setup Frontend & Infra Scaffold + tooling base', "Borrador", JIRA_BASE + "TV-123"],
    ["TV-124", "Epic", "-", 'EPIC Theme System & Design Tokens 19 variantes brand', "Borrador", JIRA_BASE + "TV-124"],
    ["TV-125", "Epic", "-", 'EPIC App Shell & Navigation Sidebar+Header+Cmd+K', "Borrador", JIRA_BASE + "TV-125"],
    ["TV-126", "Epic", "-", 'EPIC API Layer & Hooks Globales lib/api + Zod + MSW', "Borrador", JIRA_BASE + "TV-126"],
    ["TV-127", "Epic", "-", 'EPIC Security Stack Semgrep + custom rules + CI gate', "Borrador", JIRA_BASE + "TV-127"],
    ["TV-128", "Epic", "-", 'EPIC Testing Infra Playwright E2E + Storybook + Vitest', "Borrador", JIRA_BASE + "TV-128"],
    ["TV-129", "User Story", "TV-91", 'Aterrizar en Landing pública (post-logout o nueva visita)', "Borrador", JIRA_BASE + "TV-129"],
    ["TV-130", "User Story", "TV-92", 'Iniciar sesión con email + password', "Borrador", JIRA_BASE + "TV-130"],
    ["TV-131", "User Story", "TV-92", 'Iniciar sesión con magic link', "Borrador", JIRA_BASE + "TV-131"],
    ["TV-132", "User Story", "TV-92", 'Verificar 2FA tras login', "Borrador", JIRA_BASE + "TV-132"],
    ["TV-133", "User Story", "TV-92", 'Recuperar acceso con código de recuperación 2FA', "Borrador", JIRA_BASE + "TV-133"],
    ["TV-134", "User Story", "TV-92", 'Login vía SSO Google/Apple/Microsoft (callback)', "Borrador", JIRA_BASE + "TV-134"],
    ["TV-135", "User Story", "TV-93", 'Crear cuenta paso 1 — datos + intent + cupón/licencia', "Borrador", JIRA_BASE + "TV-135"],
    ["TV-136", "User Story", "TV-93", 'Verificar email post-registro con OTP', "Borrador", JIRA_BASE + "TV-136"],
    ["TV-137", "User Story", "TV-93", 'Personalización Welcome (3 perfiles + RN-A-000)', "Borrador", JIRA_BASE + "TV-137"],
    ["TV-138", "User Story", "TV-93", 'Registro vía SSO (callback + completion form)', "Borrador", JIRA_BASE + "TV-138"],
    ["TV-139", "User Story", "TV-93", 'Compliance RGPD edad ≥14 + reCAPTCHA v3 + cookie httpOnly', "Borrador", JIRA_BASE + "TV-139"],
    ["TV-140", "User Story", "TV-94", 'Solicitar recuperación de contraseña (anti-enum)', "Borrador", JIRA_BASE + "TV-140"],
    ["TV-141", "User Story", "TV-94", 'Confirmar nueva contraseña desde enlace email', "Borrador", JIRA_BASE + "TV-141"],
    ["TV-142", "User Story", "TV-95", 'Cerrar sesión y volver a Landing', "Borrador", JIRA_BASE + "TV-142"],
    ["TV-143", "User Story", "TV-96", 'Ver y comparar planes 4 segmentos · 12 SKUs', "Borrador", JIRA_BASE + "TV-143"],
    ["TV-144", "User Story", "TV-97", 'Ver features producto landing', "Borrador", JIRA_BASE + "TV-144"],
    ["TV-145", "User Story", "TV-98", 'Buscar y filtrar FAQs por categoría', "Borrador", JIRA_BASE + "TV-145"],
    ["TV-146", "User Story", "TV-99", 'Enviar mensaje contacto desde landing', "Borrador", JIRA_BASE + "TV-146"],
    ["TV-147", "User Story", "TV-100", 'Navegar centro de ayuda HelpHub', "Borrador", JIRA_BASE + "TV-147"],
    ["TV-148", "User Story", "TV-101", 'Listar artículos blog (hub)', "Borrador", JIRA_BASE + "TV-148"],
    ["TV-149", "User Story", "TV-101", 'Leer artículo blog individual', "Borrador", JIRA_BASE + "TV-149"],
    ["TV-150", "User Story", "TV-102", 'Ver casos de éxito', "Borrador", JIRA_BASE + "TV-150"],
    ["TV-151", "User Story", "TV-103", 'Ver press kit', "Borrador", JIRA_BASE + "TV-151"],
    ["TV-152", "User Story", "TV-104", 'Ver página About empresa', "Borrador", JIRA_BASE + "TV-152"],
    ["TV-153", "User Story", "TV-104", 'Listar puestos abiertos (carreras)', "Borrador", JIRA_BASE + "TV-153"],
    ["TV-154", "User Story", "TV-104", 'Ver detalle puesto + apply mailto', "Borrador", JIRA_BASE + "TV-154"],
    ["TV-155", "User Story", "TV-105", 'Privacy Policy', "Borrador", JIRA_BASE + "TV-155"],
    ["TV-156", "User Story", "TV-105", 'Términos y Condiciones', "Borrador", JIRA_BASE + "TV-156"],
    ["TV-157", "User Story", "TV-105", 'Política Cookies', "Borrador", JIRA_BASE + "TV-157"],
    ["TV-158", "User Story", "TV-105", 'Aviso Legal', "Borrador", JIRA_BASE + "TV-158"],
    ["TV-159", "User Story", "TV-107", 'Ver dashboard atleta tras login (skeleton)', "Borrador", JIRA_BASE + "TV-159"],
    ["TV-160", "User Story", "TV-123", 'Inicializar repo + tooling + CI/CD base', "Borrador", JIRA_BASE + "TV-160"],
    ["TV-161", "User Story", "TV-124", 'Aplicar 19 variantes brand + tokens CSS vars', "Borrador", JIRA_BASE + "TV-161"],
    ["TV-162", "User Story", "TV-125", 'Navegar app con Sidebar + Header + Cmd+K + 8 themes', "Borrador", JIRA_BASE + "TV-162"],
    ["TV-163", "User Story", "TV-126", 'Capa API-ready con Zod + MSW + TanStack Query', "Borrador", JIRA_BASE + "TV-163"],
    ["TV-164", "User Story", "TV-127", 'Pipeline security continuo (Semgrep + custom rules + CI gate)', "Borrador", JIRA_BASE + "TV-164"],
    ["TV-232", "User Story", "TV-106", 'Ver landing pública SIKU AI', "Borrador", JIRA_BASE + "TV-232"],
    ["TV-233", "User Story", "TV-108", 'Welcome-Atleta + skip post-registro', "Borrador", JIRA_BASE + "TV-233"],
    ["TV-234", "User Story", "TV-108", 'Step Perfil (nombre + dob + género + país)', "Borrador", JIRA_BASE + "TV-234"],
    ["TV-235", "User Story", "TV-108", 'Step Deportes (multi-select 8 deportes)', "Borrador", JIRA_BASE + "TV-235"],
    ["TV-236", "User Story", "TV-108", 'Step Objetivo (objetivo + nivel)', "Borrador", JIRA_BASE + "TV-236"],
    ["TV-237", "User Story", "TV-108", 'Step Equipo (equipamiento + completar)', "Borrador", JIRA_BASE + "TV-237"],
    ["TV-238", "User Story", "TV-122", 'Login admin estricto en subdomain anti-enum', "Borrador", JIRA_BASE + "TV-238"],
    ["TV-239", "User Story", "TV-109", 'Listar usuarios con filtros + paginación', "Borrador", JIRA_BASE + "TV-239"],
    ["TV-240", "User Story", "TV-109", 'Crear usuario admin nuevo (super-admin only)', "Borrador", JIRA_BASE + "TV-240"],
    ["TV-241", "User Story", "TV-109", 'Editar perfil + roles de usuario existente', "Borrador", JIRA_BASE + "TV-241"],
    ["TV-242", "User Story", "TV-109", 'Impersonar usuario (max 30min con 2FA)', "Borrador", JIRA_BASE + "TV-242"],
    ["TV-243", "User Story", "TV-109", 'Eliminar/desactivar cuenta usuario', "Borrador", JIRA_BASE + "TV-243"],
    ["TV-244", "User Story", "TV-110", 'Visualizar calendario semanal/mensual atleta', "Borrador", JIRA_BASE + "TV-244"],
    ["TV-245", "User Story", "TV-110", 'Crear actividad en blanco en slot', "Borrador", JIRA_BASE + "TV-245"],
    ["TV-246", "User Story", "TV-110", 'Editar actividad (drag&drop + form)', "Borrador", JIRA_BASE + "TV-246"],
    ["TV-247", "User Story", "TV-110", 'Eliminar actividad del calendario', "Borrador", JIRA_BASE + "TV-247"],
    ["TV-248", "User Story", "TV-111", 'Definir entrenamiento de natación', "Borrador", JIRA_BASE + "TV-248"],
    ["TV-249", "User Story", "TV-111", 'Definir entrenamiento de ciclismo', "Borrador", JIRA_BASE + "TV-249"],
    ["TV-250", "User Story", "TV-111", 'Definir entrenamiento de running', "Borrador", JIRA_BASE + "TV-250"],
    ["TV-251", "User Story", "TV-111", 'Definir entrenamiento de fuerza', "Borrador", JIRA_BASE + "TV-251"],
    ["TV-252", "User Story", "TV-111", 'Definir entrenamiento de triatlón', "Borrador", JIRA_BASE + "TV-252"],
    ["TV-253", "User Story", "TV-111", 'Definir entrenamiento de trail', "Borrador", JIRA_BASE + "TV-253"],
    ["TV-254", "User Story", "TV-111", 'Definir entrenamiento de fútbol', "Borrador", JIRA_BASE + "TV-254"],
    ["TV-255", "User Story", "TV-111", 'Definir entrenamiento de baloncesto', "Borrador", JIRA_BASE + "TV-255"],
    ["TV-256", "User Story", "TV-112", 'Generar sesión natación con SIKU AI', "Borrador", JIRA_BASE + "TV-256"],
    ["TV-257", "User Story", "TV-112", 'Generar sesión ciclismo con SIKU AI', "Borrador", JIRA_BASE + "TV-257"],
    ["TV-258", "User Story", "TV-112", 'Ajustar sesión generada (override manual)', "Borrador", JIRA_BASE + "TV-258"],
    ["TV-259", "User Story", "TV-112", 'Histórico sesiones generadas', "Borrador", JIRA_BASE + "TV-259"],
    ["TV-260", "User Story", "TV-128", 'Playwright E2E setup + 12 specs auth (R001)', "Borrador", JIRA_BASE + "TV-260"],
    ["TV-261", "User Story", "TV-128", 'Storybook setup + 8 stories componentes auth', "Borrador", JIRA_BASE + "TV-261"],
    ["TV-262", "User Story", "TV-128", 'Vitest unit tests para contratos Zod', "Borrador", JIRA_BASE + "TV-262"],
    ["TV-165", "Subtarea", "TV-129", 'frontend(R001.C001-LND): Hero + SocialProof + Features + SportsStrip + Audiences + Testimonials + FinalCTA + Footer', "Borrador", JIRA_BASE + "TV-165"],
    ["TV-166", "Subtarea", "TV-130", 'frontend(R002.C001-LoginSplit): split-screen 720+720 + LoginCard + IntentTabs + SSO trio', "Borrador", JIRA_BASE + "TV-166"],
    ["TV-167", "Subtarea", "TV-130", 'backend(API-POST-auth-login): contrato Zod + JWT 15min + refresh 7/90d + anti-enum', "Borrador", JIRA_BASE + "TV-167"],
    ["TV-168", "Subtarea", "TV-131", 'frontend(R01.C03-MagicLinkForm): form + sent state + cooldown 60s', "Borrador", JIRA_BASE + "TV-168"],
    ["TV-169", "Subtarea", "TV-131", 'backend(API-POST-auth-magic-link): genera token + envía email + cooldown', "Borrador", JIRA_BASE + "TV-169"],
    ["TV-170", "Subtarea", "TV-132", 'frontend(R01.C04-TwoFaForm): OTP 6 digits + paste support', "Borrador", JIRA_BASE + "TV-170"],
    ["TV-171", "Subtarea", "TV-132", 'backend(API-POST-auth-2fa-verify): TOTP RFC 6238 + 10 recovery codes single-use', "Borrador", JIRA_BASE + "TV-171"],
    ["TV-172", "Subtarea", "TV-133", 'frontend(/login/2fa/recovery): página recovery code + form', "Borrador", JIRA_BASE + "TV-172"],
    ["TV-173", "Subtarea", "TV-133", 'backend(API-POST-auth-2fa-recovery): consume recovery code single-use', "Borrador", JIRA_BASE + "TV-173"],
    ["TV-174", "Subtarea", "TV-134", 'frontend(R002.C010-SsoCallback): 4 paths logged_in/2fa/no_account/error', "Borrador", JIRA_BASE + "TV-174"],
    ["TV-175", "Subtarea", "TV-134", 'backend(API-POST-auth-sso-start + sso-callback): exchange code+state, valida CSRF', "Borrador", JIRA_BASE + "TV-175"],
    ["TV-176", "Subtarea", "TV-135", 'frontend(R002.C006-RegisterStep1): split-screen + IntentTabs + SSO + form + PromoSwitch', "Borrador", JIRA_BASE + "TV-176"],
    ["TV-177", "Subtarea", "TV-135", 'backend(API-POST-auth-register + validate-promo): zxcvbn + RGPD edad + email único', "Borrador", JIRA_BASE + "TV-177"],
    ["TV-178", "Subtarea", "TV-136", 'frontend(R002.C007-VerifyEmail): OTP 6 digits + resend cooldown 60s', "Borrador", JIRA_BASE + "TV-178"],
    ["TV-179", "Subtarea", "TV-136", 'backend(API-POST-auth-verify-email + resend-verification): rate-limit 3/h', "Borrador", JIRA_BASE + "TV-179"],
    ["TV-180", "Subtarea", "TV-137", 'frontend(R002.C008-WelcomeStep): PersonaCards 3 + skip + banner RN-A-000', "Borrador", JIRA_BASE + "TV-180"],
    ["TV-181", "Subtarea", "TV-137", 'backend(API-PATCH-users-me-initial-intent): solo guarda intent NO cambia rol', "Borrador", JIRA_BASE + "TV-181"],
    ["TV-182", "Subtarea", "TV-138", 'frontend(R002.C009-RegisterSso): callback + completion form provider chip', "Borrador", JIRA_BASE + "TV-182"],
    ["TV-183", "Subtarea", "TV-138", 'backend(API-POST-auth-sso-complete): completa registro tras SSO sin email verify', "Borrador", JIRA_BASE + "TV-183"],
    ["TV-184", "Subtarea", "TV-139", 'frontend(R002.C006-DobField + reCAPTCHA hooks): añadir dob field + reCAPTCHA v3', "Borrador", JIRA_BASE + "TV-184"],
    ["TV-185", "Subtarea", "TV-139", 'backend(DTO-AuthRegisterRequest): añadir dob + age validation server-side >=14', "Borrador", JIRA_BASE + "TV-185"],
    ["TV-186", "Subtarea", "TV-140", 'frontend(R01.C16-RecoveryRequest): form email + sent state genérico', "Borrador", JIRA_BASE + "TV-186"],
    ["TV-187", "Subtarea", "TV-140", 'backend(API-POST-auth-recovery-request): siempre 200 anti-enum', "Borrador", JIRA_BASE + "TV-187"],
    ["TV-188", "Subtarea", "TV-141", 'frontend(R01.C17-RecoveryConfirm): form new password + zxcvbn', "Borrador", JIRA_BASE + "TV-188"],
    ["TV-189", "Subtarea", "TV-141", 'backend(API-POST-auth-recovery-confirm): valida token + invalida sesiones', "Borrador", JIRA_BASE + "TV-189"],
    ["TV-190", "Subtarea", "TV-142", 'frontend(/logout-server-route): limpia cookie HttpOnly + redirect /?logout=1', "Borrador", JIRA_BASE + "TV-190"],
    ["TV-191", "Subtarea", "TV-143", 'frontend(R001.C002-Pricing): 4 tabs + monthly/annual + cards + addons + FAQ', "Borrador", JIRA_BASE + "TV-191"],
    ["TV-192", "Subtarea", "TV-143", 'backend(API-GET-public-plans): catalog plans + features matrix', "Borrador", JIRA_BASE + "TV-192"],
    ["TV-193", "Subtarea", "TV-144", 'frontend(R001.C003-Features): 6 feature blocks alternados', "Borrador", JIRA_BASE + "TV-193"],
    ["TV-194", "Subtarea", "TV-145", 'frontend(R001.C004-FAQ): 12 items + 7 chips filtro + search debounce', "Borrador", JIRA_BASE + "TV-194"],
    ["TV-195", "Subtarea", "TV-145", 'backend(API-GET-public-kb-categories + articles): KB headless API', "Borrador", JIRA_BASE + "TV-195"],
    ["TV-196", "Subtarea", "TV-146", 'frontend(R001.C005-Contact): form 8 fields + 5 channels + honeypot', "Borrador", JIRA_BASE + "TV-196"],
    ["TV-197", "Subtarea", "TV-146", 'backend(API-POST-public-contact): rate-limit 3/IP/h + honeypot + email routing', "Borrador", JIRA_BASE + "TV-197"],
    ["TV-198", "Subtarea", "TV-147", 'frontend(R001.C018-Soporte): hero + search + 6 categorías + alias /help', "Borrador", JIRA_BASE + "TV-198"],
    ["TV-199", "Subtarea", "TV-147", 'backend(KB API): categories + articles + search', "Borrador", JIRA_BASE + "TV-199"],
    ["TV-200", "Subtarea", "TV-148", 'frontend(R001.C019-BlogHub): listado + categorías + featured', "Borrador", JIRA_BASE + "TV-200"],
    ["TV-201", "Subtarea", "TV-148", 'backend(CMS API list)', "Borrador", JIRA_BASE + "TV-201"],
    ["TV-202", "Subtarea", "TV-149", 'frontend(R001.C020-BlogArticle): slug detail + ToC + share', "Borrador", JIRA_BASE + "TV-202"],
    ["TV-203", "Subtarea", "TV-149", 'backend(CMS API article by slug)', "Borrador", JIRA_BASE + "TV-203"],
    ["TV-204", "Subtarea", "TV-150", 'frontend(R001.C021-Casos): listado casos hardcoded', "Borrador", JIRA_BASE + "TV-204"],
    ["TV-205", "Subtarea", "TV-151", 'frontend(R001.C022-Press): press kit + assets download', "Borrador", JIRA_BASE + "TV-205"],
    ["TV-206", "Subtarea", "TV-152", 'frontend(R001.C015-Empresa): hero + misión + 8 team + 4 values + CTA', "Borrador", JIRA_BASE + "TV-206"],
    ["TV-207", "Subtarea", "TV-153", 'frontend(R001.C016-Carreras): 8 jobs hardcoded + filter', "Borrador", JIRA_BASE + "TV-207"],
    ["TV-208", "Subtarea", "TV-153", 'backend(ATS API): integración Greenhouse/Lever futuro', "Borrador", JIRA_BASE + "TV-208"],
    ["TV-209", "Subtarea", "TV-154", 'frontend(R001.C017-CarreraDetail): slug detail + apply CTA mailto', "Borrador", JIRA_BASE + "TV-209"],
    ["TV-210", "Subtarea", "TV-155", 'frontend(R001.C024-Privacy): página estática RGPD privacy', "Borrador", JIRA_BASE + "TV-210"],
    ["TV-211", "Subtarea", "TV-156", 'frontend(R001.C025-Terms): T&C estática', "Borrador", JIRA_BASE + "TV-211"],
    ["TV-212", "Subtarea", "TV-157", 'frontend(R001.C026-Cookies): política cookies + link CookieBanner', "Borrador", JIRA_BASE + "TV-212"],
    ["TV-213", "Subtarea", "TV-158", 'frontend(R001.C027-Notice): aviso legal AIE VERDEJO PEREZ', "Borrador", JIRA_BASE + "TV-213"],
    ["TV-214", "Subtarea", "TV-159", 'frontend(R007-Dashboard): hero + 4 StatCards + 5 WidgetCards skeleton', "Borrador", JIRA_BASE + "TV-214"],
    ["TV-215", "Subtarea", "TV-159", 'backend(API-GET-auth-current-user + 4 StatCards endpoints)', "Borrador", JIRA_BASE + "TV-215"],
    ["TV-216", "Subtarea", "TV-160", 'infra(scaffold): Next.js 15 App Router + TS strict + Tailwind 4', "Borrador", JIRA_BASE + "TV-216"],
    ["TV-217", "Subtarea", "TV-160", 'infra(quality-gate): Husky + commitlint + lint-staged pre-commit', "Borrador", JIRA_BASE + "TV-217"],
    ["TV-218", "Subtarea", "TV-160", 'infra(registry-validate): script + ESLint custom rules + CI gate', "Borrador", JIRA_BASE + "TV-218"],
    ["TV-219", "Subtarea", "TV-160", 'infra(middleware-auth): mock auth middleware + cookie httpOnly + Zustand store', "Borrador", JIRA_BASE + "TV-219"],
    ["TV-220", "Subtarea", "TV-160", 'infra(i18n): next-intl + 7 locales (es/en/ca/fr/de/it/pt)', "Borrador", JIRA_BASE + "TV-220"],
    ["TV-221", "Subtarea", "TV-161", 'frontend(themes.ts + applyTheme): 19 variantes signature+18 + 30 CSS vars', "Borrador", JIRA_BASE + "TV-221"],
    ["TV-222", "Subtarea", "TV-161", 'infra(tokens-audit): script audit-theme-tokens.mjs + lint-staged hook', "Borrador", JIRA_BASE + "TV-222"],
    ["TV-223", "Subtarea", "TV-162", 'frontend(R06-AppShell): Sidebar + Header + UserTrigger + theme switcher', "Borrador", JIRA_BASE + "TV-223"],
    ["TV-224", "Subtarea", "TV-162", 'frontend(R06-Overlays): CommandPalette + NotifPanel + AvatarMenu + ThemePicker', "Borrador", JIRA_BASE + "TV-224"],
    ["TV-225", "Subtarea", "TV-163", 'frontend(lib/api/contracts/auth.contract.ts): 10+ endpoints Zod', "Borrador", JIRA_BASE + "TV-225"],
    ["TV-226", "Subtarea", "TV-163", 'frontend(MSW handlers + fixtures auth): 10 scenarios', "Borrador", JIRA_BASE + "TV-226"],
    ["TV-227", "Subtarea", "TV-163", 'frontend(TanStack Query setup): QueryClient + provider + hooks', "Borrador", JIRA_BASE + "TV-227"],
    ["TV-228", "Subtarea", "TV-163", 'frontend(contracts pendientes): planning + activities + siku + users-me + admin', "Borrador", JIRA_BASE + "TV-228"],
    ["TV-229", "Subtarea", "TV-164", 'infra(semgrep-stack): Semgrep CLI + 4 repos OWASP/CodeQL refs read-only', "Borrador", JIRA_BASE + "TV-229"],
    ["TV-230", "Subtarea", "TV-164", 'infra(custom-rules): tv-no-inline-mocks + tv-cookie-security + tv-no-hardcoded-secret', "Borrador", JIRA_BASE + "TV-230"],
    ["TV-231", "Subtarea", "TV-164", 'infra(pre-commit + CI gate): npm run security:scan bloquea ERRORs', "Borrador", JIRA_BASE + "TV-231"],
    ["TV-263", "Subtarea", "TV-232", 'frontend(/siku-landing): hero + features SIKU multi-agente + CTA registro', "Borrador", JIRA_BASE + "TV-263"],
    ["TV-264", "Subtarea", "TV-233", 'frontend(R004.C001-WelcomeAtleta): página /onboarding + disclaimer RN-A-000 + skip', "Borrador", JIRA_BASE + "TV-264"],
    ["TV-265", "Subtarea", "TV-233", 'backend(API-POST-onboarding-start): user_role_assignments role=athlete + flag started', "Borrador", JIRA_BASE + "TV-265"],
    ["TV-266", "Subtarea", "TV-234", 'frontend(R004.C002-OnboardingPerfil): form + validación', "Borrador", JIRA_BASE + "TV-266"],
    ["TV-267", "Subtarea", "TV-234", 'backend(API-PATCH-users-me-profile): RGPD edad + DTO Zod', "Borrador", JIRA_BASE + "TV-267"],
    ["TV-268", "Subtarea", "TV-235", 'frontend(R004.C003-OnboardingDeportes): SportSelector multi-select + nivel', "Borrador", JIRA_BASE + "TV-268"],
    ["TV-269", "Subtarea", "TV-235", 'backend(API-PATCH-users-me-sports): persiste user_sports[]', "Borrador", JIRA_BASE + "TV-269"],
    ["TV-270", "Subtarea", "TV-236", 'frontend(R004.C004-OnboardingObjetivo): selector objetivo + intensidad', "Borrador", JIRA_BASE + "TV-270"],
    ["TV-271", "Subtarea", "TV-236", 'backend(API-PATCH-users-me-goals): persiste training_goal + level', "Borrador", JIRA_BASE + "TV-271"],
    ["TV-272", "Subtarea", "TV-237", 'frontend(R004.C005-OnboardingEquipo): checklist + complete + redirect /inicio', "Borrador", JIRA_BASE + "TV-272"],
    ["TV-273", "Subtarea", "TV-237", 'backend(API-POST-onboarding-complete): set onboarding_completed + user_equipment', "Borrador", JIRA_BASE + "TV-273"],
    ["TV-274", "Subtarea", "TV-238", 'frontend(app/(auth-admin)/login): página + middleware subdomain rewrite', "Borrador", JIRA_BASE + "TV-274"],
    ["TV-275", "Subtarea", "TV-238", 'backend(API-POST-auth-admin-login): rechazo genérico anti-enum + 2FA obligatorio', "Borrador", JIRA_BASE + "TV-275"],
    ["TV-276", "Spike", "TV-122", 'Spike: super-admin model en UserRoleSchema + DB seed script', "Borrador", JIRA_BASE + "TV-276"],
    ["TV-277", "Subtarea", "TV-239", 'frontend(/admin/users): tabla + filtros + paginación + sort', "Borrador", JIRA_BASE + "TV-277"],
    ["TV-278", "Subtarea", "TV-239", 'backend(API-GET-admin-users): query params + RBAC platform_admin', "Borrador", JIRA_BASE + "TV-278"],
    ["TV-279", "Subtarea", "TV-240", 'frontend(/admin/users/new): form crear + role picker', "Borrador", JIRA_BASE + "TV-279"],
    ["TV-280", "Subtarea", "TV-240", 'backend(API-POST-admin-users): super-admin RBAC + temp password + email', "Borrador", JIRA_BASE + "TV-280"],
    ["TV-281", "Subtarea", "TV-241", 'frontend(/admin/users/[id]/edit): form + roles editor', "Borrador", JIRA_BASE + "TV-281"],
    ["TV-282", "Subtarea", "TV-241", 'backend(API-PATCH-admin-users): audit log + role assignment validation', "Borrador", JIRA_BASE + "TV-282"],
    ["TV-283", "Subtarea", "TV-242", 'frontend(impersonate UI): banner top + countdown 30min + exit button', "Borrador", JIRA_BASE + "TV-283"],
    ["TV-284", "Subtarea", "TV-242", 'backend(API-POST-admin-users-impersonate): JWT temporal + 2FA admin + audit', "Borrador", JIRA_BASE + "TV-284"],
    ["TV-285", "Subtarea", "TV-243", 'frontend(/admin/users/[id]/delete): confirmation modal + reason field', "Borrador", JIRA_BASE + "TV-285"],
    ["TV-286", "Subtarea", "TV-243", 'backend(API-DELETE-admin-users): soft delete + audit + RGPD pipeline export', "Borrador", JIRA_BASE + "TV-286"],
    ["TV-287", "Subtarea", "TV-244", 'frontend(R009-CalendarView): grid semana/mes + actividades + filtros deporte', "Borrador", JIRA_BASE + "TV-287"],
    ["TV-288", "Subtarea", "TV-244", 'backend(API-GET-planning-activities): rango fechas + paginated + filter sport', "Borrador", JIRA_BASE + "TV-288"],
    ["TV-289", "Subtarea", "TV-245", 'frontend(R009-NewActivityModal): click slot → modal form', "Borrador", JIRA_BASE + "TV-289"],
    ["TV-290", "Subtarea", "TV-245", 'backend(API-POST-planning-activities): crea actividad genérica con sport_type', "Borrador", JIRA_BASE + "TV-290"],
    ["TV-291", "Subtarea", "TV-246", 'frontend(R009-DragReschedule + EditModal): @dnd-kit + form', "Borrador", JIRA_BASE + "TV-291"],
    ["TV-292", "Subtarea", "TV-246", 'backend(API-PATCH-planning-activities): conflictos + audit + reschedule logic', "Borrador", JIRA_BASE + "TV-292"],
    ["TV-293", "Subtarea", "TV-247", 'frontend(R009-DeleteConfirm): confirmation modal + undo toast 5s', "Borrador", JIRA_BASE + "TV-293"],
    ["TV-294", "Subtarea", "TV-247", 'backend(API-DELETE-planning-activities): soft delete + audit', "Borrador", JIRA_BASE + "TV-294"],
    ["TV-295", "Subtarea", "TV-248", 'frontend(Activity-swimming): form especializado piscina/distancia/series', "Borrador", JIRA_BASE + "TV-295"],
    ["TV-296", "Subtarea", "TV-248", 'backend(API-POST/PATCH-activity-swimming): contrato Zod específico natación', "Borrador", JIRA_BASE + "TV-296"],
    ["TV-297", "Subtarea", "TV-249", 'frontend(Activity-cycling): form ruta/desnivel/cadencia', "Borrador", JIRA_BASE + "TV-297"],
    ["TV-298", "Subtarea", "TV-249", 'backend(API-POST/PATCH-activity-cycling): contrato Zod ciclismo', "Borrador", JIRA_BASE + "TV-298"],
    ["TV-299", "Subtarea", "TV-250", 'frontend(Activity-running): form ritmo/distancia/HR zones', "Borrador", JIRA_BASE + "TV-299"],
    ["TV-300", "Subtarea", "TV-250", 'backend(API-POST/PATCH-activity-running): contrato Zod running', "Borrador", JIRA_BASE + "TV-300"],
    ["TV-301", "Subtarea", "TV-251", 'frontend(Activity-strength): form ejercicios/series/repeticiones', "Borrador", JIRA_BASE + "TV-301"],
    ["TV-302", "Subtarea", "TV-251", 'backend(API-POST/PATCH-activity-strength): contrato Zod fuerza', "Borrador", JIRA_BASE + "TV-302"],
    ["TV-303", "Subtarea", "TV-252", 'frontend(Activity-triathlon): form 3-disciplinas combinadas', "Borrador", JIRA_BASE + "TV-303"],
    ["TV-304", "Subtarea", "TV-252", 'backend(API-POST/PATCH-activity-triathlon): contrato Zod triatlón', "Borrador", JIRA_BASE + "TV-304"],
    ["TV-305", "Subtarea", "TV-253", 'frontend(Activity-trail): form distancia/desnivel/técnico', "Borrador", JIRA_BASE + "TV-305"],
    ["TV-306", "Subtarea", "TV-253", 'backend(API-POST/PATCH-activity-trail): contrato Zod trail', "Borrador", JIRA_BASE + "TV-306"],
    ["TV-307", "Subtarea", "TV-254", 'frontend(Activity-football): form duración/posición/táctica', "Borrador", JIRA_BASE + "TV-307"],
    ["TV-308", "Subtarea", "TV-254", 'backend(API-POST/PATCH-activity-football): contrato Zod fútbol', "Borrador", JIRA_BASE + "TV-308"],
    ["TV-309", "Subtarea", "TV-255", 'frontend(Activity-basketball): form duración/posición/jugadas', "Borrador", JIRA_BASE + "TV-309"],
    ["TV-310", "Subtarea", "TV-255", 'backend(API-POST/PATCH-activity-basketball): contrato Zod baloncesto', "Borrador", JIRA_BASE + "TV-310"],
    ["TV-311", "Subtarea", "TV-256", 'frontend(/siku/generator/swimming): form objetivos+nivel+duración → preview AI', "Borrador", JIRA_BASE + "TV-311"],
    ["TV-312", "Subtarea", "TV-256", 'backend(API-POST-siku-generate-swimming): SIKU multi-agente prompt swimming-coach', "Borrador", JIRA_BASE + "TV-312"],
    ["TV-313", "Subtarea", "TV-257", 'frontend(/siku/generator/cycling): form', "Borrador", JIRA_BASE + "TV-313"],
    ["TV-314", "Subtarea", "TV-257", 'backend(API-POST-siku-generate-cycling): SIKU agent cycling-coach', "Borrador", JIRA_BASE + "TV-314"],
    ["TV-315", "Subtarea", "TV-258", 'frontend(/siku/generator/edit): modificar bloques generados', "Borrador", JIRA_BASE + "TV-315"],
    ["TV-316", "Subtarea", "TV-258", 'backend(API-PATCH-siku-session): persiste override + log feedback AI', "Borrador", JIRA_BASE + "TV-316"],
    ["TV-317", "Subtarea", "TV-259", 'frontend(/siku/history): listado + filtros + export', "Borrador", JIRA_BASE + "TV-317"],
    ["TV-318", "Subtarea", "TV-259", 'backend(API-GET-siku-sessions): query + paginated', "Borrador", JIRA_BASE + "TV-318"],
    ["TV-319", "Enabler", "TV-128", 'Enabler(playwright-config): playwright.config.ts + 12 specs login/register/recovery', "Borrador", JIRA_BASE + "TV-319"],
    ["TV-320", "Enabler", "TV-128", 'Enabler(vitest): config + tests parse/safeParse de los 10+ Zod schemas', "Borrador", JIRA_BASE + "TV-320"],
    ["TV-321", "Enabler", "TV-128", 'Enabler(storybook): config + 8 stories componentes auth', "Borrador", JIRA_BASE + "TV-321"],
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

# 10_EPIC_STRUCTURE — 38 epics organizadas por ruta URL canonica (post-reset 2026-04-30 Daily 2026-04-29)
epic_rows = [
    ["TV-91", "Landing", 'EPIC / Landing pública', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'Landing R001.C001 redesign signature implementado.'],
    ["TV-92", "/login", 'EPIC /login Login + 2FA + SSO + Magic Link', "", 15, 5, 0, 10, 0, 0, 0, "Borrador", 'Split + magic + 2FA + SSO callback FE done. 2FA recovery page + backend pending.'],
    ["TV-93", "/register", 'EPIC /register Registro wizard 3 pasos + SSO', "", 15, 5, 0, 10, 0, 0, 0, "Borrador", 'Wizard 3 pasos FE done. RGPD compliance + backend pending.'],
    ["TV-94", "/recovery", 'EPIC /recovery Recuperación contraseña', "", 6, 2, 0, 4, 0, 0, 0, "Borrador", 'R01.C16/C17 FE done. Backend pending.'],
    ["TV-95", "/logout", 'EPIC /logout Server route logout', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'Server route + redirect Landing done.'],
    ["TV-96", "/pricing", 'EPIC /pricing Pricing 4 segmentos · 12 SKUs', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'R001.C002 4 segmentos done. API plans deferred.'],
    ["TV-97", "/features", 'EPIC /features Features producto', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'R001.C003 estática FE only done.'],
    ["TV-98", "/faq", 'EPIC /faq FAQ + categorías + KB', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'R001.C004 done. KB API deferred.'],
    ["TV-99", "/contact", 'EPIC /contact Contact form + channels', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'R001.C005 FE done. Backend pending.'],
    ["TV-100", "/soporte", 'EPIC /soporte HelpHub + KB articles', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'R001.C018 done + alias /help. KB deferred.'],
    ["TV-101", "/blog", 'EPIC /blog Blog hub + article detail', "", 6, 2, 0, 4, 0, 0, 0, "Borrador", 'R001.C019/C020 done. CMS deferred.'],
    ["TV-102", "/casos", 'EPIC /casos Casos de éxito', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'R001.C021 FE only hardcoded done.'],
    ["TV-103", "/press", 'EPIC /press Press kit', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'R001.C022 FE only done.'],
    ["TV-104", "/empresa", 'EPIC /empresa Empresa + Carreras', "", 7, 3, 0, 4, 0, 0, 0, "Borrador", 'R001.C015/C016/C017 done. ATS deferred.'],
    ["TV-105", "/legal", 'EPIC /legal Legal terms · privacy · cookies · notice', "", 8, 4, 0, 4, 0, 0, 0, "Borrador", 'R001.C024-C027 estaticas FE only done.'],
    ["TV-106", "/siku", 'EPIC /siku Landing SIKU AI', "", 2, 1, 0, 1, 0, 0, 0, "Borrador", 'Landing publica SIKU AI pendiente.'],
    ["TV-107", "/inicio", 'EPIC /inicio Dashboard atleta', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'R007 skeleton FE done. APIs reales pending.'],
    ["TV-108", "/onboarding", 'EPIC /onboarding Onboarding atleta 5 pasos', "", 15, 5, 0, 10, 0, 0, 0, "Borrador", '5 Stories pendientes R004.'],
    ["TV-109", "/admin/users", 'EPIC /admin/users Admin gestión usuarios', "", 15, 5, 0, 10, 0, 0, 0, "Borrador", 'Roadmap step 2. Bloqueada por TV-122.'],
    ["TV-110", "/planning/calendar", 'EPIC /planning/calendar Calendario planificación', "", 12, 4, 0, 8, 0, 0, 0, "Borrador", 'Roadmap step 4.'],
    ["TV-111", "/planning/activity", 'EPIC /planning/activity Tipos actividad 8 deportes', "", 24, 8, 0, 16, 0, 0, 0, "Borrador", 'Roadmap step 5. 8 deportes.'],
    ["TV-112", "/siku/generator", 'EPIC /siku/generator Generador SIKU sesiones', "", 12, 4, 0, 8, 0, 0, 0, "Borrador", 'Roadmap step 6 ultimo.'],
    ["TV-113", "/feed", 'EPIC /feed Social feed', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - Stories no precargadas.'],
    ["TV-114", "/mensajes", 'EPIC /mensajes Chat / mensajería', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - WebSocket.'],
    ["TV-115", "/monitoring", 'EPIC /monitoring Live monitoring + análisis', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R010.'],
    ["TV-116", "/social-training", 'EPIC /social-training Social training grupos/retos', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R013.'],
    ["TV-117", "/negocio", 'EPIC /negocio Backoffice business_owner', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R015-R017.'],
    ["TV-118", "/train-link", 'EPIC /train-link Train-Link marketplace conexiones', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R018.'],
    ["TV-119", "/marketplace", 'EPIC /marketplace Marketplace productos', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R019.'],
    ["TV-120", "/settings", 'EPIC /settings Configuración cuenta + activación pro', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R020 + activacion pro.'],
    ["TV-121", "/perfil", 'EPIC /perfil Perfil público usuario', "", 0, 0, 0, 0, 0, 0, 0, "Borrador", 'Deferred - R021.'],
    ["TV-122", "/admin/login", 'EPIC /admin/login Admin login estricto anti-enum', "", 4, 1, 0, 2, 1, 0, 0, "Borrador", 'Bloquea TV-109. Spike super-admin TV-276.'],
    ["TV-123", "Setup Infra", 'EPIC Setup Frontend & Infra Scaffold + tooling base', "", 6, 1, 0, 5, 0, 0, 0, "Borrador", 'Scaffold Next.js + tooling base done.'],
    ["TV-124", "Theme System", 'EPIC Theme System & Design Tokens 19 variantes brand', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", '19 variantes brand done.'],
    ["TV-125", "App Shell", 'EPIC App Shell & Navigation Sidebar+Header+Cmd+K', "", 3, 1, 0, 2, 0, 0, 0, "Borrador", 'Sidebar+Header+Cmd+K+overlays done.'],
    ["TV-126", "API Layer", 'EPIC API Layer & Hooks Globales lib/api + Zod + MSW', "", 5, 1, 0, 4, 0, 0, 0, "Borrador", 'auth.contract done. planning/activities/siku/users-me/admin pending.'],
    ["TV-127", "Security Stack", 'EPIC Security Stack Semgrep + custom rules + CI gate', "", 4, 1, 0, 3, 0, 0, 0, "Borrador", 'Semgrep + custom rules + CI gate done.'],
    ["TV-128", "Testing Infra", 'EPIC Testing Infra Playwright E2E + Storybook + Vitest', "", 6, 3, 0, 0, 0, 3, 0, "Borrador", 'Playwright + Storybook + Vitest pending.'],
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
