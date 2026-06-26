# apps/monitoring — Monitoring by TrainingView

## Qué es este directorio

Placeholder para la app de escritorio **Monitoring by TrainingView**: software de monitorización NIRS en tiempo real (sensores Moxy/SmO₂, potencia, FC, BLE/ANT+).

**Es un producto independiente**, no una extensión de la web. No confundir con `apps/desktop`, que es la versión offline del producto web TrainingView.

## Estado actual (2026-06-26)

La app está en **desarrollo activo en un repositorio externo**. Se integrará aquí próximamente. Hasta entonces:

- **No tocar, no editar, no crear código aquí.**
- El análisis de producto completo está en `Analisis de producto.pdf` (este mismo directorio).
- Los tickets Jira están bajo el Módulo **TV-798** (Necesidades TV-799 a TV-806).

## Contexto técnico

- Stack: Tauri (Rust + frontend web)
- Diferenciador: clasificador automático de sistema limitante (cardíaco / pulmonar / muscular) mediante test 5-1-5 y análisis SmO₂/THb
- Hasta 14 canales NIRS simultáneos

## Cuándo actuar aquí

Solo cuando el equipo suba el código del repositorio externo a esta carpeta. En ese momento habrá un `package.json` / `src-tauri/` y este CLAUDE.md se actualizará con las instrucciones operativas reales.
