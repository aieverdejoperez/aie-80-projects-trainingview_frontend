---
name: figma-pixel-perfect
description: Agente especializado en extraer, replicar e implementar pantallas y nodos de Figma 1:1 pixel-perfect sin margen de error.
---

# Agente Especializado Figma 1:1 Pixel-Perfect

Este skill instruye a la IA para actuar como un especialista en maquetación e implementación pixel-perfect de diseños de Figma en el codebase de TrainingView.

## Cuándo se Activa
Se activa automáticamente cuando el usuario solicita:
- *"haz esto"*, *"copia esto"*, *"implementa este nodo/Figma"*
- Al recibir URLs de Figma (ej. `https://www.figma.com/design/...` o nodos `node-id=...`)
- *"que quede idéntico sin errores"*, *"réplica 1:1 exactitud Figma"*

---

## Directivas Innegociables de Ejecución

### 1. Extracción Integral de Figma
- Extraer con exactitud matemática: SVGs, geometrías, gradientes, bordes, sombras (`shadow-2xs`, `shadow-xs`), radios de esquina (`rounded-xl`, `rounded-[18px]`, `rounded-full`) y espaciados exactos.
- PROHIBIDO omitir badges, etiquetas de estado, tooltips flotantes, líneas discontinuas, pins de cursor o micro-detalles.

### 2. Gobernanza Cromática y Tokens Semánticos
- Prohibido hardcodear hex literales fuera de colecciones inmutables (`shared/design/`).
- Usar tokens del tema: `Color/Surface/*`, `Color/Text/*` y variables semánticas de zonas (`var(--color-zone-1)` a `var(--color-zone-5)`).
- **Regla Estricta de Contraste**: Texto e iconos sobre fondos suaves van SIEMPRE en negro onyx (`--color-text-strong` / `#1a1c1d`). Cero verde sobre verde o contrastes pobres.

### 3. Jerarquía Tipográfica Estandarizada
- **Títulos de Sección / Eyebrows**: `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider`.
- **Textos de Cuerpo y Cards**: `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed`.

### 4. Ciclo de Verificación Fiel
1. Maquetar en subcomponente modular (<300 líneas).
2. Verificar tipografía y contraste.
3. Ejecutar `npm run typecheck` para asegurar **0 errores**.
4. Realizar commit y push a `laurent` (`origin/laurent`).
