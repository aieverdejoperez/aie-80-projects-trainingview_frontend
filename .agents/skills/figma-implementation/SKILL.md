---
name: figma-implementation
description: >-
  Protocolo OBLIGATORIO para implementar o corregir cualquier pantalla con marcador
  figma-frame. Garantiza fidelidad 1:1 leyendo las medidas exactas del Figma con el MCP
  antes de tocar codigo, y verificando con uiMatch y CSS computado despues de implementar.
  Usar siempre que se reciba una URL de Figma, un node-id, una captura, o se pida
  "maqueta esto", "copia esta pantalla", "que quede identico".
---

# Skill · Figma implementation (fidelidad 1:1)

> **Por que existe.** El 100% de los bugs de fidelidad detectados en QA se originaron
> implementando "a ojo" desde un screenshot en lugar de leer las medidas reales del Figma.
> Caso documentado: `season-detail-view.tsx` (commit `c69f6fb`) — gap 24px→36px, colores de
> pill y tamaño de KPI text, todo mal porque nadie leyó el diseño con el MCP.
> Este skill elimina esa causa raíz con un loop de 4 fases:
> **leer → implementar → score automático → verificar medidas.**

---

## Regla nº1 — Sin MCP de Figma NO se maqueta

Antes de nada, comprobar que la herramienta **`get_figma_data`** está disponible.

- **Si está disponible** → seguir este protocolo.
- **Si NO está disponible** → **PARAR y decírselo al usuario.** Está terminantemente
  prohibido deducir el diseño de una captura, de la memoria o "por lógica".
  Mensaje a dar: *"No tengo el MCP de Figma conectado; no puedo leer las medidas reales.
  Revisa `~/.gemini/config/mcp_config.json` y que `FIGMA_API_KEY` esté en el entorno."*

Una captura PNG sirve para **contrastar** al final, nunca como fuente de medidas.

---

## Regla nº2 — Completitud

Al recibir una URL o nodeId, implementar **TODO el frame completo** antes de reportar la
tarea como hecha.

1. Antes de tocar código, listar **todas** las secciones visibles del frame
   (`get_figma_data` con `depth=2` sobre el nodo raíz).
2. Recorrer la lista sección por sección.
3. No reportar "hecho" hasta que cada sección esté implementada y verificada.
4. Si una sección queda sin revisar, **decirlo explícitamente con el motivo**.

---

## Fase 0 · Localizar el nodeId

1. Leer la línea `// figma-frame:` del archivo destino:
   ```bash
   grep -n "figma-frame" apps/web/features/<ruta>/<archivo>-view.tsx | head -3
   ```
2. Buscar el nodeId en **`apps/web/docs/specs/FIGMA_MAP.md` §E** — es la **única** fuente
   de verdad de nodeIds. No usar valores de ninguna otra fuente.
3. Si no aparece, buscarlo en Figma por nombre de pantalla y **añadirlo a `FIGMA_MAP.md`
   antes de continuar**.

**fileKey siempre:** `YYxnM1ZL3VM9VXW3c0NPYj`

**Formatos de nodeId** (importan, y son distintos según la herramienta):

| Uso | Formato | Ejemplo |
|---|---|---|
| `get_figma_data` / URL de Figma | guión | `17643-18656` |
| API REST de Figma / `FIGMA_MAP.md` | dos puntos | `17643:18656` |
| `uimatch compare` (Fase 3A) | guión | `17643-18656` |

Si `get_figma_data` devuelve error con un formato, reintentar con el otro.

---

## Fase 1 · Leer el diseño exacto (SIEMPRE antes de tocar código)

```
get_figma_data(
  fileKey = "YYxnM1ZL3VM9VXW3c0NPYj",
  nodeId  = "<NNNNN-NNNNN>",
  depth   = 4
)
```

**Del output leer y anotar:**
- `justify-content` / `align-items` / `flex-direction` **del contenedor padre** — el
  centrado y la alineación suelen estar en el padre, no en el hijo (caso documentado: la
  banda de KPIs).
- `gap` y `padding` en px exactos.
- `border-radius` en px.
- `font-size`, `font-weight`, `letter-spacing`, `line-height`.
- Colores → **mapear a tokens `var(--color-*)`**, nunca hex hardcodeado.

**Para iconos, SVGs y assets** del frame:
```
download_figma_images(
  fileKey = "YYxnM1ZL3VM9VXW3c0NPYj",
  nodes   = [{ nodeId: "<id-del-icono>", fileName: "<nombre>.svg" }]
)
```
Los archivos caen en `.figma-cache/` (configurado como `--image-dir`, está en `.gitignore`).
Descargar también el **frame completo como PNG** para usarlo de referencia visual en la Fase 3.

---

## Fase 2 · Implementar con el spec exacto

| Figma | Tailwind del proyecto |
|---|---|
| `gap: 36px` | `gap-9` |
| `gap: 24px` | `gap-6` |
| `padding: 22px 14px` | `px-[22px] py-[14px]` |
| `border-radius: 14px` | `rounded-[14px]` |
| `border-radius: 18px` | `rounded-[18px]` |
| `font-size: 19px` | `text-[19px]` |
| `font-size: 10px` | `text-[10px]` |
| `letter-spacing: 0.4px` | `tracking-[0.4px]` |
| `justify-content: space-between` | `justify-between` |
| `align-items: flex-start` / `center` | `items-start` / `items-center` |
| cualquier color | `var(--color-*)` (ver `app/brand-tokens.css`) |

**Regla de anchura responsive (CRÍTICA — bug documentado 2026-06-29):**

> Figma es 1440px desktop. Un `width: 422px` en Figma **NO** se traduce a `w-[422px]` a
> secas. Error real: `season-kpi-band` con `w-[422px]` rompía mobile.

| Contexto | Traducción correcta |
|---|---|
| Ancho fijo en sección page-level | `w-full lg:w-[XXpx]` |
| Ancho fijo dentro de `overflow-x-auto` | `w-[XXpx]` (el padre ya contiene el overflow) |
| Tabla/grid con columnas fijas | envolver en `overflow-x-auto` con `min-w-max` interior |
| Márgenes negativos para bleed full-width | **PROHIBIDO** — rompe el `overflow-y: auto` del AppShell |

**Prohibido:**
- Hex hardcodeado (`bg-white`, `#1a1c1d`) — lo bloquea `tokens:audit`.
- Aproximaciones genéricas (`text-emerald-400`, `text-slate-400`).
- Valores **estimados** que no salgan de `get_figma_data`.
- `text-base` cuando Figma dice `19px` → `text-[19px]`.
- `rounded-md` cuando Figma dice `14px` → `rounded-[14px]`.
- Envolver gráficos en cajas oscuras cuadradas si en Figma el fondo fluye continuo.

Reusar siempre las primitivas canónicas: `ZoneBadge`, `SportGlyph`, `Button`, `Input`
(ver `CANONICAL_COMPONENTS.md`). Guards B4/B5/B6/B8 son obligatorios.

---

## Fase 3 · Verificación (OBLIGATORIA)

> La implementación no está terminada hasta pasar **ambos** checks.

### Prerrequisito: token en la shell

`uimatch` es un proceso externo: no hereda las variables de `.env.local`.

```powershell
$env:FIGMA_ACCESS_TOKEN = "figd_..."    # PowerShell
```
```bash
export FIGMA_ACCESS_TOKEN=figd_...      # bash/zsh
```

### 3A · Score automático con uiMatch

Con el dev server en `:3100` y el token exportado:

```bash
# Requiere: npm install -g @uimatch/cli @uimatch/selector-anchors
npm run fidelity:check -- \
  figma=YYxnM1ZL3VM9VXW3c0NPYj:<NNNNN-NNNNN> \
  story=http://localhost:3100/<locale>/<ruta> \
  selector="<selector-css-del-componente>"
```

Ejemplo real:
```bash
npm run fidelity:check -- \
  figma=YYxnM1ZL3VM9VXW3c0NPYj:17643-18656 \
  story=http://localhost:3100/es/planning/temporadas \
  selector=".season-kpi-band"
```

**Interpretar `uimatch-report/diff.png`:**
- Sin zonas rojas → implementación fiel.
- Rojo en spacing o color → investigar con 3B.
- Diferencias masivas de estructura → volver a Fase 1 sobre el nodo afectado.

**Falsos positivos habituales** (no son bugs): contenido dinámico (nombres, fechas, datos
mock distintos a los del Figma) y variaciones menores de font-rendering entre plataformas.
Para el primero, acotar con `subselector=`.

### 3B · Verificación numérica de CSS computado

Detecta el drift de 4px que el diff visual no marca:

```js
getComputedStyle(document.querySelector('.season-kpi-band')).gap        // debe ser "36px"
getComputedStyle(document.querySelector('.kpi-value')).fontSize         // debe ser "19px"
```

Comparar contra el spec anotado en la Fase 1.

---

## Fase 4 · Conectividad (no basta con que se vea bien)

Antes de reportar "hecho":

1. **Mocks conectados** — cada sección obtiene datos del handler MSW correspondiente. No
   basta con que el handler exista: navegar a la URL y confirmar que se ve **contenido**,
   no un estado vacío.
2. **Interactividad** — clicar los elementos principales (botones, macrociclos, filtros,
   pills, modales) y confirmar que responden. Cero botones mantequilla.
3. **Fixtures con contexto** — arrays con ≥1 elemento, campos opcionales relevantes
   rellenos (`sport`, `color`). Un fixture con arrays vacíos **no vale** como verificación.

> Bug de referencia: `_seasons-store.ts` pre-seeded con stubs de lista (sin `macrocycles`).
> `GET /season/:id` encontraba el stub y devolvía datos incompletos. Fix: comprobar
> `'macrocycles' in found` antes de usar el store; si es stub de lista, caer al fixture completo.

---

## Checklist de cierre

```
- [ ] Todas las secciones del frame listadas e implementadas
- [ ] Medidas leídas con get_figma_data (nodeId: ______), NO desde captura
- [ ] uimatch-report/diff.png sin zonas rojas significativas
- [ ] Gaps: valor computado == valor Figma en px
- [ ] Tipografía: fontSize / fontWeight / letterSpacing == spec Figma
- [ ] Colores vía var(--color-*), cero hex en features/ y shared/
- [ ] Responsive: w-full lg:w-[Xpx] donde aplica (Figma es 1440px)
- [ ] MSW devuelve datos NO vacíos en la pantalla real
- [ ] Elementos interactivos clicados y funcionando
- [ ] npm run typecheck -> 0 errores (salida pegada)
- [ ] npm run verify:all -> 0 violaciones (salida pegada)
```

Si algún check falla → volver a Fase 1 con el nodeId del **subelemento concreto**
(`depth=3` sobre el nodo hijo, no sobre el frame entero).

---

## Por qué uiMatch **y** CSS computado, no uno solo

| uiMatch (diff visual) | CSS computado |
|---|---|
| Detecta divergencias visuales de componente | Detecta drift exacto de 4px |
| Rápido, un comando | Requiere selectores concretos |
| Falsos positivos con contenido dinámico | Sin falsos positivos (compara números) |
| No ve si usaste el token correcto | No ve si visualmente se parece |

Juntos cubren ~95% de los bugs de fidelidad detectados en QA.
