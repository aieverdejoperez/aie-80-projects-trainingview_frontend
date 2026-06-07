# Mapa de frames Figma (TrainingView)

> fileKey `YYxnM1ZL3VM9VXW3c0NPYj`. Mapeado 2026-06-07 desde los 25 node-ids que
> aportó Carles. La mayoría son secciones del **MANUAL DE MARCA** (design system) —
> la **fuente de diseño** para tokenizar/alinear la app, NO 25 pantallas a importar.

## A. Manual de marca (design system — fuente para tokenizar)
| node | Sección | Tamaño |
|---|---|---|
| `9008:2848` | Identidad de marca (máster) | 1280×9151 |
| `9239:2` | Estructura | 1280×3595 |
| `9239:424` | Iconografía | 1280×2096 |
| `9227:424` | Datos & Contenido | 1280×5848 |
| `9227:2` | Controles & Formularios | 1280×13663 |
| `9290:2` | Acceso & Autenticación | 1280×24963 |
| `9368:2` | Onboarding | 1280×4333 |
| `9388:2` | OAuth | 1280×20675 |
| `9404:2` | Acceso Móvil | 1115×9589 |
| `11117:311` | **Landing (Moderna)** | 1280×7205 |
| `15625:7696` | Estados & Conversión | 1180×4077 |
| `15628:7732` | Componentes (ampliación) | 1180×3109 |
| `9201:2` | Parte 2 — Patrones de Producto | 1280×7459 |
| `9218:2` | Parte 3 — Verticales y Gestión | 1280×4724 |

## B. Componentes sueltos
- `13590:6373` link-wrap (100×100)
- `15174:6496` Integraciones · Dispositivos (instancias IntegrationChip) (900×361)

## C. Pantallas de app
- `11407:811` R008 · Inicio (lima v2) (1440×2872)
- `11535:1552` R010 · Inicio V4 (jerarquía) (1440×2198)

## D. Ruido — IGNORAR (no es trabajo de app)
- `12471:3724` header "① MANUAL DE MARCA"
- `12471:3726` **"③ ARCHIVO / REFERENCIA (no usar)"** ← marcado *no usar*
- `13013:5558 / :5589 / :5619` "Html → Body" = tarjetas de contacto (vCard)
- `13078:5466 / 13183:6394` "image 2/3" = imágenes/placeholders

## Cómo usar este mapa
Para tokenizar/alinear una superficie de la app: abrir la sección de marca relevante
(A) como referencia, leer sus variables con `get_variable_defs`, y alinear el código
reusando los componentes canónicos ([`CANONICAL_COMPONENTS.md`](./CANONICAL_COMPONENTS.md))
+ tokens. Mecánica: [`DESIGN_IMPORT_GUIDE.md`](./DESIGN_IMPORT_GUIDE.md).
