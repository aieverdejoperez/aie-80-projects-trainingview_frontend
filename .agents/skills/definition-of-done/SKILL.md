---
name: definition-of-done
description: >-
  Protocolo de cierre obligatorio antes de reportar cualquier tarea como terminada en
  TrainingView. Barrido final anti-fallos, ejecucion real de los gates y checklist de
  Definition of Done con salida pegada. Usar SIEMPRE antes de decir "hecho", "listo",
  "terminado", y cuando el usuario pida "revisalo", "asegurate", "esta acabado?",
  "modo CTO" o "revisa todo al milimetro".
---

# Skill · Definition of Done

> **Por qué existe.** El fallo más caro no es equivocarse: es **decir que está hecho cuando
> no lo está**. Deja al equipo construyendo encima de algo roto. Este protocolo hace que
> "hecho" signifique siempre lo mismo.

---

## Regla de honestidad (por encima de todo lo demás)

1. **No se marca una casilla que no se ha verificado.** Ni "seguro que pasa". Se ejecuta.
2. **No se inventa la salida de un comando.** Si no lo ejecutaste, escribe
   *"no ejecutado"* y di por qué.
3. **Lo que quedó a medias se nombra.** Una tarea entregada al 80% y declarada como tal es
   un buen resultado. Entregada al 80% y declarada al 100% es un incidente.
4. Si el usuario pidió N cosas, se responde por **las N**, una a una — incluidas las que no
   se pudieron hacer.

---

## Paso 1 · Barrido de alcance

Antes de verificar nada técnico, releer la petición original y listar lo pedido:

```
Pedido:
  1. ______   -> [hecho | parcial | no hecho]  motivo si no
  2. ______   -> ...
```

Si el trabajo venía de un frame de Figma, la lista son **todas las secciones del frame**
(ver skill `figma-implementation`, regla de completitud).

---

## Paso 2 · Ejecutar los gates de verdad

Desde `frontend/`:

```bash
npm run typecheck        # 0 errores
npm run lint             # desde apps/web, NUNCA desde la raiz (ver frontend-guards)
npm run verify:all       # tokens, boundaries, route-slice, rutas, view-authoring
cd apps/web && npx vitest run
```

**Pegar la salida real.** Si algo falla, no se cierra la tarea: se arregla.

> ⛔ **Prohibido `--no-verify`.** Saltarse un hook no es una forma de terminar, es una forma
> de mover el problema. Un hook `PreToolUse` bloquea esos comandos automáticamente.

---

## Paso 3 · Barrido funcional (el que más se olvida)

- [ ] ¿Cada botón / filtro / pill / modal nuevo **hace algo**? Cero mantequilla.
- [ ] ¿Los formularios validan y persisten?
- [ ] ¿La pantalla se ve con datos **no vacíos** en `:3100`?
- [ ] ¿Hay estado de carga y estado de error, o un 500 tumba la pantalla?
- [ ] ¿La tipografía y la paleta son homogéneas con el resto de la app?
- [ ] ¿Ningún archivo supera 300 líneas? ¿Los orquestadores bajan de 150?

---

## Paso 4 · Estado del repositorio

```bash
git status
```

- [ ] Todo lo modificado **es tuyo** (working tree compartido con otros agentes y con la
      persona). Si hay cambios ajenos: **no los toques, no los borres** — menciónalos.
- [ ] Commits atómicos, en español, `feat(<modulo>): (TV-NNN) ...`
- [ ] Sin `Co-Authored-By`
- [ ] Rama correcta (`beta` o la de la User Story). Nunca `main`.

---

## Paso 5 · La checklist que va en la respuesta final

Copiar y rellenar. **Tal cual, con los valores reales:**

```
DEFINITION OF DONE
- [ ] Alcance: todas las secciones/puntos listados en el Paso 1
- [ ] Diseño leído con get_figma_data (nodeId: ______), no desde captura
- [ ] npm run typecheck   -> ______   (salida real)
- [ ] npm run verify:all  -> ______   (salida real)
- [ ] npm run lint        -> ______   (desde apps/web)
- [ ] vitest              -> ______
- [ ] Controles interactivos cableados (cero mantequilla)
- [ ] Pantalla navegada en :3100 con datos MSW NO vacíos
- [ ] Sin hex literales; colores vía var(--color-*)
- [ ] Archivos <300 líneas; orquestadores <150
- [ ] git status revisado; sin tocar trabajo ajeno
- [ ] PENDIENTE / NO HECHO: ______  (motivo: ______)
```

---

## Equipo virtual de 5 roles (para tareas grandes)

Cuando el usuario pida "modo CTO", "deep work" o "revisa todo al milímetro", recorrer los
roles en orden y **no saltarse ninguno**:

| Rol | Responsabilidad | Cierra cuando |
|---|---|---|
| 1 · UI/UX & Figma | Extrae medidas con `get_figma_data` y maqueta | El frame entero está implementado |
| 2 · Frontend Architect | Modulariza (<300 líneas), impone B8 y primitivas canónicas | No queda ningún monolito |
| 3 · Backend & API Contract | Zod ↔ DTO C#, cablea TanStack Query | Cero botones mantequilla |
| 4 · QA & Boundary Auditor | `typecheck`, `lint`, `verify:all`, `vitest` | Todo en verde, con salida pegada |
| 5 · Gatekeeper | Rellena esta checklist | Ninguna casilla sin marcar o sin justificar |

El rol 5 **no delega en los anteriores: verifica**. Su trabajo es encontrar lo que los
otros cuatro dieron por bueno sin comprobarlo.
