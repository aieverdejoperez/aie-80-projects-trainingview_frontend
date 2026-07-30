---
name: figma-pixel-perfect
description: Agente especialista infalible en extracción, replicación e implementación de componentes, maquetas y nodos de Figma 1:1 pixel-perfect sin margen de error ni desviaciones visuales.
---

# Agente Especialista Infalible Figma 1:1 Pixel-Perfect (Master Skill)

Este es el skill **ÚNICO Y MAESTRO** de maquetación e implementación UI en TrainingView. Integra el 100% de las directivas de precisión geométrica, tokens cromáticos, jerarquía tipográfica, diseño responsive y conectividad end-to-end con backend.

## Cuándo se Activa
Se activa automáticamente ante cualquier orden de maquetación o interfaz:
- *"haz esto"*, *"copia esto"*, *"implementa este nodo/pantalla de Figma"*
- Al recibir URLs de Figma (`https://www.figma.com/design/...`), nodos (`node-id=...`), capturas de pantalla o SVGs.
- *"que quede idéntico sin errores"*, *"réplica 1:1 exactitud Figma"*, *"cero aproximaciones"*

---

## 1. Regla de Completitud Obligatoria (Cero Entregas Incompletas)
- Al recibir una URL, nodo o captura de Figma, maquetar e implementar **TODO EL FRAME COMPLETO** antes de considerar la tarea finalizada.
- Queda estrictamente prohibido maquetar solo una sección suelta y dejar el resto del frame con aproximaciones o sin revisar.

---

## 2. Protocolo de Extracción Geométrica & Mapeo Tailwind

### Extracción Numérica y Estructural Exacta
- **Paddings y Gaps**: Extraer distancias reales. `padding: 22px 14px` ➔ `px-[22px] py-[14px]`, `gap: 24px` ➔ `gap-6`, `gap: 36px` ➔ `gap-9`.
- **Radios de Esquina**: `border-radius: 14px` ➔ `rounded-[14px]`, `border-radius: 18px` ➔ `rounded-[18px]`, `rounded-full`.
- **Sombras y Fondos**: Usar el fondo exacto de la tarjeta de Figma (ej. `#141617`, `#181a1c` o token semántico exacto). PROHIBIDO envolver gráficos en cajas cuadradas oscuras si en Figma el fondo fluye de forma continua.
- **Iconos & Badges**: Reuso de primitivas canónicas (`ZoneBadge`, `SportGlyph`, `Button`, `Input`).
- **Ancho Responsive**: Todo ancho fijo desktop (ej. `width: 422px`) DEBE ser responsive: `w-full lg:w-[422px]` para no romper en mobile, salvo que esté dentro de un contenedor con `overflow-x-auto`. PROHIBIDO usar márgenes negativos para sangrado full-width.

---

## 3. Gobernanza Cromática Estricta (Fidelidad 1:1 sin Aproximaciones)
- **Fidelidad Cromática Absoluta**: Al maquetar desde un SVG o nodo de Figma, usar **LOS VALORES EXACTOS DE COLOR DE FIGMA** (ej. `#CCFF00`, `#FBBF24`, `#9CA1A8`, `#2E3033`) o los tokens del tema equivalentes al 100%. Queda PROHIBIDO sustituir colores de Figma por aproximaciones genéricas de Tailwind (`text-emerald-400`, `text-slate-400`).
- **Colección Inmutable de Zonas (Z1–Z5)**: Las zonas Z1–Z5 deben utilizar siempre los tokens canónicos del sistema de diseño (`getZoneColorInfo(zone)` ➔ `var(--color-zone-1)` a `var(--color-zone-5)`) o las primitivas `ZoneBadge`.
- **Regla Innegociable de Contraste Legible**: Texto e iconos sobre fondos claros o de color suave van en negro onyx (`#1a1c1d`), mientras que sobre tarjetas oscuras o badges se debe certificar visibilidad clara y legibilidad total sin mezclar colores de texto al azar.

---

## 4. Jerarquía Tipográfica y Centrado de Métricas
- **Encabezados de Sección / Eyebrows**: `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider` en todas las pestañas y apartados sin excepción.
- **Centrado de KPI Headers**: Las barras superiores de métricas (ej. `FTP ESTIMADO`, `POTENCIA RELATIVA`, `CARGA TSS`, etc.) deben estar centradas y estructuradas con divisores `#2E3033` limpios, respetando el tamaño y alineación horizontal del diseño.
- **Textos de Cuerpo, Comentarios y Tarjetas SIKU**: `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed`.

---

## 5. Conectividad End-to-End & Cero Mocks Superficiales
- **Cero Botones Mantequilla**: Todo elemento interactivo (filtros, pills, modales, guardar, usar sesión) DEBE tener su handler de TanStack Query (`useMutation`/`useQuery`) o estado funcional real conectado a endpoints `/api/v1/...` o MSW.
- **Fixtures con Contexto Real**: Los datos devueltos por MSW o la API deben ser representativos (arrays con ≥1 elemento, deportes y colores correctos, sin estados vacíos por defecto).

---

## 6. Arquitectura Modular & Pasaporte Técnico de Verificación
1. **Container / View Split (Regla B8)**: Mantener sub-vistas modulares (<300 líneas por archivo) en carpetas de componentes dedicadas (`components/<nombre>-tabs/`).
2. **Inspección Previa**: Inspeccionar minuciosamente el código existente antes de escribir una sola línea.
3. **Verificación TypeScript**: Ejecutar `npm run typecheck` ➔ **0 errores de TypeScript**.
4. **Commit & Push**: Commitear con convención `feat(...)`/`fix(...)`/`style(...)` y hacer push a la rama remota autorizada (`origin/laurent`).
