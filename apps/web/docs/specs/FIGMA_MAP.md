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

## E. Pantallas implementadas — view → nodeId Figma

> Antes de implementar o corregir cualquier pantalla, hacer `get_design_context` del nodeId
> correspondiente para leer medidas exactas. **Nunca dimensionar a ojo.**
> fileKey en todos los casos: `YYxnM1ZL3VM9VXW3c0NPYj`.

### Planning — Temporadas (coach)
| nodeId | Qué es | Archivo implementación |
|---|---|---|
| `17643:16863` | Board de temporada — frame completo (Gantt + carga + editor) | `features/planning/seasons/components/season-detail-view.tsx` |
| `17643:18652` | ContextBar — fila completa (selector nombre + KPI band + chip atleta), 1384×72 | ↑ mismo archivo |
| `17643:16931` | ContextBar — botones inline/edición (sub-nodo de 18652) | ↑ mismo archivo |
| `17643:17340` | LoadCard — header (título + pills zona + leyenda) | ↑ mismo archivo |
| `17643:18656` | KPI band — 4 columnas (h-58, w-422, px-22, py-14, r-14, gap-36, border `--color-border`) | ↑ mismo archivo |
| `16276:9948` | Modal editar macrociclo | `features/planning/seasons/components/edit-macrocycle-modal.tsx` |
| `16368:10554` | Modal editar macrociclo (con selector de color) | ↑ mismo archivo |
| `16101:8277` | Modal editar mesociclo | `features/planning/seasons/components/edit-mesocycle-modal.tsx` |
| `16872:12020` | Modal editar microciclo | `features/planning/seasons/components/edit-microcycle-modal.tsx` |
| `17643:17757` | Hoja Volumen/Tiempo del creator (4º panel "R7 Hoja de cálculo") | `features/planning/seasons/components/volume-time-sheet.tsx` |
| `17213:17199` | Selector de temporada en la sub-nav | `components/nav/top-nav.tsx` |

### Planning — Calendario
| nodeId | Qué es | Archivo implementación |
|---|---|---|
| `17183:36319` | Vista calendario | `features/planning/calendar/components/calendar-view.tsx` |


### Auth
| nodeId | Qué es | Archivo implementación |
|---|---|---|
| `8960:263` | Panel 2FA (paso 1) | `features/auth/components/two-factor-panel.tsx` |
| `8946:2` | Panel 2FA (paso 2) | ↑ mismo archivo |

### Landing
| nodeId | Qué es | Archivo implementación |
|---|---|---|
| `13960:8731` | Sección Challenges | `components/landing/challenges.tsx` |

### Screens sin nodeId directo (solo ruta interna)
> Estas pantallas usan la nomenclatura `R00X.C00X`. Para encontrar el nodeId exacto,
> buscar en Figma la página correspondiente por nombre de pantalla.

### Planning — Alta de sesión (asistente)
| nodeId | Qué es | Archivo implementación |
|---|---|---|
| `17824:10135` | Paso 1 — selector de deporte (1440×1215): título, pregunta + buscador, 6 secciones de tarjetas 150×120 con icono circular de 48 y glifo de 26, pie Atrás / Saltar al editor / Continuar | `features/planning/sessions/components/session-assistant-view.tsx` |

| Código Figma | URL app | Archivo |
|---|---|---|
| `R002.C001` | `/auth/login` | `features/auth/components/login-view.tsx` |
| `R005.C001` (node `8530:2`) | `/onboarding/welcome` | `features/onboarding/components/pro-welcome-view.tsx` |
| `R006.C001` (node `8530:981`) | `/onboarding/org-type` | `features/onboarding/components/org-tipo-view.tsx` |
| `R004.C020` | `/onboarding/sports` | `features/onboarding/components/step-deportes-view.tsx` |
| `R004.C040` | `/onboarding/goals` | `features/onboarding/components/step-objetivos-view.tsx` |
| `R012.C001` | `/season/sessions/editor` | `features/planning/sessions/components/session-editor-view.tsx` |

## Cómo usar este mapa
Para tokenizar/alinear una superficie de la app: abrir la sección de marca relevante
(A) como referencia, leer sus variables con `get_variable_defs`, y alinear el código
reusando los componentes canónicos ([`CANONICAL_COMPONENTS.md`](./CANONICAL_COMPONENTS.md))
+ tokens. Mecánica: [`DESIGN_IMPORT_GUIDE.md`](./DESIGN_IMPORT_GUIDE.md).

Para implementar una pantalla específica: usar el nodeId de la sección E con
`get_design_context(fileKey="YYxnM1ZL3VM9VXW3c0NPYj", nodeId="XXXX:YYYY")`.
