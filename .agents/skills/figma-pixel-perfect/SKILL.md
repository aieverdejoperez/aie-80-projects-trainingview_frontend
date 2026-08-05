---
name: figma-pixel-perfect
description: >-
  Referencia de estilo de TrainingView: escala tipografica exacta, reglas de contraste
  (cero verde sobre verde), tokens de zona Z1-Z5, mapeo de medidas Figma a Tailwind y
  reglas de anchura responsive. Consultar al escribir clases Tailwind o decidir un color,
  tamano de texto o radio. El PROTOCOLO de trabajo con Figma (leer, implementar, verificar)
  NO esta aqui: esta en el skill figma-implementation.
---

# Skill · Referencia de estilo pixel-perfect

> ⚠️ **Esto es la referencia, no el procedimiento.**
> El protocolo obligatorio (leer con `get_figma_data` → implementar → uiMatch → CSS
> computado) vive en **`figma-implementation`**. Este skill es la chuleta de valores.

---

## 1. Color — tokens, nunca hex

```
Figma #CCFF00  →  var(--color-primary)      ✅
Figma #CCFF00  →  bg-[#CCFF00]               ❌ lo bloquea tokens:audit en CI
Figma #CCFF00  →  text-lime-400              ❌ aproximación genérica
```

- El hex literal está **prohibido** fuera de `shared/design/` y de las colecciones
  inmutables (Sport Colors, Zone Colors).
- Prohibidas las aproximaciones genéricas de Tailwind (`text-emerald-400`,
  `text-slate-400`). Si no existe token equivalente, **se añade el token**.
- Fuente de tokens: `apps/web/app/theme.css` y `apps/web/app/brand-tokens.css`.

### Contraste — cero verde sobre verde

Texto e iconos sobre fondos suaves (`--color-primary-soft`, `--color-accent`, o cualquier
`color-mix`) van **siempre** en negro onyx: `var(--color-text-strong)`.

Sobre tarjetas oscuras o badges, certificar legibilidad. Nunca mezclar colores de texto
al azar.

### Zonas Z1–Z5 (colección inmutable)

Siempre `getZoneColorInfo(zone)` → `var(--color-zone-1)` … `var(--color-zone-5)`,
o directamente la primitiva `ZoneBadge`. Nunca reconstruir esos colores a mano.

---

## 2. Escala tipográfica (sin excepciones)

| Uso | Clases |
|---|---|
| Eyebrows / encabezados de sección | `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider` |
| Cuerpo, comentarios, tarjetas SIKU | `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed` |

Aplica **en todos los apartados y pestañas**, sin excepción — es lo que mantiene la app
homogénea.

**Headers de KPI** (`FTP ESTIMADO`, `POTENCIA RELATIVA`, `CARGA TSS`…): centrados, con
divisores limpios, respetando tamaño y alineación horizontal del diseño.

---

## 3. Mapeo de medidas Figma → Tailwind

| Figma | Tailwind |
|---|---|
| `gap: 24px` | `gap-6` |
| `gap: 36px` | `gap-9` |
| `padding: 22px 14px` | `px-[22px] py-[14px]` |
| `border-radius: 14px` | `rounded-[14px]` |
| `border-radius: 18px` | `rounded-[18px]` |
| `border-radius: 9999px` | `rounded-full` |
| `font-size: 19px` | `text-[19px]` |
| `font-size: 10px` | `text-[10px]` |
| `letter-spacing: 0.4px` | `tracking-[0.4px]` |
| `justify-content: space-between` | `justify-between` |
| `align-items: flex-start` / `center` | `items-start` / `items-center` |

**Nunca** sustituir por la clase "que se le parece": `text-base` no es `19px`,
`rounded-md` no es `14px`.

### Fondos

Usar el fondo exacto de la tarjeta del diseño (`#141617`, `#181a1c`… → su token).
**Prohibido** envolver gráficos en cajas oscuras cuadradas si en Figma el fondo fluye de
forma continua.

---

## 4. Anchura responsive (bug documentado 2026-06-29)

> Figma es 1440px desktop. Un `width: 422px` **no** se traduce a `w-[422px]` a secas.
> Error real: `season-kpi-band` con `w-[422px]` rompía mobile.

| Contexto | Traducción correcta |
|---|---|
| Ancho fijo en sección page-level | `w-full lg:w-[XXpx]` |
| Ancho fijo dentro de `overflow-x-auto` | `w-[XXpx]` |
| Tabla/grid de columnas fijas | envolver en `overflow-x-auto` con `min-w-max` interior |
| Bleed full-width con márgenes negativos | **PROHIBIDO** — rompe el `overflow-y: auto` del AppShell |

---

## 5. Primitivas canónicas — reuso obligatorio

Consultar siempre `CANONICAL_COMPONENTS.md`. **Prohibido duplicar** botones, logos, headers
o selectores existentes.

- `ZoneBadge`, `SportGlyph`, `Button`, `Input`
- **B4**: nada de `<button>` JSX crudo fuera de `shared/ui/primitives/button.tsx`
- **B5**: nada de `<input>` JSX crudo fuera de `shared/ui/primitives/`
- **B6**: nada de `useForm()` crudo de RHF → `use-typed-form.ts`
- **B8**: `*-view.tsx` es solo presentación; el fetching va en `*-container.tsx`

Variantes reales: `Button` acepta `primary | secondary | danger | ghost | link`
(**no** `outline` ni `default`). `Text` usa `tone`, **no** `variant`.

---

## 6. Trazabilidad de nombres en Figma

- Frames: `R[NNN].C[NNN]-<slug>`
- Componentes: `CMP-R[NNN].C[NNN]-<area>-<nombre>`
