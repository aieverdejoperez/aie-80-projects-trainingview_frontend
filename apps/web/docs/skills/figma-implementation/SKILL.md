<!--
╔══════════════════════════════════════════════════════════════════════════════════╗
║  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  ║
║  ▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░▓  ║
║  ▓░                                                                          ░▓  ║
║  ▓░   ███████╗ ██╗ ██████╗ ███╗   ███╗ █████╗                               ░▓  ║
║  ▓░   ██╔════╝ ██║██╔════╝ ████╗ ████║██╔══██╗                              ░▓  ║
║  ▓░   █████╗   ██║██║  ███╗██╔████╔██║███████║                              ░▓  ║
║  ▓░   ██╔══╝   ██║██║   ██║██║╚██╔╝██║██╔══██║                              ░▓  ║
║  ▓░   ██║      ██║╚██████╔╝██║ ╚═╝ ██║██║  ██║ · Implementation Skill       ░▓  ║
║  ▓░   ╚═╝      ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝                              ░▓  ║
║  ▓░                                                                          ░▓  ║
║  ▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░▓  ║
║  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║                                                                                  ║
║  🔒  PROPIEDAD INTELECTUAL PROTEGIDA · PROTECTED INTELLECTUAL PROPERTY           ║
║                                                                                  ║
║  Autor / Author  ──────────────────────────────────  Carles Siles               ║
║  Empresa / Company ───────────────────────────────── anonfy.com                 ║
║  Proyecto / Project ──────────────────────────────── TrainingView               ║
║  Año / Year ──────────────────────────────────────── 2026                       ║
║                                                                                  ║
║  ⚠  Este skill es PROPIEDAD EXCLUSIVA de anonfy.com.                            ║
║     Cualquier uso, reutilización, redistribución o modificación                  ║
║     requiere AUTORIZACIÓN EXPRESA por escrito de Carles Siles / anonfy.com.     ║
║     Uso no autorizado constituye infracción de derechos de autor.                ║
║                                                                                  ║
║  © 2026 anonfy.com · Carles Siles · Todos los derechos reservados               ║
║  All rights reserved · Reutilizable únicamente bajo autorización                 ║
║                                                                                  ║
╚══════════════════════════════════════════════════════════════════════════════════╝
-->

---
name: figma-implementation
description: Protocolo OBLIGATORIO para implementar o corregir cualquier pantalla con marcador figma-frame. Garantiza fidelidad 1:1 leyendo medidas exactas del Figma antes de tocar el código y verificando con uiMatch + CSS computado tras implementar.
when_to_use: Antes de tocar layout, estilos, espaciados o componentes visuales en cualquier *-view.tsx que tenga un comentario `// figma-frame:` en línea 1-3. También al crear una vista nueva que tenga diseño en Figma.
---

# Skill · Figma implementation (fidelidad 1:1)

> **Por qué existe.** El 100% de los bugs de fidelidad detectados en QA se originaron
> implementando "a ojo" desde un screenshot en lugar de leer las medidas reales del Figma.
> Ejemplo documentado: `season-detail-view.tsx` (commit `c69f6fb`) — gap 24px→36px,
> colores de pill, tamaño de KPI text, todo mal porque nadie usó `get_design_context`.
> Esta skill elimina esa causa raíz con un loop de 4 fases: leer → implementar → score automático → verificar medidas.

## Regla de completitud (obligatoria)

> Al recibir una URL o nodeId de Figma, implementar **TODO el frame completo** antes de
> reportar la tarea como hecha. Nunca implementar solo una sección y dejar el resto sin revisar.
>
> **Cómo aplicarlo:**
> 1. Antes de tocar código, hacer un listado de TODAS las secciones visibles en el frame (con `get_design_context depth=2` sobre el nodo raíz).
> 2. Usar agentes en paralelo (fork) para analizar múltiples secciones simultáneamente cuando hay >2 secciones.
> 3. No reportar "hecho" hasta que cada sección esté verificada y corregida.
> 4. Si una sección queda sin revisar, mencionarlo explícitamente con motivo.

---

## Regla de conectividad y contexto (obligatoria)

> Al implementar o corregir un frame Figma, además del diseño visual hay que asegurarse
> de que la pantalla funcione end-to-end en modo mock.

**Verificar antes de reportar "hecho":**

1. **Mocks conectados** — cada sección del frame obtiene sus datos reales del handler MSW
   correspondiente. No basta con que el handler exista: verificar que los datos llegan al
   view (navegar a la URL y confirmar que se muestra contenido, no un estado vacío).

2. **Interactividad** — los elementos clickables del Figma (botones, macrociclos, filtros,
   pills, modals) funcionan en la app. Hacer clic en al menos los elementos principales y
   confirmar que responden.

3. **Contexto suficiente en fixtures** — los fixtures y el store tienen datos representativos:
   arrays con ≥1 elemento, campos opcionales relevantes rellenos (sport, color, etc.),
   sesiones con sport para mostrar los colores correctos. Un fixture con arrays vacíos
   no es válido como verificación de una pantalla Figma compleja.

4. **Bug documentado hoy** (para referencia): `_seasons-store.ts` pre-seeded con list stubs
   (sin macrocycles). Al llamar `GET /season/:id`, `findSeason()` encontraba el stub y
   devolvía datos incompletos. Fix: en el handler, comprobar `'macrocycles' in found`
   antes de usar el store entry — si es un stub de lista, caer al fixture completo.

---

## Disparador

Cualquier edición de layout, espaciado, tipografía, color o estructura en un archivo que
contenga `// figma-frame:` en las primeras 3 líneas. Sin excepción.

---

## Fase 0 · Localizar el nodeId

1. Leer la línea `// figma-frame:` del archivo destino.
2. Buscar el nodeId en **[`docs/FIGMA_MAP.md` sección E](../FIGMA_MAP.md)** — es la única fuente de verdad de nodeIds. No usar valores de otras fuentes.
3. Si el nodeId está en formato `NNNNN:NNNNN`, es el formato de la API Figma. Para `uimatch compare` (Fase 3A) convertirlo a `NNNNN-NNNNN` (guión, no dos puntos).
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
  nodeId  = "<NNNNN:NNNNN>"        ← formato con dos puntos (API Figma)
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

**Del output de `get_screenshot` guardar el PNG** como referencia visual para comparar en Fase 3.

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

**Regla de anchura responsive (CRÍTICA — bug documentado 2026-06-29):**

> Figma es 1440px desktop. Un `width: 422px` en Figma NO se traduce a `w-[422px]` a secas.
> Si el elemento puede aparecer en mobile y no tiene un padre con `overflow-x-auto`, SIEMPRE
> usar `w-full lg:w-[422px]`. Error cometido: season-kpi-band con `w-[422px]` rompía mobile.

| Contexto | Traducción correcta |
|---|---|
| Ancho fijo en sección page-level | `w-full lg:w-[XXpx]` |
| Ancho fijo dentro de `overflow-x-auto` | `w-[XXpx]` (el padre ya contiene el overflow) |
| Ancho de tabla/grid con columnas fijas | envolver en `overflow-x-auto` con `min-w-max` interior |
| `negative margins` para bleed full-width | **PROHIBIDO** — rompería `overflow-y: auto` del AppShell |

**Prohibido:**
- Hex hardcoded (`bg-white`, `#1a1c1d`, etc.)
- Valores estimados no leídos de `get_design_context`
- `text-base` cuando Figma dice `19px` → usar `text-[19px]`
- `rounded-md` cuando Figma dice `14px` → usar `rounded-[14px]`
- `w-[XXpx]` sin `w-full` en mobile cuando el elemento está en el flujo normal de la página

---

## Fase 3 · Verificación (uiMatch score + medidas computadas)

> Esta fase es OBLIGATORIA. La implementación no está terminada hasta pasar ambos checks.

### Prerequisito: FIGMA_ACCESS_TOKEN en el entorno de shell

`uimatch` es un proceso externo — no hereda las variables de `.env.local` (esas las carga Next.js). El token debe estar exportado en la shell:

```powershell
# PowerShell (Windows)
$env:FIGMA_ACCESS_TOKEN = "figd_..."

# bash/zsh (Mac/Linux)
export FIGMA_ACCESS_TOKEN=figd_...
```

Para no tener que hacerlo cada sesión, añadirlo al perfil de shell (`$PROFILE` en PS, `~/.zshrc` en zsh).

### 3A · Score automático con uiMatch

Con el dev server corriendo en `:3100` y el token exportado:

```bash
# Requiere uiMatch instalado globalmente: npm install -g @uimatch/cli @uimatch/selector-anchors
# Sintaxis: figma=<fileKey:nodeId-con-guion> story=<url> selector=<css-selector>
npm run fidelity:check -- \
  figma=YYxnM1ZL3VM9VXW3c0NPYj:<NNNNN-NNNNN> \
  story=http://localhost:3100/<locale>/<ruta> \
  selector="<selector-css-del-componente>"
```

**Conversión del nodeId**: `17643:18656` → `17643-18656` (sustituir `:` por `-` en el nodeId, NO en el fileKey).

El script pre-configura `outDir=uimatch-report` para guardar los artefactos. uiMatch:
1. Descarga el frame de Figma como PNG
2. Captura el elemento indicado por `selector=` con Playwright al mismo viewport
3. Genera `uimatch-report/diff.png` marcando divergencias

**Ejemplo real (KPI band de temporadas):**
```bash
npm run fidelity:check -- \
  figma=YYxnM1ZL3VM9VXW3c0NPYj:17643-18656 \
  story=http://localhost:3100/es/planning/temporadas \
  selector=".season-kpi-band"
```

**Interpretar el resultado visual (`uimatch-report/diff.png`):**
- Sin zonas rojas / diferencias mínimas → ✅ implementación fiel
- Zonas rojas en spacing o color → ⚠️ investigar con Fase 3B
- Diferencias masivas en estructura → ❌ volver a Fase 1 sobre el nodo afectado

**Falsos positivos habituales** (no indican un bug real):
- Contenido dinámico (nombres de atleta, fechas, datos reales vs mock del Figma) → añadir `subselector=` para excluir esos elementos o ignorar esas zonas del diff
- Variaciones menores de font-rendering entre plataformas → normal

### 3B · Verificación numérica de CSS computado

Para elementos con espaciado crítico (gaps, padding, font-size), extraer el valor
real del DOM y comparar con el spec exacto de la Fase 1:

```ts
// Ejemplo: verificar gap del KPI band
const gap = await browser_evaluate({
  script: `getComputedStyle(document.querySelector('.season-kpi-band')).gap`
});
// Debe coincidir con "36px" (del get_design_context)

// Ejemplo: verificar font-size del valor KPI
const fontSize = await browser_evaluate({
  script: `getComputedStyle(document.querySelector('.kpi-value')).fontSize`
});
// Debe coincidir con "19px"
```

Esta verificación detecta drift de 4px que es invisible en screenshots y que
el diff visual puede no marcar si el resto de la pantalla compensa.

### Checklist de cierre

- [ ] `uimatch-report/diff.png` sin zonas rojas significativas (o discrepancias justificadas como contenido dinámico)
- [ ] Gap entre elementos: valor computado = valor Figma en px
- [ ] Tipografía: `fontSize`, `fontWeight`, `letterSpacing` = spec Figma
- [ ] Colores: tokens `var(--color-*)`, sin hex en features/shared
- [ ] Contenedor padre revisado con `get_design_context` si hay desalineación
- [ ] Responsive: breakpoints `lg:` adaptados (Figma es 1440px desktop)

Si algún check falla → volver a Fase 1 con el nodeId del **subelemento específico**
(pedir `depth=3` sobre el nodo hijo, no el frame completo).

---

## NodeIds — fuente de verdad

**Siempre usar `docs/FIGMA_MAP.md §E`** — es la única tabla canónica de nodeIds.
No hay tabla de nodeIds en esta skill: dos fuentes divergen inevitablemente.

fileKey: `YYxnM1ZL3VM9VXW3c0NPYj`

---

## Por qué uiMatch + CSS computado (no uno solo)

| uiMatch (diff visual) | CSS computado (`getComputedStyle`) |
|---|---|
| Detecta divergencias visuales a nivel de componente | Detecta drift exacto de 4px |
| Rápido — un comando | Requiere selectors concretos |
| Falsos positivos con contenido dinámico | Sin falsos positivos (compara números) |
| No ve si usas el token semántico correcto | No ve si visualmente se parece |

Los dos juntos cubren ~95% de los bugs de fidelidad detectados en QA.
