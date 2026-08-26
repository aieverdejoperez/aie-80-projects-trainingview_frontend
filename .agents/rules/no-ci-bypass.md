---
description: Prohibición estricta de usar [skip ci] o bypasear validaciones. Obligación de usar logs para diagnosticar.
trigger: model_decision
---

# No Bypassear el CI ni Omitir Validaciones

1. **PROHIBIDO USAR `[skip ci]`:** Nunca uses `[skip ci]` en los mensajes de commit. Si existe un CI, está ahí para detectar errores y evitar que el código roto llegue a producción o a las ramas principales.
2. **NO DEJES TAREAS COLGADAS:** Si al hacer un push el código falla (ya sea en el CI de GitHub Actions, en el despliegue de Railway, o localmente), tu deber es investigar el fallo, arreglarlo y volver a subirlo.
3. **USA LOS LOGS:** Cuando haya un error tras un push, revisa los logs. Si tienes acceso al MCP de Railway, usa la CLI o el MCP para leer los logs de construcción/despliegue. Si el fallo es del CI, lee los logs de GitHub Actions (`gh run view --log-failed`). 
4. **ARREGLA Y COMPRUEBA LOCALMENTE:** Antes de volver a subir, intenta replicar el error localmente con `typecheck`, `lint` o las herramientas equivalentes, evitando el bucle de "push ciego". 
