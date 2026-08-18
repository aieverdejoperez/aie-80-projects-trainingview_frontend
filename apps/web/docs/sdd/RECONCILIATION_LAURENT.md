# Guía de trabajo + progreso — Reconciliación Figma → código (rama `laurent`)

> Documento vivo. Resume **cómo trabajo**, **qué toco (y qué no)**, **qué está hecho** y
> **qué falta** en la reconciliación del diseño Figma con el código, sobre la rama `laurent`.
> Autoría de los commits: Laurent Olariu.

---

## 1. Cómo trabajo (el mismo loop en cada pantalla/sección)

1. **Leer el Figma**: `get_design_context` + `get_screenshot` del node concreto (p. ej. `13960:8467`).
2. **Comparar** contra el componente del código (el `data-figma-node` suele apuntar a un node
   viejo `11xxx`; el diseño vigente es `13960:xxxx` / board de auth `8528:xxxx`).
3. **Adaptar IN-PLACE, reutilizando primitivas, SIN duplicar componentes** (igual que se hizo
   sección a sección en el landing). Nunca se forka una copia divergente: se reusa el canónico
   (`Icon`, `BrandLockup`, `Button`, `Input`, `SectionShell`, `SportGlyph`, tokens…).
4. **Normalizar color/tipo/radio a tokens de marca** (`DESIGN.md` §14). El `tokens:audit` bloquea
   hex crudos: **cero `#hex`**, todo `var(--color-*)`, `var(--radius-*)`, `var(--shadow-*)`.
5. **Verificar** (ver §3). Si algo falla, no se pushea.
6. **Commit** en español, por puntos (convención §6.1 del CLAUDE.md) + **push** a `laurent`.
7. **Railway despliega solo** (auto-deploy nativo, ~minutos de latencia). No hay MCP/token de
   Railway en la sesión, así que el deploy no se puede forzar; solo esperar a que coja el commit.

## 2. Qué toco y qué NO

| ✅ Toco (capa visual) | ⛔ NO toco |
|---|---|
| `components/landing/*`, `features/auth/components/*-view.tsx` | `api/`, contratos Zod, mocks MSW |
| diccionarios i18n (`lib/i18n/dictionaries/*`) cuando hace falta texto nuevo | lógica de negocio / containers (salvo wiring obvio) |
| registries aditivos (`ICON_MAP`, `SportGlyph`) — solo **añadir**, nunca romper | contratos de props de los views (`*-view-props.ts`) |
| `DESIGN.md` cuando se fija una regla de marca nueva | rutas, auth/session, seguridad |

## 3. Verificación obligatoria antes de cada push

- `npx tsc --noEmit` (typecheck — valida también los 7 locales de los diccionarios tipados)
- `vitest run <view>.test.tsx` (tests del view afectado)
- `node scripts/audit-theme-tokens.mjs` → **0 ERROR** (tokens)
- `node scripts/audit-boundaries.mjs` (en `features/` + `shared/`)
- `biome check <ficheros>` (lint)

## 4. Reglas de marca aplicadas (aprendidas por el camino)

- **Chips de icono**: gris (`--color-surface-muted` / `--color-surface-inset`), **no lima**.
- **Icono sobre fondo `--color-primary-soft`**: **onyx** (`--color-text-strong`), **no verde**
  (`DESIGN.md` §13, exemplar: badge SIKU del Hero).
- **Fondos de sección**: blanco (`--color-surface`) donde el Figma es blanco; `surface-muted`
  donde el frame es `#fafaf9`/`#f5f5f3`.
- **Verde como texto sobre claro**: `--color-primary-deep` (legible), **nunca lima crudo**.
- **Auth**: el **logo TrainingView va SIEMPRE arriba**, en cualquier pantalla.
- **Iconos de "Sincroniza con"**: Lucide outline del Figma (Watch/Activity/CreditCard/Heart),
  **no** logos de marca reconstruidos.

## 5. Hecho ✅ (todo verificado + live en `laurent.trainingview.es`)

- **Landing — 12 secciones** reconciliadas con `13960:8270`:
  Navbar · Hero (fondo, glows, día activo gris, iconos sport) · Stats · Deportes (`SportGlyph` ×29)
  · Cómo · Features · Retos · Pricing · Roles · Testimonios · CTA · Footer.
- **Doctrina**: `DESIGN.md` §13 (icono sobre `primary-soft` = onyx).
- **Recuperación de contraseña** (board R003, `8522:4`):
  - `recovery-request` (C001-C003): panel `HeroVisual` (logo + escudo + "RECUPERA / TU ACCESO."
    + badge "ACCESO SEGURO") · caja anti-enum de seguridad · input de email con icono de sobre
    · claves i18n en 7 locales.
  - `recovery-verify` (C004-C007): mismo panel (logo + escudo + "NUEVA / CONTRASEÑA." + badge)
    · form de contraseña + medidor de fuerza.

## 6. Falta / en cola ⏳

- **Polish de `recovery`**: flecha en el botón + footer "PRIVACIDAD · TÉRMINOS · SOPORTE".
- **Resto del board de auth** (R002 `8522:3` + R003 `8522:4`), pantalla a pantalla:
  - Login (7 estados) · Register (varios) · Magic-Link · EmailVerify · OAuth
    (Google/Apple/Microsoft/Facebook) · Perfil-Inicial · flujos de menores.
  - 2FA: enroll · verify · disable · regenerate.
- **✅ Decisión resuelta (Figma `8528:229`)**: login/register usan el **panel claro estilo
  `HeroVisual`**, NO el navy actual. Fondo claro con **foto de atleta** tenue + **logo arriba** +
  pill "PERFORMANCE" + titular **"SUPERA / TUS / LÍMITES."** (lima+onyx uppercase italic) + badge
  inferior con rayo "OPTIMIZACIÓN DE ALTO RENDIMIENTO". El panel navy de `AuthSplitShell` está
  **desactualizado**. Reconciliar login/register = **refactor del shell compartido** (panel claro,
  sin card, OAuth en círculos) + asset de la foto. Es la siguiente pieza, y al ser shell compartido
  + zona sensible (auth) se hace con cuidado, paso a paso y verificando.

## 7. Limitaciones de la sesión (honestas)

- **Railway**: sin MCP ni `RAILWAY_TOKEN` → no puedo forzar el deploy; auto-deploya con latencia.
- **Logos de marca**: el sistema usa Lucide; no hay SVGs oficiales de marca (y el Figma tampoco
  los usa en "Sincroniza con").
