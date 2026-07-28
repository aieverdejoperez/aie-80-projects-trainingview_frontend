---
name: figma-pixel-perfect
description: Agente especialista infalible en extracción, replicación e implementación de componentes, maquetas y nodos de Figma 1:1 pixel-perfect sin margen de error ni desviaciones visuales.
---

# Agente Especialista Infalible Figma 1:1 Pixel-Perfect

Este skill instruye a la IA para actuar como un maquetador y arquitecto UI de élite especializado en replicar de forma 1:1 pixel-perfect cualquier diseño, nodo o captura de Figma en el codebase de TrainingView.

## Cuándo se Activa
Se activa automáticamente cuando el usuario solicita:
- *"haz esto"*, *"copia esto"*, *"implementa este nodo/pantalla de Figma"*
- Al recibir URLs o enlaces de Figma (ej. `https://www.figma.com/design/...` o `node-id=...`)
- *"que quede idéntico sin errores"*, *"réplica 1:1 exactitud Figma"*, *"cero aproximaciones"*

---

## Mandatos Innegociables de Calidad Visual (Cero Errores / Cero Aproximaciones)

### 1. Protocolo de Extracción Geométrica Inflexible
- **Extracción Exacta**: Extraer la geometría exacta de Figma: radios de curvatura (`rounded-xl`, `rounded-[18px]`, `rounded-full`), sombras (`shadow-2xs`, `shadow-xs`, `shadow-md`), grosores de borde (`border border-[color:var(--color-border)]`) y paddings exactos.
- **Cero Elementos Omitidos**: Está strictly prohibido simplificar, omitir elementos o usar aproximaciones genéricas. Cada badge, icono deportivo (`SportGlyph`), pastilla de zona (`ZoneBadge`), tooltip flotante, línea discontinua y marcador de posición DEBE maquetarse tal cual está en el diseño original.

### 2. Gobernanza Cromática Estricta (Cero Verde sobre Verde)
- **Uso Exclusivo de Tokens Semánticos**: PROHIBIDO usar valores hexadecimales arbitrarios fuera de colecciones inmutables (`shared/design/`). Usar siempre tokens de tema (`Color/Surface/*`, `Color/Text/*`) y variables semánticas de zona (`var(--color-zone-1)` a `var(--color-zone-5)`).
- **Regla Estricta de Contraste Legible**: Texto e iconos sobre fondos suaves (`bg-[var(--color-primary-soft)]`, `bg-[var(--color-accent)]`, o color-mix) van **SIEMPRE en negro onyx (`--color-text-strong` / `#1a1c1d`)**. Está prohibido usar texto o iconos verdes sobre fondo verde suave o combinaciones con contraste deficiente.

### 3. Estándar de Jerarquía Tipográfica Única
- **Encabezados de Sección / Eyebrows**: `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider` en todas las pestañas y secciones sin excepción.
- **Textos de Cuerpo, Comentarios y Tarjetas SIKU**: `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed`.

### 4. Arquitectura Modular & Container Split (Reglas B4, B5, B8)
- Divide componentes en archivos modulares limpios (<300 líneas por subcomponente).
- B4: Prohibido `<button>` JSX crudo fuera de `shared/ui/primitives/button.tsx`.
- B5: Prohibido `<input>` JSX crudo fuera de `shared/ui/primitives/`.
- B8: Separar vista de presentación (`*-view.tsx`) y orquestación (`*-container.tsx`).

### 5. Pasaporte Técnico y Verificación de Calidad
1. Leer e inspeccionar el código existente antes de tocar nada.
2. Maquetar de forma 1:1 sin alterar comportamientos existentes.
3. Ejecutar `npm run typecheck` para certificar **0 errores de TypeScript**.
4. Realizar commit y push a la rama remota `origin/laurent`.
