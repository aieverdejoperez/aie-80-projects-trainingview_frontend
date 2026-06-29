---
name: figma-implementation
description: Protocolo OBLIGATORIO para implementar o corregir cualquier pantalla con marcador figma-frame. Garantiza fidelidad 1:1 leyendo medidas exactas del Figma antes de tocar el código — nunca a ojo.
when_to_use: Antes de tocar layout, estilos, espaciados o componentes visuales en cualquier *-view.tsx que tenga un comentario `// figma-frame:` en línea 1-3. También al crear una vista nueva que tenga diseño en Figma.
---

# Skill · Figma implementation (fidelidad 1:1)

> **Por qué existe.** El 100% de los bugs de fidelidad detectados en QA se originaron
> implementando "a ojo" desde un screenshot en lugar de leer las medidas reales del Figma.
> Ejemplo documentado: `season-detail-view.tsx` (commit `c69f6fb`) — gap 24px→36px,
> colores de pill, tamaño de KPI text, todo mal porque nadie usó `get_design_context`.
> Esta skill elimina esa causa raíz.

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
# Localizar el marcador en el archivo
grep -n "figma-frame" apps/web/features/<ruta>/<archivo>-view.tsx | head -3
```

Si el `figma-frame` solo tiene una ruta (sin nodeId numérico), consultar `FIGMA_MAP.md §E`
para encontrar el nodeId. Si no aparece ahí, buscar en Figma por nombre de pantalla y
**añadir el nodeId al FIGMA_MAP.md antes de continuar**.

---

## Fase 1 · Leer diseño exacto (NO a ojo)

Para cada sección que vayas a tocar, llamar `get_design_context` con el nodeId del
componente concreto (no del frame padre completo si es una sección específica):

```
get_design_context(
  fileKey = "YYxnM1ZL3VM9VXW3c0NPYj",
  nodeId  = "<NNNNN:NNNNN>",    ← del FIGMA_MAP.md
  depth   = 4                    ← ajustar según complejidad
)
```

**Leer del output:**
- `justify-content` / `align-items` / `flex-direction` del contenedor padre
- `gap`, `padding` (px exactos, no aproximados)
- `border-radius` (px, no `rounded-md`)
- `font-size`, `font-weight`, `letter-spacing`, `line-height`
- Colores → mapear a tokens `var(--color-*)`, nunca hex hardcoded
- Dimensiones fijas (`width`, `height`) si existen

**Revisar también el nodo PADRE** si la posición del componente parece incorrecta:
el centrado/alineación suele venir del contenedor, no del componente en sí.
(Caso documentado: KPI band centrada vía `justify-between` en el padre ContextBar,
no mediante `margin-auto` en el propio componente.)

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
- Hex hardcoded fuera del layer de tokens (`bg-white`, `#1a1c1d`, etc.)
- Valores "a ojo" que no vengan del output de `get_design_context`
- `text-base` cuando Figma dice `19px` (usar `text-[19px]`)
- `rounded-md` cuando Figma dice `14px` (usar `rounded-[14px]`)

---

## Fase 3 · Verificación

Tras implementar, hacer screenshot o revisar en browser y comparar contra la imagen
de preview que devuelve `get_design_context`. Verificar:

- [ ] Alineación visual coincide con el Figma screenshot
- [ ] Gap entre elementos correcto (contar píxeles si hay duda)
- [ ] Tipografía: tamaño, peso, tracking
- [ ] Colores: usar tokens, no hex
- [ ] Comportamiento responsive (el Figma es desktop — adaptar `lg:` breakpoints)

Si hay discrepancia → volver a Fase 1 con el nodeId del subelemento específico.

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
