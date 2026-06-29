---
name: figma-implementation
description: Protocolo OBLIGATORIO para implementar o corregir cualquier pantalla con marcador figma-frame. Garantiza fidelidad 1:1 leyendo medidas exactas del Figma antes de tocar el código y verificando con screenshot dual tras implementar.
when_to_use: Antes de tocar layout, estilos, espaciados o componentes visuales en cualquier *-view.tsx que tenga un comentario `// figma-frame:` en línea 1-3. También al crear una vista nueva que tenga diseño en Figma.
---

# Skill · Figma implementation (fidelidad 1:1)

> **Por qué existe.** El 100% de los bugs de fidelidad detectados en QA se originaron
> implementando "a ojo" desde un screenshot en lugar de leer las medidas reales del Figma.
> Ejemplo documentado: `season-detail-view.tsx` (commit `c69f6fb`) — gap 24px→36px,
> colores de pill, tamaño de KPI text, todo mal porque nadie usó `get_design_context`.
> Esta skill elimina esa causa raíz con un loop de 4 fases: leer → implementar → capturar → comparar.

## Disparador

Cualquier edición de layout, espaciado, tipografía, color o estructura en un archivo que
contenga `// figma-frame:` en las primeras 3 líneas. Sin excepción.

---

## Fase 0 · Localizar el nodeId

1. Leer la línea `// figma-frame:` del archivo destino.
2. Buscar el nodeId en **`docs/FIGMA_MAP.md` sección E** (pantallas implementadas).
3. Si el nodeId está en formato `NNNNN-NNNNN`, convertirlo a `NNNNN:NNNNN` para la API.
4. fileKey siempre: **`YYxnM1ZL3VM9VXW3c0NPYj`**

```bash
grep -n "figma-frame" apps/web/features/<ruta>/<archivo>-view.tsx | head -3
```

Si el `figma-frame` solo tiene una ruta (sin nodeId numérico), consultar `FIGMA_MAP.md §E`.
Si no aparece ahí, buscar en Figma por nombre de pantalla y **añadir el nodeId al
FIGMA_MAP.md antes de continuar**.

---

## Fase 1 · Leer diseño exacto (SIEMPRE antes de tocar código)

Llamar **ambas** herramientas en paralelo — `get_screenshot` da la verdad visual,
`get_design_context` da las medidas numéricas exactas:

```
# A · PNG de referencia visual (fuente de verdad)
get_screenshot(
  fileKey = "YYxnM1ZL3VM9VXW3c0NPYj",
  nodeId  = "<NNNNN:NNNNN>"
)

# B · Spec estructurado con medidas exactas en px
get_design_context(
  fileKey = "YYxnM1ZL3VM9VXW3c0NPYj",
  nodeId  = "<NNNNN:NNNNN>",
  depth   = 4
)
```

**Del output de `get_design_context` leer:**
- `justify-content` / `align-items` / `flex-direction` del **contenedor padre** (el centrado/
  alineación suele estar en el padre, no en el componente hijo — caso documentado: KPI band)
- `gap`, `padding` en px exactos
- `border-radius` en px
- `font-size`, `font-weight`, `letter-spacing`, `line-height`
- Colores → mapear a tokens `var(--color-*)`, **nunca** hex hardcoded

**Del output de `get_screenshot` guardar el PNG** como referencia para la Fase 3.

---

## Fase 2 · Implementar con spec exacto

Traducir las medidas leídas a Tailwind + tokens del proyecto:

| Figma | Tailwind proyecto |
|---|---|
| `gap: 36px` | `gap-9` |
| `gap: 24px` | `gap-6` |
| `padding: 22px 14px` | `px-[22px] py-[14px]` |
| `border-radius: 14px` | `rounded-[14px]` |
| `font-size: 19px` | `text-[19px]` |
| `font-size: 10px` | `text-[10px]` |
| `letter-spacing: 0.4px` | `tracking-[0.4px]` |
| `justify-content: space-between` | `justify-between` |
| `align-items: flex-start` | `items-start` |
| `align-items: center` | `items-center` |
| colores → siempre | `var(--color-*)` (ver `brand-tokens.css`) |

**Prohibido:**
- Hex hardcoded (`bg-white`, `#1a1c1d`, etc.)
- Valores estimados no leídos de `get_design_context`
- `text-base` cuando Figma dice `19px` → usar `text-[19px]`
- `rounded-md` cuando Figma dice `14px` → usar `rounded-[14px]`

---

## Fase 3 · Verificación dual (screenshot + medidas computadas)

> Esta fase es OBLIGATORIA. La implementación no está terminada hasta pasar estos checks.

### 3A · Captura Playwright al mismo viewport que el frame Figma

```ts
// Navegar a la ruta implementada
await browser_navigate({ url: 'http://localhost:3000/<ruta>' });

// Ajustar viewport a las dimensiones del frame Figma (del get_design_context)
await browser_resize({ width: <figma_frame_width>, height: <figma_frame_height> });

// Capturar
await browser_take_screenshot();   // → PNG de implementación
```

Comparar visualmente el PNG de implementación (Playwright) contra el PNG de diseño
(`get_screenshot` de Fase 1). Si hay discrepancia visible → ir a 3B.

### 3B · Verificación numérica de CSS computado

Para elementos con espaciado crítico (gaps, padding, font-size), extraer el valor
real del DOM y comparar con el spec del Figma:

```ts
// Ejemplo: verificar gap del KPI band
const gap = await browser_evaluate({
  script: `getComputedStyle(document.querySelector('[data-node-id="17643:18658"]')).gap`
});
// Debe coincidir con "36px" (del get_design_context)

// Ejemplo: verificar font-size del valor KPI
const fontSize = await browser_evaluate({
  script: `getComputedStyle(document.querySelector('.kpi-value')).fontSize`
});
// Debe coincidir con "19px"
```

La comparación numérica detecta drift de 4px que es invisible en screenshots.

### Checklist de cierre

- [ ] PNG Playwright ≈ PNG Figma (`get_screenshot`) visualmente
- [ ] Gap entre elementos: valor computado = valor Figma en px
- [ ] Tipografía: `fontSize`, `fontWeight`, `letterSpacing` = spec Figma
- [ ] Colores: tokens `var(--color-*)`, sin hex en features/shared
- [ ] Contenedor padre revisado con `get_design_context` si hay desalineación
- [ ] Responsive: breakpoints `lg:` adaptados (Figma es 1440px desktop)

Si algún check falla → volver a Fase 1 con el nodeId del **subelemento específico**
(pedir `depth=3` sobre el nodo hijo, no el frame completo).

---

## Nodos frecuentes (seasons/planning)

| Sección | nodeId | Notas |
|---|---|---|
| ContextBar completo | `17643:18652` | Incluye nombre, KPI band y atleta |
| KPI band (SummaryBand) | `17643:18657` | gap=36, px=22, py=14, r=14 |
| LoadCard header | `17643:17340` | Grupos título+pills vs leyenda |
| Calendario | `16893:16509` | — |
| Modal macrociclo | `16276:9948` | `16368:10554` con selector color |
| Modal mesociclo | `16101:8277` | — |
| Modal microciclo | `16872:12020` | — |

Lista completa: `docs/FIGMA_MAP.md §E`.

---

## Herramientas de soporte (opcionales, no bloqueantes)

**uiMatch** — CLI que compara frame Figma vs Playwright y devuelve score 0-100 + diff image.
Útil como paso de CI experimental:
```bash
npx @uimatch/cli compare \
  --figma-file-key YYxnM1ZL3VM9VXW3c0NPYj \
  --figma-node-id <NNNNN:NNNNN> \
  --url http://localhost:3000/<ruta>
```

**toHaveScreenshot()** de `@playwright/test` — regresión visual automática en CI.
Pinear baselines a Docker Linux (`mcr.microsoft.com/playwright`) para evitar
diferencias de antialiasing entre macOS y GitHub Actions Ubuntu.
