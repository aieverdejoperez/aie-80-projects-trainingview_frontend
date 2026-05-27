# Routes — TrainingView Frontend

Matriz canónica de rutas Next.js + reglas de auth + convenciones mock. Referenciado desde `CLAUDE.md` §7.

---

## 1. Rutas públicas (sin auth)

| Ruta | Frame Figma | Notas |
|---|---|---|
| `/` | `R001.C001` | Landing pública. `?logout=1` fuerza esta ruta aunque cookie default=true |
| `/login` | `R002.C001` | Login email+password + OAuth Google/Apple/Microsoft. **Implementado split-screen 2026-04-25** (réplica fiel Figma user export). i18n 7 locales (es/en/ca/fr/de/it/pt). Intent tabs (athlete/pro/business) persisten `users.initial_intent`. Detalle: [R002_DOSSIER.md](./R002_DOSSIER.md) |
| `/login/sso` | `R002.C010` | SSO login callback flow (Google/Apple/Microsoft) — 4 paths: `logged_in` (→ /inicio) · `requires_2fa` (→ /login/2fa) · `no_account` (CTA crear cuenta → /register/sso) · `error`. Detalle: [R002_DOSSIER.md §R8](./R002_DOSSIER.md) |
| `/register` | `R002.C006` | Registro Step 1 — account creation (intent + SSO + email + password + cupón/licencia + T&C). **Implementado wizard 3-pasos 2026-04-25** réplica fiel + skills. Detalle: [R002_DOSSIER.md](./R002_DOSSIER.md) |
| `/register/verify` | `R002.C007` | Registro Step 2 — verificación email (OTP 6 dígitos + resend cooldown) |
| `/register/welcome` | `R002.C008` | Registro Step 3 — personalización (3 perfiles + RN-A-000 note + skip → /inicio) |
| `/register/sso` | `R002.C009` | Flow SSO: callback exchange (verifying spinner) + completion form (provider chip + name prefilled + intent + promo + T&C). Detalle: [R002_DOSSIER.md §R7](./R002_DOSSIER.md) |
| `/register/form` | (legacy) | REDIRECT 301 → `/register`. Preserva `?intent=` y query params para bookmarks pre-2026-04-25 |
| `/recovery` | `R002.C020` | Recuperación contraseña |
| `/legal/*` | R001.C040+ | Términos, privacidad, cookies, RGPD |
| `/pricing` | `R001.C002` | 4 tabs (Deportistas/Entrenadores/Salud/Clubs-Centros). 12 SKUs |
| `/empresa` | `R001.C003` | About / company |
| `/contact` | `R001.C004` | Formulario contacto |
| `/soporte` | `R001.C018` | **Canónica.** Middleware redirect 301 `/help` → `/soporte` (preserva SEO PRD) |
| `/blog` | R001.C030 | Blog público |
| `/casos` | R001.C031 | Casos de éxito |
| `/press` | R001.C032 | Prensa |
| `/carreras` | R001.C033 | Careers |
| `/siku` | R001.C034 | Landing SIKU AI |

---

## 2. Rutas protegidas (requieren auth cookie)

| Ruta | Frame Figma | Notas |
|---|---|---|
| `/inicio` | `R007` | Dashboard. Default entry post-login y default-dev (cookie undefined + `NEXT_PUBLIC_MOCK_AUTH_DEFAULT=true` → seed cookie + redirect aquí) |
| `/feed` | `R013` | Social feed |
| `/mensajes` | `R014` | Chat / mensajería |
| `/planning` | `R011` | Alias raíz · render PAGE-R011.C001-calendar |
| `/planning/calendario` | `R011.C001` | **Implementado 2026-05-01.** Calendario semanal + drag&drop reschedule + new-session-modal 2-step (browse → form) + weekly-summary + planning-chart + season-roadmap + reorderable-panels. APIs deferred. |
| `/planning/actividades` | `R011.C002` | **Implementado 2026-05-01.** Catálogo 70 actividades en 5 categorías (sports/health-fitness/professional/recovery/nutrition) + search + nav lateral sticky + golden-ratio colors + return-to-calendar via `?date=&from=calendar`. |
| `/planning/sesiones` | `R011.C010` | Listado sesiones planificadas |
| `/planning/biblioteca` | `R011.C020` | Biblioteca personal: mis sesiones · favoritas · compartidas coach · plantillas SIKU |
| `/planning/temporadas` | `R013.C001` | **Implementado 2026-04-30.** Editor temporadas + plan macro/meso/micro · contract Zod R013 |
| `/planning/performance` | `R012.C001` | Widgets agregados rendimiento |
| `/planning/mi-equipo` | `R014.C001` | Gestión equipo atleta-coach |
| `/planning/mis-coaches` | `R014.C010` | Directorio coaches activos |
| `/monitoring/*` | R010 | Live monitoring + análisis |
| `/social-training/*` | R013 | Social training (grupos, retos) |
| `/negocio/*` | R015-R017 | Backoffice business_owner |
| `/train-link/*` | R018 | Marketplace conexiones (fees 8/10/20/12/5/5%) |
| `/marketplace` | R019 | Marketplace productos |
| `/settings/*` | R020 | Configuración cuenta + activación perfil profesional |
| `/perfil/*` | R021 | Perfil público de usuario |

---

## 3. Rutas server-side especiales

| Ruta | Tipo | Notas |
|---|---|---|
| `/logout` | Server route | **SIEMPRE** se llega aquí para cerrar sesión. Limpia cookie HttpOnly + redirect a `/?logout=1` → Landing. **NUNCA** redirect directo a `/login` |

---

## 4. Backoffice separado

- El backoffice vive como app independiente en `apps/backoffice`.
- La app p�blica no sirve `/admin/*`; el backoffice se abre por su propia URL/subdominio y su propio entorno.
- El entrypoint de desarrollo recomendado es `npm run dev:all` para levantar web + backoffice a la vez.
- `admin.trainingview.dev` y `admin.trainingview.com` apuntan al backoffice, con login estricto y desktop only.
- Login estricto rechaza no-admins con error gen�rico (anti-enumeraci�n).
- Super-admin �nico, insertado v�a script init DB. Puede crear/eliminar otros admins.

---

## 5. Mock auth — convenciones triggers

`NEXT_PUBLIC_MOCK_API=true` activa MSW. Mock auth acepta cualquier email-válido + password-no-vacía. Para forzar respuestas específicas, usar estos patrones:

| Trigger | Endpoint | Respuesta |
|---|---|---|
| `wrong@*` | `POST /auth/login` | 401 Unauthorized |
| `blocked@*` | `POST /auth/login` | 429 Too Many Requests |
| `2fa@*` | `POST /auth/login` | 200 con `requires_2fa: true` |
| `exists@*` | `POST /auth/register` | 409 Conflict (email duplicado) |
| code `000000` | `POST /auth/2fa/verify` | 401 invalid code |
| token `expired*` | `POST /auth/recovery/reset` | 410 Gone (token expirado) |

Cualquier otro email + password no vacío → success.

### Cambio MSW ↔ backend real

```bash
# Modo mock (default dev)
NEXT_PUBLIC_MOCK_API=true

# Modo backend real
NEXT_PUBLIC_MOCK_API=false
```

Nada más cambia — los componentes consumen `lib/api/contracts/<r>.contract.ts` con Zod, MSW solo intercepta cuando está activo.

