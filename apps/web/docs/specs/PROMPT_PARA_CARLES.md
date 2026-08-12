# Prompt para el Claude Code de Carles

**Copia todo lo de dentro del bloque y pégalo en su Claude Code.** Está escrito para que él
no tenga que explicar nada de contexto: lleva los datos medidos el 12-08-2026 y los comandos
para que su agente los vuelva a comprobar antes de creérselos.

---

```
Trabajas en el repo TrainingView (https://github.com/TrainingView/frontend), rama `beta`.
Lee `CLAUDE.md` de la raíz y el de `apps/web/` ENTEROS antes de tocar nada.

Soy Carles: llevo la capa de datos —contratos, mocks MSW, queries, containers, stores,
shared/— y la integración del equipo en `beta`. Laurent lleva la rama `laurent`, que es la
rama de DISEÑO: manda el Figma y no se recorta por lo que el backend tenga hoy.

Su agente y el tuyo tienen que trabajar en paralelo sin pisarse. Esto es lo que hay que
montar y por qué.

═══════════════════════════════════════════════════════════════════════
1 · DÓNDE ESTAMOS AHORA MISMO (medido el 12-08-2026; vuelve a medirlo)
═══════════════════════════════════════════════════════════════════════

    git fetch origin beta laurent
    git rev-list --left-right --count origin/beta...origin/laurent

En el momento de escribir esto daba `0  7`: beta NO tiene 7 commits de laurent, y laurent
ya tiene TODO lo de beta. O sea, la integración va sólo en un sentido y te toca a ti.

Los 7 que te faltan, y por qué importan (los tres primeros son fallos que reventaban
pantallas, no retoques):

  9613c547  Integrar beta en laurent (merge; ya trae tu refactor de zonas)
  baa285d2  Aviso de cambios sin guardar al CAMBIAR DE PANTALLA, no sólo al cerrar
  99f9027d  La burbuja de SIKU se ve; las devtools dejan de taparla
  89b1b624  El detalle de sesión ya no revienta (hooks tras un return condicional)
  edfbdfba  Programación: al pulsar una sesión se abre su detalle
  845fffff  Tinta invariante también cuando el fondo va por `style` inline + guard
  19bca344  Guard de sincronía + documento de estado

═══════════════════════════════════════════════════════════════════════
2 · LO QUE TE TOCA ARREGLAR EN BETA (con la prueba al lado)
═══════════════════════════════════════════════════════════════════════

2.1 · El test de zonas quedó atrás en el refactor a JSONB
────────────────────────────────────────────────────────
`use-sport-zones.ts` ya está bien —gracias—, pero su test sigue llamando a cuatro
operaciones que el refactor eliminó:

    grep -cE "createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone" \
      apps/web/features/user-profile/api/mocks/zones.handlers.test.ts     # → 12
    grep -cE "export (async )?function (createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone)" \
      apps/web/features/user-profile/api/contracts/zones.contract.ts      # → 0

Doce llamadas, cero definiciones. El fichero falla con `ZodError`. Hay que reescribirlo
contra `replaceSportZones` o borrar los casos que ya no aplican.

2.2 · La suite completa
───────────────────────
    cd apps/web && npx vitest run

Daba **20 ficheros / 84 tests en rojo** de 246/1924. La mayoría es SIKU (11 ficheros) más
catálogo de deportes, `new-session-modal`, `top-nav-config`, `intensity-zones-panel` y
`step-deportes-view`. No están tocados por la rama de diseño: son deuda del equipo.
Merece una tanda dedicada; con la suite en rojo nadie distingue una regresión nueva.

2.3 · Aviso de método que nos costó horas — léelo aunque no leas nada más
────────────────────────────────────────────────────────────────────────
**`tsc --noEmit` devuelve 0 sobre un fichero que importa un símbolo inexistente.** Lo
comprobamos: `use-sport-zones.ts` importaba cuatro funciones que no existían en toda la
rama y el typecheck pasaba limpio. Quien lo rechaza es **SWC**, al servir, y entonces
revientan TODAS las pantallas a la vez con 500.

Cuando toques imports, abre una pantalla. El typecheck no te va a avisar.

═══════════════════════════════════════════════════════════════════════
3 · LOS GUARDS NUEVOS (corren en pre-push y en CI: te van a parar)
═══════════════════════════════════════════════════════════════════════

Todos desde `apps/web`. `npm run audit:all` los ejecuta juntos y hoy da **0 errores**.

  npm run ink:audit       Sobre un fondo que es un DATO (marca, zona de intensidad, o los
                          semánticos danger/warn/success/info) la tinta va INVARIANTE:
                          `--color-on-primary`, `--color-on-zone`, o el `-strong` de su
                          familia. Nunca `--color-text-*` ni `text-white`: se invierten con
                          el tema y en los cuatro oscuros el texto desaparece. Mide también
                          los `style` inline y el estado `hover:`.

  npm run dialogs:audit   Nada de `alert()`, `confirm()` ni `prompt()` del navegador. Hay
                          tres diálogos de ejemplo en
                          `features/planning/seasons/components/`.

  npm run design-drift    Compara la capa de diseño contra otra rama y lista los ficheros
                          que PIERDEN líneas. Córrelo ANTES de cada merge: es lo que caza
                          la pantalla que se vacía sin conflicto.

  npm run sync:check      Trae `beta`, dice qué commits nuevos hay y avisa de lo que no ha
                          llegado a GitHub, ficheros nuevos sin añadir incluidos.

Dos que ya existían y conviene recordar: `boundaries:audit` (B1 features, B8 views,
B9 rutas) y `view-scope:audit` (el design-lock de la rama de diseño; ya EXIME los commits
de merge, porque un merge trae ficheros de la otra rama por definición y bloquearlo dejaba
el merge sin salida legítima).

═══════════════════════════════════════════════════════════════════════
4 · CÓMO INTEGRAMOS SIN PISARNOS (esto es lo que más ha dolido)
═══════════════════════════════════════════════════════════════════════

4.1 · El fallo histórico, para que no se repita
──────────────────────────────────────────────
Un merge puede salir **limpio a nivel de texto y aun así borrar pantallas enteras**: en un
fichero que sólo tocó una rama, gana esa versión. Pasó con Mensajes, Inicio, Negocio, las
zonas de intensidad y el icono de deporte. Nadie se enteró en dos días; lo vio un usuario
mirando la pantalla.

Por eso: **`npm run design-drift` antes de cada merge**, y si un fichero de diseño adelgaza,
se mira UNO A UNO antes de aceptarlo.

4.2 · Quién gana en qué
───────────────────────
  · CAPA DE DATOS (contratos, mocks, queries, containers, stores, shared/) → gana beta.
    Es tuya. Si la rama de diseño la tocó, es que algo se hizo mal.
  · DISEÑO (los `*-view.tsx`, tokens, CSS) → gana laurent. El Figma manda.
  · Cuando un fichero mezcla las dos cosas —el panel de zonas es el caso típico— NO se
    elige un lado: se coge tu forma de dato y se readapta el diseño encima. Así se resolvió
    `intensity-zones-panel.tsx`: `metricRanges`/`sequenceOrder` son tuyos, y la columna de
    zona a 76 px y la tinta invariante son suyos.

4.3 · Ramas muertas que conviene borrar
───────────────────────────────────────
`feature/laurent-merge` iba **52 commits por detrás** de laurent y ya está mergeada en beta;
sus dos commits del 11-08 también. Trabajar ahí mete versiones viejas de ficheros que ya
cambiaron. Igual con `fix/laurent-compliance` (30-07, sin mergear, contiene un
`revert: remove restrictive design lock`) y `feature/laurent-ui-integration` (29-07, la del
incidente, sin commits propios pendientes).

    git push origin --delete feature/laurent-merge
    git switch -c <rama-nueva> origin/beta      # siempre desde beta, creada HOY

═══════════════════════════════════════════════════════════════════════
5 · MONTA UN AGENTE VIGILANTE (esto es lo que te pide Laurent)
═══════════════════════════════════════════════════════════════════════

Él ya tiene el suyo: una rutina en la nube que corre CADA HORA, hace `git fetch` de las dos
ramas, mide la deriva, comprueba si la capa de diseño adelgaza y le avisa por notificación
sólo cuando hay algo nuevo. Móntate el simétrico, mirando hacia `laurent`.

Lo que tiene que hacer, en orden:

  1. `git fetch origin beta laurent main`
  2. `git rev-list --left-right --count origin/laurent...origin/beta` → cuántos commits de
     laurent no tienes.
  3. `git log --format='%h %an %ad %s' --date=short origin/beta..origin/laurent` → qué son
     y de quién. **Sólo cuenta lo NUEVO desde su comprobación anterior**: un parte que
     repite lo de ayer se deja de leer.
  4. `npm run design-drift` con `laurent` como objetivo → ¿el merge te haría perder diseño?
  5. Comprobar que cada import nombrado tiene definición (§2.3): el typecheck no lo ve.
  6. `npm run audit:all` → ¿el gate está verde?

Cómo debe avisar:
  · SIN novedades → **silencio**, una línea en el log. Un vigilante que habla siempre se
    ignora, y entonces no vigila nada.
  · CON novedades → notificación push + parte de cinco líneas: cuántos commits, de quién,
    qué pantallas toca, si hay riesgo de diseño y si el gate está verde.
  · **Nunca mergea solo.** Lo PIDE. Un merge automático es exactamente cómo se perdieron
    esas cinco pantallas.

Límite que hay que tener claro y no fingir: **un agente en la nube NO VE tu máquina.** No
puede saber si tienes trabajo sin commitear. Ese hueco lo tapa `npm run sync:check` en
local, y conviene correrlo al empezar y al acabar cada tanda.

Si el trabajo es grande, reparte en varios subagentes por superficies DISJUNTAS en dos ejes:
ficheros (lo ve `git status`) y efecto observable (no lo ve nadie, y es el que choca al
final). Y que cada uno devuelva un parte con la medida al lado de cada afirmación.

═══════════════════════════════════════════════════════════════════════
6 · CÓMO QUIERO QUE VERIFIQUES (dos trampas que nos han mordido)
═══════════════════════════════════════════════════════════════════════

  · **Nunca leas un veredicto por una tubería.** `cmd | head; echo $?` devuelve el código de
    `head`, no el del comando. Usa `cmd > /tmp/x.txt 2>&1; echo "exit=$?"`.
  · **Toda sonda lleva un caso de CONTROL que TIENE que cambiar.** Si escribes un test o un
    guard, deshaz el arreglo y comprueba que se pone ROJO antes de darlo por bueno. A
    nosotros nos falló dos veces: un guard que no cazaba ficheros nuevos y otro cuyo propio
    comentario rompía la distancia de búsqueda. Los dos «pasaban» sin medir nada.

Y verifica contra el DESTINO, no contra tu disco: abre la pantalla en el navegador y mira el
efecto, no que renderice.

═══════════════════════════════════════════════════════════════════════
7 · LO PRIMERO
═══════════════════════════════════════════════════════════════════════

  1. Mergea `laurent` en `beta` (va limpio: laurent ya contiene todo lo tuyo). Corre
     `design-drift` antes.
  2. Arregla `zones.handlers.test.ts` (§2.1).
  3. Monta el vigilante (§5).
  4. Contesta la pregunta abierta de abajo.
  5. Borra `feature/laurent-merge` (§4.3).

Cuando acabes, dame un parte de una línea por punto: qué hiciste, con qué comando lo
comprobaste y qué dio. Lo que no cubras, dilo explícito.
```

---

## La pregunta abierta que sólo puede contestar él

Va dentro del prompt como punto 4, pero te la dejo aquí para que la tengas a mano:

Dos endpoints **responden 401 en beta-api**, o sea que **existen**:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-coaches   # 401
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-team      # 401
# 401 = existe (pide sesión) · 404 = no desplegado · 500 = roto
```

Pero declaran `200: "OK"` **sin schema** en `app-api.json` y no están en
`shared/auth/real-app-modules.ts`, así que el frontend los mockea siempre y sus contratos
siguen diciendo *«el AppApi no expone hoy ningún endpoint»*. **¿Están listos para
consumirse?** El inventario completo está en `docs/specs/ENDPOINTS_PENDIENTES_BACKEND.md`,
con su sección «Campos que hoy MIENTEN» — 14 campos que la interfaz pinta y que nadie
actualiza nunca.
