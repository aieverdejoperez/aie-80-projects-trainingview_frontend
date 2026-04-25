# R001 - Dossier Figma (Inventario completo)

> Bloque A - Landing Pública + Marketing + Legal - 27 sub-páginas desktop (C001-C027) + 22 mobile (C028-C049, página `R001 Mobile Staging`).
> File: `YYxnM1ZL3VM9VXW3c0NPYj` - Página principal `R001 A R007` (id `8214:7298`) - Página mobile `R001 Mobile Staging` (id `8469:2`).
> Generado por extracción automática de metadata Figma MCP (snapshot 2026-04-25).

## Tabla de contenidos

1. [Resumen ejecutivo](#resumen-ejecutivo)
2. [Frames desktop (C001-C027)](#frames-desktop-c001-c027)
   - R001.C001 - Home/Default
   - R001.C002 - Pricing/Default
   - R001.C003 - Features/Default
   - R001.C004 - FAQ/Default
   - R001.C005 - Contact/Default
   - R001.C006 - CookieBanner/Default
   - R001.C007 - CookieBanner/Expanded
   - R001.C008 - Home/Mobile
   - R001.C009 - Pricing/Mobile
   - R001.C010 - DISCARDED
   - R001.C011 - Pricing/CardTooltipState
   - R001.C012 - Pricing/TabEntrenadores
   - R001.C013 - Pricing/TabSalud
   - R001.C014 - Pricing/TabClubsCentros
   - R001.C015 - Empresa/About
   - R001.C016 - Carreras/List
   - R001.C017 - Carreras/Detail
   - R001.C018 - Soporte/HelpHub
   - R001.C019 - Blog/Hub
   - R001.C020 - Blog/Article
   - R001.C021 - Casos/Default
   - R001.C022 - Press/Kit
   - R001.C023 - Pricing/AddonModal
   - R001.C024 - Legal/Privacy
   - R001.C025 - Legal/Terms
   - R001.C026 - Legal/Cookies
   - R001.C027 - Legal/Notice
3. [Frames mobile (C028-C049 + C008/C009)](#frames-mobile-c028-c049--c008c009)
   - R001.C028 - Features/Mobile
   - R001.C029 - FAQ/Mobile
   - R001.C030 - Contact/Mobile
   - R001.C031 - CookieBanner/Mobile-Default
   - R001.C032 - CookieBanner/Mobile-Expanded
   - R001.C033 - Pricing/CardTooltip-Mobile
   - R001.C034 - Pricing/TabEntrenadores-Mobile
   - R001.C035 - Pricing/TabSalud-Mobile
   - R001.C036 - Pricing/TabClubsCentros-Mobile
   - R001.C037 - Empresa/About-Mobile
   - R001.C038 - Carreras/List-Mobile
   - R001.C039 - Carreras/Detail-Mobile
   - R001.C040 - Soporte/Mobile
   - R001.C041 - Blog/Hub-Mobile
   - R001.C042 - Blog/Article-Mobile
   - R001.C043 - Casos/Mobile
   - R001.C044 - Press/Mobile
   - R001.C045 - Pricing/AddonModal-Mobile
   - R001.C046 - Legal/Privacy-Mobile
   - R001.C047 - Legal/Terms-Mobile
   - R001.C048 - Legal/Cookies-Mobile
   - R001.C049 - Legal/Notice-Mobile
4. [Frames extra C028+ (no canónicos en página principal)](#frames-extra-c028-no-canónicos-en-página-principal)
5. [Notas de auditoría espacial](#notas-de-auditoría-espacial)

## ⚠️ Corrección 2026-04-25 (Lote 1.A audit)

**Mapping legacy ↔ canonical original tenía errores en C010-C014.** Tras audit del Agent procesando los 5 frames Pricing en `R001_LOTE1A_PRICING.md`, los node IDs reales son:

| C-id | Node ID original (incorrecto) | Node ID real | Estado |
|---|---|---|---|
| C010 | — | `8454:42` | DISCARDED placeholder (post-reset 2026-04-24) |
| C011 Pricing/CardTooltipState | `8454:42` | `8454:46` | 1440×900 (NO 1244) |
| C012 Pricing/TabEntrenadores | `8454:46` | `8454:50` | 1440×2152 |
| C013 Pricing/TabSalud | `8454:50` | `8454:54` | 1440×2152 |
| C014 Pricing/TabClubsCentros | `8454:54` | `8454:58` | 1440×2152 (NO 2272) |

Los frames C015-C027 también shiftean +4 (8454:62 → 8454:110). Ver `R001_DOSSIER.md` matriz cruzada actualizada para los IDs corregidos.

**Razón del shift:** un placeholder DISCARDED en `8454:42` ocupa el slot que originalmente se asumía CardTooltipState. Esto desplaza todos los frames C011+ por una posición.

## Resumen ejecutivo

- **Total frames R001 detectados:** 49 (27 desktop + 22 mobile staging).
- **Rango canónico desktop:** C001 -> C027 (consecutivos, **C010 = DISCARDED placeholder**).
- **Rango mobile:** C028 -> C049 (en página separada `R001 Mobile Staging`). C008 y C009 mantienen master en página principal (Home/Mobile, Pricing/Mobile).
- **Frames extra detectados (C050+):** ninguno. Inventario completo acorde a la spec.
- **Layout desktop:** todos a `y=200`, anchura 1440px excepto C008/C009 (390 mobile-in-desktop), gap horizontal canónico esperado 80px / step 1520px.
- **Layout mobile staging:** todos a `y=200`, anchura 390px, gap horizontal observado 200px (step 590px).

### Mapa de propósito por sub-página

| C-id | Nombre | Tipo | Tamaño |
|------|--------|------|--------|
| C001 | Home/Default | Página scroll | 1440x5800 |
| C002 | Pricing/Default | Página scroll | 1440x4400 |
| C003 | Features/Default | Página scroll | 1440x4800 |
| C004 | FAQ/Default | Página scroll | 1440x3600 |
| C005 | Contact/Default | Página scroll | 1440x2400 |
| C006 | CookieBanner/Default | Modal/Banner overlay | 1440x900 |
| C007 | CookieBanner/Expanded | Modal/Banner overlay | 1440x900 |
| C008 | Home/Mobile | Mobile (en master) | 390x6416 |
| C009 | Pricing/Mobile | Mobile (en master) | 390x5796 |
| C010 | DISCARDED | Página scroll | 1440x3000 |
| C011 | Pricing/CardTooltipState | Modal/Banner overlay | 1440x900 |
| C012 | Pricing/TabEntrenadores | Página scroll | 1440x2152 |
| C013 | Pricing/TabSalud | Página scroll | 1440x2152 |
| C014 | Pricing/TabClubsCentros | Página scroll | 1440x2152 |
| C015 | Empresa/About | Página scroll | 1440x4400 |
| C016 | Carreras/List | Página scroll | 1440x2800 |
| C017 | Carreras/Detail | Página scroll | 1440x3400 |
| C018 | Soporte/HelpHub | Página scroll | 1440x3200 |
| C019 | Blog/Hub | Página scroll | 1440x3400 |
| C020 | Blog/Article | Página scroll | 1440x4200 |
| C021 | Casos/Default | Página scroll | 1440x3600 |
| C022 | Press/Kit | Página scroll | 1440x3000 |
| C023 | Pricing/AddonModal | Modal/Banner overlay | 1440x900 |
| C024 | Legal/Privacy | Página scroll | 1440x2512 |
| C025 | Legal/Terms | Página scroll | 1440x2672 |
| C026 | Legal/Cookies | Página scroll | 1440x2192 |
| C027 | Legal/Notice | Página scroll | 1440x2352 |

## Frames desktop (C001-C027)

### R001.C001 - Home/Default

- **Node ID:** `8454:6`
- **Nombre completo:** `R001.C001 - Home/Default`
- **Position:** `(x=700, y=200)`
- **Size:** `1440 x 5800` px
- **Top-level children:** 9

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x680 | 2 |
| 3 | `frame` | `SocialProof` | (0, 752) | 1440x120 | 2 |
| 4 | `frame` | `Features` | (0, 872) | 1440x880 | 2 |
| 5 | `frame` | `Sports` | (0, 1752) | 1440x280 | 2 |
| 6 | `frame` | `Segments` | (0, 2032) | 1440x640 | 2 |
| 7 | `frame` | `Testimonials` | (0, 2672) | 1440x520 | 2 |
| 8 | `frame` | `FinalCTA` | (0, 3192) | 1440x360 | 3 |
| 9 | `frame` | `LandingFooter` | (0, 3552) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `SocialProof` - `Features` - `Sports` - `Segments` - `Testimonials` - `FinalCTA` - `LandingFooter`

### R001.C002 - Pricing/Default

- **Node ID:** `8454:10`
- **Nombre completo:** `R001.C002 - Pricing/Default`
- **Position:** `(x=2220, y=200)`
- **Size:** `1440 x 4400` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `PHero` | (0, 72) | 1440x360 | 4 |
| 3 | `frame` | `PCards` | (0, 432) | 1440x900 | 1 |
| 4 | `frame` | `Addons` | (0, 1332) | 1440x680 | 2 |
| 5 | `frame` | `CmpTease` | (0, 2012) | 1440x180 | 2 |
| 6 | `frame` | `FAQ` | (0, 2192) | 1440x680 | 2 |
| 7 | `frame` | `LandingFooter` | (0, 2872) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `PHero` - `PCards` - `Addons` - `CmpTease` - `FAQ` - `LandingFooter`

### R001.C003 - Features/Default

- **Node ID:** `8454:14`
- **Nombre completo:** `R001.C003 - Features/Default`
- **Position:** `(x=3740, y=200)`
- **Size:** `1440 x 4800` px
- **Top-level children:** 10

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `FHero` | (0, 72) | 1440x360 | 3 |
| 3 | `frame` | `F-0` | (0, 432) | 1440x560 | 2 |
| 4 | `frame` | `F-1` | (0, 992) | 1440x560 | 2 |
| 5 | `frame` | `F-2` | (0, 1552) | 1440x560 | 2 |
| 6 | `frame` | `F-3` | (0, 2112) | 1440x560 | 2 |
| 7 | `frame` | `F-4` | (0, 2672) | 1440x560 | 2 |
| 8 | `frame` | `F-5` | (0, 3232) | 1440x560 | 2 |
| 9 | `frame` | `CTA` | (0, 3792) | 1440x280 | 3 |
| 10 | `frame` | `LandingFooter` | (0, 4072) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `FHero` - `F-0` - `F-1` - `F-2` - `F-3` - `F-4` - `F-5` - `CTA` - `LandingFooter`

### R001.C004 - FAQ/Default

- **Node ID:** `8454:18`
- **Nombre completo:** `R001.C004 - FAQ/Default`
- **Position:** `(x=5260, y=200)`
- **Size:** `1440 x 3600` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `SH` | (0, 72) | 1440x440 | 4 |
| 3 | `frame` | `FL` | (0, 512) | 1440x80 | 7 |
| 4 | `frame` | `LST` | (0, 592) | 1440x1840 | 12 |
| 5 | `frame` | `CTA` | (0, 2432) | 1440x200 | 2 |
| 6 | `frame` | `LandingFooter` | (0, 2632) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `SH` - `FL` - `LST` - `CTA` - `LandingFooter`

### R001.C005 - Contact/Default

- **Node ID:** `8454:22`
- **Nombre completo:** `R001.C005 - Contact/Default`
- **Position:** `(x=6780, y=200)`
- **Size:** `1440 x 2400` px
- **Top-level children:** 4

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x300 | 3 |
| 3 | `frame` | `Body` | (0, 372) | 1440x1280 | 2 |
| 4 | `frame` | `LandingFooter` | (0, 1652) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Body` - `LandingFooter`

### R001.C006 - CookieBanner/Default

- **Node ID:** `8454:26`
- **Nombre completo:** `R001.C006 - CookieBanner/Default`
- **Position:** `(x=8300, y=200)`
- **Size:** `1440 x 900` px
- **Top-level children:** 2

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `HomeBgMini` | (0, 0) | 1440x900 | 3 |
| 2 | `frame` | `CookieBanner` | (0, 900) | 1280x84 | 2 |

**Secciones identificadas:** `HomeBgMini` - `CookieBanner`

### R001.C007 - CookieBanner/Expanded

- **Node ID:** `8454:30`
- **Nombre completo:** `R001.C007 - CookieBanner/Expanded`
- **Position:** `(x=9820, y=200)`
- **Size:** `1440 x 900` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `HomeBgMini` | (0, 0) | 1440x900 | 3 |
| 2 | `frame` | `Overlay` | (0, 900) | 1440x900 | 0 |
| 3 | `frame` | `CookieModal` | (0, 1800) | 720x620 | 7 |

**Secciones identificadas:** `HomeBgMini` - `Overlay` - `CookieModal`

### R001.C008 - Home/Mobile

- **Node ID:** `8454:34`
- **Nombre completo:** `R001.C008 - Home/Mobile`
- **Position:** `(x=11340, y=200)`
- **Size:** `390 x 6416` px
- **Top-level children:** 9

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x640 | 7 |
| 3 | `frame` | `SP` | (0, 696) | 390x140 | 3 |
| 4 | `frame` | `Features` | (0, 836) | 390x1880 | 4 |
| 5 | `frame` | `Sports` | (0, 2716) | 390x280 | 2 |
| 6 | `frame` | `Seg` | (0, 2996) | 390x1480 | 4 |
| 7 | `frame` | `Test` | (0, 4476) | 390x1100 | 4 |
| 8 | `frame` | `FCTA` | (0, 5576) | 390x300 | 4 |
| 9 | `frame` | `LandingFooterM` | (0, 5876) | 390x540 | 7 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `SP` - `Features` - `Sports` - `Seg` - `Test` - `FCTA` - `LandingFooterM`

### R001.C009 - Pricing/Mobile

- **Node ID:** `8454:38`
- **Nombre completo:** `R001.C009 - Pricing/Mobile`
- **Position:** `(x=12860, y=200)`
- **Size:** `390 x 5796` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `PH` | (0, 56) | 390x360 | 4 |
| 3 | `frame` | `PC` | (0, 416) | 390x2200 | 3 |
| 4 | `frame` | `Ad` | (0, 2616) | 390x1640 | 6 |
| 5 | `frame` | `CT` | (0, 4256) | 390x160 | 2 |
| 6 | `frame` | `FQ` | (0, 4416) | 390x840 | 6 |
| 7 | `frame` | `LandingFooterM` | (0, 5256) | 390x540 | 7 |

**Secciones identificadas:** `LandingHeaderM` - `PH` - `PC` - `Ad` - `CT` - `FQ` - `LandingFooterM`

### R001.C010 - DISCARDED

- **Node ID:** `8454:42`
- **Nombre completo:** `R001.C010 - DISCARDED`
- **Position:** `(x=14380, y=200)`
- **Size:** `1440 x 3000` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `text` | `R001.C010` | (32, 32) | 76x17 | 0 |
| 2 | `text` | `DISCARDED` | (32, 56) | 188x39 | 0 |
| 3 | `text` | `Slot vacío - este ID quedó descartado en la sesión R001-SYNC del 24-abr` | (32, 100) | 489x17 | 0 |

**Secciones identificadas:** `R001.C010` - `DISCARDED` - `Slot vacío - este ID quedó descartado en la sesión R001-SYNC del 24-abr`

### R001.C011 - Pricing/CardTooltipState

- **Node ID:** `8454:46`
- **Nombre completo:** `R001.C011 - Pricing/CardTooltipState`
- **Position:** `(x=15900, y=200)`
- **Size:** `1440 x 900` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `PrBgMini` | (0, 0) | 1440x900 | 3 |
| 2 | `frame` | `Tooltip` | (0, 900) | 320x180 | 4 |
| 3 | `frame` | `ar` | (0, 1091.313720703125) | 22.627418518066406x22.627418518066406 | 0 |

**Secciones identificadas:** `PrBgMini` - `Tooltip` - `ar`

### R001.C012 - Pricing/TabEntrenadores

- **Node ID:** `8454:50`
- **Nombre completo:** `R001.C012 - Pricing/TabEntrenadores`
- **Position:** `(x=17420, y=200)`
- **Size:** `1440 x 2152` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `PHero` | (0, 72) | 1440x360 | 4 |
| 3 | `frame` | `PCards` | (0, 432) | 1440x880 | 1 |
| 4 | `frame` | `FN` | (0, 1312) | 1440x140 | 1 |
| 5 | `frame` | `CTA` | (0, 1452) | 1440x240 | 3 |
| 6 | `frame` | `LandingFooter` | (0, 1692) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `PHero` - `PCards` - `FN` - `CTA` - `LandingFooter`

### R001.C013 - Pricing/TabSalud

- **Node ID:** `8454:54`
- **Nombre completo:** `R001.C013 - Pricing/TabSalud`
- **Position:** `(x=18940, y=200)`
- **Size:** `1440 x 2152` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `PHero` | (0, 72) | 1440x360 | 4 |
| 3 | `frame` | `PCards` | (0, 432) | 1440x880 | 1 |
| 4 | `frame` | `FN` | (0, 1312) | 1440x140 | 1 |
| 5 | `frame` | `CTA` | (0, 1452) | 1440x240 | 3 |
| 6 | `frame` | `LandingFooter` | (0, 1692) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `PHero` - `PCards` - `FN` - `CTA` - `LandingFooter`

### R001.C014 - Pricing/TabClubsCentros

- **Node ID:** `8454:58`
- **Nombre completo:** `R001.C014 - Pricing/TabClubsCentros`
- **Position:** `(x=20460, y=200)`
- **Size:** `1440 x 2152` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `PHero` | (0, 72) | 1440x360 | 4 |
| 3 | `frame` | `PCards` | (0, 432) | 1440x880 | 1 |
| 4 | `frame` | `FN` | (0, 1312) | 1440x140 | 1 |
| 5 | `frame` | `CTA` | (0, 1452) | 1440x240 | 3 |
| 6 | `frame` | `LandingFooter` | (0, 1692) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `PHero` - `PCards` - `FN` - `CTA` - `LandingFooter`

### R001.C015 - Empresa/About

- **Node ID:** `8454:62`
- **Nombre completo:** `R001.C015 - Empresa/About`
- **Position:** `(x=21980, y=200)`
- **Size:** `1440 x 4400` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x360 | 3 |
| 3 | `frame` | `Manifesto` | (0, 432) | 1440x440 | 3 |
| 4 | `frame` | `Pilares` | (0, 872) | 1440x640 | 2 |
| 5 | `frame` | `Equipo` | (0, 1512) | 1440x640 | 2 |
| 6 | `frame` | `CTA` | (0, 2152) | 1440x280 | 3 |
| 7 | `frame` | `LandingFooter` | (0, 2432) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Manifesto` - `Pilares` - `Equipo` - `CTA` - `LandingFooter`

### R001.C016 - Carreras/List

- **Node ID:** `8454:66`
- **Nombre completo:** `R001.C016 - Carreras/List`
- **Position:** `(x=23500, y=200)`
- **Size:** `1440 x 2800` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x360 | 3 |
| 3 | `frame` | `Filters` | (0, 432) | 1440x100 | 8 |
| 4 | `frame` | `JobList` | (0, 532) | 1440x1340 | 9 |
| 5 | `frame` | `LandingFooter` | (0, 1872) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Filters` - `JobList` - `LandingFooter`

### R001.C017 - Carreras/Detail

- **Node ID:** `8454:70`
- **Nombre completo:** `R001.C017 - Carreras/Detail`
- **Position:** `(x=25020, y=200)`
- **Size:** `1440 x 3400` px
- **Top-level children:** 4

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `JobHero` | (0, 72) | 1440x360 | 5 |
| 3 | `frame` | `Body` | (0, 432) | 1440x2400 | 2 |
| 4 | `frame` | `LandingFooter` | (0, 2832) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `JobHero` - `Body` - `LandingFooter`

### R001.C018 - Soporte/HelpHub

- **Node ID:** `8455:2`
- **Nombre completo:** `R001.C018 - Soporte/HelpHub`
- **Position:** `(x=26540, y=200)`
- **Size:** `1440 x 3200` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `SH` | (0, 72) | 1440x440 | 4 |
| 3 | `frame` | `CG` | (0, 512) | 1440x780 | 2 |
| 4 | `frame` | `PA` | (0, 1292) | 1440x520 | 2 |
| 5 | `frame` | `CT` | (0, 1812) | 1440x280 | 2 |
| 6 | `frame` | `LandingFooter` | (0, 2092) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `SH` - `CG` - `PA` - `CT` - `LandingFooter`

### R001.C019 - Blog/Hub

- **Node ID:** `8455:6`
- **Nombre completo:** `R001.C019 - Blog/Hub`
- **Position:** `(x=28060, y=200)`
- **Size:** `1440 x 3400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x300 | 3 |
| 3 | `frame` | `Cats` | (0, 372) | 1440x80 | 7 |
| 4 | `frame` | `Feat` | (0, 452) | 1440x440 | 2 |
| 5 | `frame` | `BG` | (0, 892) | 1440x1480 | 2 |
| 6 | `frame` | `LandingFooter` | (0, 2372) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Cats` - `Feat` - `BG` - `LandingFooter`

### R001.C020 - Blog/Article

- **Node ID:** `8455:10`
- **Nombre completo:** `R001.C020 - Blog/Article`
- **Position:** `(x=29580, y=200)`
- **Size:** `1440 x 4200` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `HH` | (0, 72) | 1440x440 | 3 |
| 3 | `frame` | `Cov` | (0, 512) | 1440x460 | 1 |
| 4 | `frame` | `Bd` | (0, 972) | 1440x2400 | 2 |
| 5 | `frame` | `Rel` | (0, 3372) | 1440x440 | 2 |
| 6 | `frame` | `LandingFooter` | (0, 3812) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `HH` - `Cov` - `Bd` - `Rel` - `LandingFooter`

### R001.C021 - Casos/Default

- **Node ID:** `8455:14`
- **Nombre completo:** `R001.C021 - Casos/Default`
- **Position:** `(x=31100, y=200)`
- **Size:** `1440 x 3600` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x360 | 3 |
| 3 | `frame` | `SB` | (0, 432) | 1440x180 | 4 |
| 4 | `frame` | `CS` | (0, 612) | 1440x2200 | 3 |
| 5 | `frame` | `CTA` | (0, 2812) | 1440x280 | 3 |
| 6 | `frame` | `LandingFooter` | (0, 3092) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `SB` - `CS` - `CTA` - `LandingFooter`

### R001.C022 - Press/Kit

- **Node ID:** `8455:18`
- **Nombre completo:** `R001.C022 - Press/Kit`
- **Position:** `(x=32620, y=200)`
- **Size:** `1440 x 3000` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x300 | 3 |
| 3 | `frame` | `QF` | (0, 372) | 1440x300 | 4 |
| 4 | `frame` | `RS` | (0, 672) | 1440x640 | 2 |
| 5 | `frame` | `BP` | (0, 1312) | 1440x520 | 2 |
| 6 | `frame` | `CP` | (0, 1832) | 1440x180 | 2 |
| 7 | `frame` | `LandingFooter` | (0, 2012) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `QF` - `RS` - `BP` - `CP` - `LandingFooter`

### R001.C023 - Pricing/AddonModal

- **Node ID:** `8455:22`
- **Nombre completo:** `R001.C023 - Pricing/AddonModal`
- **Position:** `(x=34140, y=200)`
- **Size:** `1440 x 900` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `PrBgMini` | (0, 0) | 1440x900 | 3 |
| 2 | `frame` | `Overlay` | (0, 900) | 1440x900 | 0 |
| 3 | `frame` | `AddonModal` | (0, 1800) | 640x640 | 14 |

**Secciones identificadas:** `PrBgMini` - `Overlay` - `AddonModal`

### R001.C024 - Legal/Privacy

- **Node ID:** `8455:26`
- **Nombre completo:** `R001.C024 - Legal/Privacy`
- **Position:** `(x=35660, y=200)`
- **Size:** `1440 x 2512` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x280 | 3 |
| 3 | `frame` | `Body` | (0, 352) | 1440x1520 | 2 |
| 4 | `frame` | `CCT` | (0, 1872) | 1440x180 | 2 |
| 5 | `frame` | `LandingFooter` | (0, 2052) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Body` - `CCT` - `LandingFooter`

### R001.C025 - Legal/Terms

- **Node ID:** `8455:30`
- **Nombre completo:** `R001.C025 - Legal/Terms`
- **Position:** `(x=37180, y=200)`
- **Size:** `1440 x 2672` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x280 | 3 |
| 3 | `frame` | `Body` | (0, 352) | 1440x1680 | 2 |
| 4 | `frame` | `CCT` | (0, 2032) | 1440x180 | 2 |
| 5 | `frame` | `LandingFooter` | (0, 2212) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Body` - `CCT` - `LandingFooter`

### R001.C026 - Legal/Cookies

- **Node ID:** `8455:34`
- **Nombre completo:** `R001.C026 - Legal/Cookies`
- **Position:** `(x=38700, y=200)`
- **Size:** `1440 x 2192` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x280 | 3 |
| 3 | `frame` | `Body` | (0, 352) | 1440x1200 | 2 |
| 4 | `frame` | `CCT` | (0, 1552) | 1440x180 | 2 |
| 5 | `frame` | `LandingFooter` | (0, 1732) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Body` - `CCT` - `LandingFooter`

### R001.C027 - Legal/Notice

- **Node ID:** `8455:38`
- **Nombre completo:** `R001.C027 - Legal/Notice`
- **Position:** `(x=40220, y=200)`
- **Size:** `1440 x 2352` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeader` | (0, 0) | 1440x72 | 3 |
| 2 | `frame` | `Hero` | (0, 72) | 1440x280 | 3 |
| 3 | `frame` | `Body` | (0, 352) | 1440x1360 | 2 |
| 4 | `frame` | `CCT` | (0, 1712) | 1440x180 | 2 |
| 5 | `frame` | `LandingFooter` | (0, 1892) | 1440x460 | 3 |

**Secciones identificadas:** `LandingHeader` - `Hero` - `Body` - `CCT` - `LandingFooter`

## Frames mobile (C028-C049 + C008/C009)

> **Nota:** C008 (Home/Mobile, node `8454:34`) y C009 (Pricing/Mobile, node `8454:38`) viven en la página principal `R001 A R007`. Los frames C028-C049 viven en página dedicada `R001 Mobile Staging` (id `8469:2`). El row marker en mobile staging declara: *"22 sub-páginas mobile C028 -> C049, 390x variable px. Master canon en R001 A R007: C008 = Home/Mobile, C009 = Pricing/Mobile"*.

### R001.C008 - Home/Mobile (en `R001 A R007`)

- **Node ID:** `8454:34` - **Página:** `R001 A R007` (id `8214:7298`)
- **Position:** `(x=11340, y=200)` - **Size:** `390 x 6416`
- **Top-level children:** 9
- **Secciones:** `LandingHeaderM` - `Hero` - `SP` - `Features` - `Sports` - `Seg` - `Test` - `FCTA` - `LandingFooterM`

### R001.C009 - Pricing/Mobile (en `R001 A R007`)

- **Node ID:** `8454:38` - **Página:** `R001 A R007` (id `8214:7298`)
- **Position:** `(x=12860, y=200)` - **Size:** `390 x 5796`
- **Top-level children:** 7
- **Secciones:** `LandingHeaderM` - `PH` - `PC` - `Ad` - `CT` - `FQ` - `LandingFooterM`

### R001.C028 - Features/Mobile

- **Node ID:** `8469:8` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=700, y=200)` - **Size:** `390 x 5800` px
- **Top-level children:** 10

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x320 | 3 |
| 3 | `frame` | `F-0` | (0, 376) | 390x720 | 2 |
| 4 | `frame` | `F-1` | (0, 1096) | 390x720 | 2 |
| 5 | `frame` | `F-2` | (0, 1816) | 390x720 | 2 |
| 6 | `frame` | `F-3` | (0, 2536) | 390x720 | 2 |
| 7 | `frame` | `F-4` | (0, 3256) | 390x720 | 2 |
| 8 | `frame` | `F-5` | (0, 3976) | 390x720 | 2 |
| 9 | `frame` | `CTA` | (0, 4696) | 390x240 | 3 |
| 10 | `frame` | `LandingFooterM` | (0, 4936) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `F-0` - `F-1` - `F-2` - `F-3` - `F-4` - `F-5` - `CTA` - `LandingFooterM`

### R001.C029 - FAQ/Mobile

- **Node ID:** `8469:12` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=1290, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x300 | 3 |
| 3 | `frame` | `SH` | (0, 356) | 390x88 | 1 |
| 4 | `frame` | `FL` | (0, 444) | 390x72 | 7 |
| 5 | `frame` | `LST` | (0, 516) | 390x3140 | 12 |
| 6 | `frame` | `CTA` | (0, 3656) | 390x220 | 3 |
| 7 | `frame` | `LandingFooterM` | (0, 3876) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `SH` - `FL` - `LST` - `CTA` - `LandingFooterM`

### R001.C030 - Contact/Mobile

- **Node ID:** `8469:16` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=1880, y=200)` - **Size:** `390 x 3600` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x320 | 3 |
| 3 | `frame` | `FM` | (0, 376) | 390x1320 | 1 |
| 4 | `frame` | `SD` | (0, 1696) | 390x1100 | 6 |
| 5 | `frame` | `LandingFooterM` | (0, 2796) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `FM` - `SD` - `LandingFooterM`

### R001.C031 - CookieBanner/Mobile-Default

- **Node ID:** `8469:20` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=2470, y=200)` - **Size:** `390 x 844` px
- **Top-level children:** 2

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `HomeBgMini` | (0, 0) | 390x844 | 2 |
| 2 | `frame` | `CookieBanner` | (20, 640) | 350x180 | 3 |

**Secciones identificadas:** `HomeBgMini` - `CookieBanner`

### R001.C032 - CookieBanner/Mobile-Expanded

- **Node ID:** `8469:24` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=3060, y=200)` - **Size:** `390 x 844` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `HomeBgMini` | (0, 0) | 390x844 | 1 |
| 2 | `frame` | `Ov` | (0, 0) | 390x844 | 0 |
| 3 | `frame` | `Sheet` | (0, 124) | 390x720 | 8 |

**Secciones identificadas:** `HomeBgMini` - `Ov` - `Sheet`

### R001.C033 - Pricing/CardTooltip-Mobile

- **Node ID:** `8469:28` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=3650, y=200)` - **Size:** `390 x 844` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `PrBgMini` | (0, 0) | 390x844 | 1 |
| 2 | `frame` | `Ov` | (0, 0) | 390x844 | 0 |
| 3 | `frame` | `Sheet` | (0, 484) | 390x360 | 7 |

**Secciones identificadas:** `PrBgMini` - `Ov` - `Sheet`

### R001.C034 - Pricing/TabEntrenadores-Mobile

- **Node ID:** `8469:32` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=4240, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `PH` | (0, 56) | 390x360 | 4 |
| 3 | `frame` | `PC` | (0, 416) | 390x2000 | 3 |
| 4 | `frame` | `FN` | (0, 2416) | 390x120 | 1 |
| 5 | `frame` | `CTA` | (0, 2536) | 390x220 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 2756) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `PH` - `PC` - `FN` - `CTA` - `LandingFooterM`

### R001.C035 - Pricing/TabSalud-Mobile

- **Node ID:** `8469:36` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=4830, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `PH` | (0, 56) | 390x360 | 4 |
| 3 | `frame` | `PC` | (0, 416) | 390x720 | 1 |
| 4 | `frame` | `FN` | (0, 1136) | 390x120 | 1 |
| 5 | `frame` | `CTA` | (0, 1256) | 390x220 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 1476) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `PH` - `PC` - `FN` - `CTA` - `LandingFooterM`

### R001.C036 - Pricing/TabClubsCentros-Mobile

- **Node ID:** `8469:40` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=5420, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `PH` | (0, 56) | 390x360 | 4 |
| 3 | `frame` | `PC` | (0, 416) | 390x2000 | 3 |
| 4 | `frame` | `FN` | (0, 2416) | 390x120 | 1 |
| 5 | `frame` | `CTA` | (0, 2536) | 390x220 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 2756) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `PH` - `PC` - `FN` - `CTA` - `LandingFooterM`

### R001.C037 - Empresa/About-Mobile

- **Node ID:** `8469:44` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=6010, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x360 | 3 |
| 3 | `frame` | `Mf` | (0, 416) | 390x440 | 3 |
| 4 | `frame` | `Pl` | (0, 856) | 390x1340 | 4 |
| 5 | `frame` | `Eq` | (0, 2196) | 390x780 | 3 |
| 6 | `frame` | `CTA` | (0, 2976) | 390x280 | 4 |
| 7 | `frame` | `LandingFooterM` | (0, 3256) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `Mf` - `Pl` - `Eq` - `CTA` - `LandingFooterM`

### R001.C038 - Carreras/List-Mobile

- **Node ID:** `8469:48` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=6600, y=200)` - **Size:** `390 x 3400` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x360 | 3 |
| 3 | `frame` | `Flt` | (0, 416) | 390x96 | 7 |
| 4 | `frame` | `JL` | (0, 512) | 390x2300 | 9 |
| 5 | `frame` | `LandingFooterM` | (0, 2812) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `Flt` - `JL` - `LandingFooterM`

### R001.C039 - Carreras/Detail-Mobile

- **Node ID:** `8469:52` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=7190, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 5

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `JH` | (0, 56) | 390x360 | 5 |
| 3 | `frame` | `Bd` | (0, 416) | 390x2800 | 4 |
| 4 | `frame` | `AF` | (0, 3216) | 390x780 | 1 |
| 5 | `frame` | `LandingFooterM` | (0, 3996) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `JH` - `Bd` - `AF` - `LandingFooterM`

### R001.C040 - Soporte/Mobile

- **Node ID:** `8469:56` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=7780, y=200)` - **Size:** `390 x 3600` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `SH` | (0, 56) | 390x360 | 4 |
| 3 | `frame` | `CG` | (0, 416) | 390x680 | 4 |
| 4 | `frame` | `PA` | (0, 1096) | 390x640 | 6 |
| 5 | `frame` | `CT` | (0, 1736) | 390x280 | 4 |
| 6 | `frame` | `LandingFooterM` | (0, 2016) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `SH` - `CG` - `PA` - `CT` - `LandingFooterM`

### R001.C041 - Blog/Hub-Mobile

- **Node ID:** `8469:60` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=8370, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x280 | 3 |
| 3 | `frame` | `Cats` | (0, 336) | 390x72 | 7 |
| 4 | `frame` | `Feat` | (0, 408) | 390x520 | 1 |
| 5 | `frame` | `BG` | (0, 928) | 390x2680 | 7 |
| 6 | `frame` | `LandingFooterM` | (0, 3608) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `Cats` - `Feat` - `BG` - `LandingFooterM`

### R001.C042 - Blog/Article-Mobile

- **Node ID:** `8469:64` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=8960, y=200)` - **Size:** `390 x 4800` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `HH` | (0, 56) | 390x440 | 3 |
| 3 | `frame` | `Cov` | (0, 496) | 390x300 | 1 |
| 4 | `frame` | `Bd` | (0, 796) | 390x2900 | 11 |
| 5 | `frame` | `Rel` | (0, 3696) | 390x680 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 4376) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `HH` - `Cov` - `Bd` - `Rel` - `LandingFooterM`

### R001.C043 - Casos/Mobile

- **Node ID:** `8469:68` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=9550, y=200)` - **Size:** `390 x 4400` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x360 | 3 |
| 3 | `frame` | `SB` | (0, 416) | 390x280 | 2 |
| 4 | `frame` | `CS` | (0, 696) | 390x2800 | 3 |
| 5 | `frame` | `CTA` | (0, 3496) | 390x240 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 3736) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `SB` - `CS` - `CTA` - `LandingFooterM`

### R001.C044 - Press/Mobile

- **Node ID:** `8469:72` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=10140, y=200)` - **Size:** `390 x 3400` px
- **Top-level children:** 7

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x300 | 3 |
| 3 | `frame` | `QF` | (0, 356) | 390x440 | 2 |
| 4 | `frame` | `RS` | (0, 796) | 390x780 | 6 |
| 5 | `frame` | `BP` | (0, 1576) | 390x440 | 2 |
| 6 | `frame` | `CP` | (0, 2016) | 390x180 | 3 |
| 7 | `frame` | `LandingFooterM` | (0, 2196) | 390x500 | 6 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `QF` - `RS` - `BP` - `CP` - `LandingFooterM`

### R001.C045 - Pricing/AddonModal-Mobile

- **Node ID:** `8469:76` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=10730, y=200)` - **Size:** `390 x 844` px
- **Top-level children:** 3

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `PrBgMini` | (0, 0) | 390x844 | 1 |
| 2 | `frame` | `Ov` | (0, 0) | 390x844 | 0 |
| 3 | `frame` | `Modal` | (0, 124) | 390x720 | 15 |

**Secciones identificadas:** `PrBgMini` - `Ov` - `Modal`

### R001.C046 - Legal/Privacy-Mobile

- **Node ID:** `8469:80` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=11320, y=200)` - **Size:** `390 x 2256` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x280 | 3 |
| 3 | `frame` | `TOC` | (0, 336) | 390x200 | 1 |
| 4 | `frame` | `Bd` | (0, 536) | 390x1040 | 6 |
| 5 | `frame` | `CCT` | (0, 1576) | 390x180 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 1756) | 390x500 | 5 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `TOC` - `Bd` - `CCT` - `LandingFooterM`

### R001.C047 - Legal/Terms-Mobile

- **Node ID:** `8469:84` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=11910, y=200)` - **Size:** `390 x 2466` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x280 | 3 |
| 3 | `frame` | `TOC` | (0, 336) | 390x230 | 1 |
| 4 | `frame` | `Bd` | (0, 566) | 390x1220 | 7 |
| 5 | `frame` | `CCT` | (0, 1786) | 390x180 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 1966) | 390x500 | 5 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `TOC` - `Bd` - `CCT` - `LandingFooterM`

### R001.C048 - Legal/Cookies-Mobile

- **Node ID:** `8469:88` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=12500, y=200)` - **Size:** `390 x 2256` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x280 | 3 |
| 3 | `frame` | `TOC` | (0, 336) | 390x200 | 1 |
| 4 | `frame` | `Bd` | (0, 536) | 390x1040 | 6 |
| 5 | `frame` | `CCT` | (0, 1576) | 390x180 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 1756) | 390x500 | 5 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `TOC` - `Bd` - `CCT` - `LandingFooterM`

### R001.C049 - Legal/Notice-Mobile

- **Node ID:** `8469:92` - **Página:** `R001 Mobile Staging` (id `8469:2`)
- **Position:** `(x=13090, y=200)` - **Size:** `390 x 2466` px
- **Top-level children:** 6

**Estructura (children directos):**

| # | Tag | Name | Position | Size | Sub-children |
|---|-----|------|----------|------|--------------|
| 1 | `frame` | `LandingHeaderM` | (0, 0) | 390x56 | 2 |
| 2 | `frame` | `Hero` | (0, 56) | 390x280 | 3 |
| 3 | `frame` | `TOC` | (0, 336) | 390x230 | 1 |
| 4 | `frame` | `Bd` | (0, 566) | 390x1220 | 7 |
| 5 | `frame` | `CCT` | (0, 1786) | 390x180 | 3 |
| 6 | `frame` | `LandingFooterM` | (0, 1966) | 390x500 | 5 |

**Secciones identificadas:** `LandingHeaderM` - `Hero` - `TOC` - `Bd` - `CCT` - `LandingFooterM`

## Frames extra C028+ (no canónicos en página principal)

En la **página principal** `R001 A R007` no existen frames > C027 - el rango está limitado a C001-C027 por especificación. Los frames C028-C049 viven en página separada `R001 Mobile Staging` y son **canónicos** dentro de su contexto mobile. **No hay frames fuera de spec ni huérfanos detectados.**

| Origen | Rango C | Tipo | Estado |
|--------|---------|------|--------|
| `R001 A R007` (master) | C001-C027 | Desktop + 2 mobile (C008/C009) | Canónico |
| `R001 Mobile Staging` | C028-C049 | Mobile-only (variantes responsive) | Canónico (página dedicada) |

## Notas de auditoría espacial

### Desktop (página `R001 A R007`)

- **Overlaps detectados:** 0

- **Análisis de gaps horizontales** (todos los frames a `y=200`, ordenados por x):

| Anterior | width | gap -> siguiente | Siguiente | Esperado 80px |
|----------|-------|------------------|-----------|---------------|
| `Home/Default` | 1440 | 80px | `Pricing/Default` | OK |
| `Pricing/Default` | 1440 | 80px | `Features/Default` | OK |
| `Features/Default` | 1440 | 80px | `FAQ/Default` | OK |
| `FAQ/Default` | 1440 | 80px | `Contact/Default` | OK |
| `Contact/Default` | 1440 | 80px | `CookieBanner/Default` | OK |
| `CookieBanner/Default` | 1440 | 80px | `CookieBanner/Expanded` | OK |
| `CookieBanner/Expanded` | 1440 | 80px | `Home/Mobile` | OK |
| `Home/Mobile` | 390 | 1130px | `Pricing/Mobile` | ANOMALIA (1130px) |
| `Pricing/Mobile` | 390 | 1130px | `DISCARDED` | ANOMALIA (1130px) |
| `DISCARDED` | 1440 | 80px | `Pricing/CardTooltipState` | OK |
| `Pricing/CardTooltipState` | 1440 | 80px | `Pricing/TabEntrenadores` | OK |
| `Pricing/TabEntrenadores` | 1440 | 80px | `Pricing/TabSalud` | OK |
| `Pricing/TabSalud` | 1440 | 80px | `Pricing/TabClubsCentros` | OK |
| `Pricing/TabClubsCentros` | 1440 | 80px | `Empresa/About` | OK |
| `Empresa/About` | 1440 | 80px | `Carreras/List` | OK |
| `Carreras/List` | 1440 | 80px | `Carreras/Detail` | OK |
| `Carreras/Detail` | 1440 | 80px | `Soporte/HelpHub` | OK |
| `Soporte/HelpHub` | 1440 | 80px | `Blog/Hub` | OK |
| `Blog/Hub` | 1440 | 80px | `Blog/Article` | OK |
| `Blog/Article` | 1440 | 80px | `Casos/Default` | OK |
| `Casos/Default` | 1440 | 80px | `Press/Kit` | OK |
| `Press/Kit` | 1440 | 80px | `Pricing/AddonModal` | OK |
| `Pricing/AddonModal` | 1440 | 80px | `Legal/Privacy` | OK |
| `Legal/Privacy` | 1440 | 80px | `Legal/Terms` | OK |
| `Legal/Terms` | 1440 | 80px | `Legal/Cookies` | OK |
| `Legal/Cookies` | 1440 | 80px | `Legal/Notice` | OK |

**Anomalías detectadas (desktop):**

- Entre `Home/Mobile` (w=390) y `Pricing/Mobile`: gap = **1130px** (esperado 80). Causa: `Home/Mobile` es frame mobile (390px) en página desktop - ocupa slot de 1440px, dejando hueco artificial de 1130px.
- Entre `Pricing/Mobile` (w=390) y `DISCARDED`: gap = **1130px** (esperado 80). Causa: `Pricing/Mobile` es frame mobile (390px) en página desktop - ocupa slot de 1440px, dejando hueco artificial de 1130px.

> Las anomalías son estructurales (no errores): C008 Home/Mobile y C009 Pricing/Mobile son frames de 390px insertados en grid de 1440px con step 1520. El gap real (frame-a-frame) no es 80, pero el step canónico (`x_next - x_current = 1520`) sí se mantiene. Verificación numérica:

Step canónico `x_next - x_current = 1520px` se mantiene en TODA la fila desktop (incluido C008/C009).

### Mobile (página `R001 Mobile Staging`)

- **Overlaps detectados:** 0

- **Step horizontal canónico mobile:** 590px (390 width + 200 gap). Verificación:

  Step `590px` regular en TODA la fila mobile staging C028-C049. Sin anomalías.

### Bloque envelope mobile

- `Block_R001_Mobile_Envelope` (id `8469:3`): pos `(0, 0)`, size `380 x 4400`. Contiene 3 textos descriptivos (R001 + MOBILE STAGING + spec text).
- Row marker (`R001 - LANDING PUBLICA MOBILE...`, id `8469:7`): pos `(700, 140)`, size `1328 x 29`.
- No solapa con ningún frame de contenido (frames inician en `y=200`, gap de 31px).

### Row marker desktop

- Row marker desktop encontrado en lista top-level: `R001 - LANDING PUBLICA - 27 sub-páginas (C001 -> C027, C010 discarded)...` (id `8454:74`, pos `(700, 140)`, size `1465 x 29`).
- Sin overlaps con frames de contenido (gap vertical 31px hasta `y=200`).

---

**Resumen final:** Estructura espacial limpia. 0 overlaps reales, 0 frames extra fuera de spec. Inventario R001 completo: **27 desktop (C001-C027) + 22 mobile dedicados (C028-C049)** = 49 frames únicos. C008/C009 son master mobile canon dentro de la página principal.
