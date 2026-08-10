**Para:** quien implemente las zonas de intensidad en `Modules/UserProfile`.
**Estado:** frontend terminado y funcionando contra MSW · backend con **1 de 7** endpoints.
**Pantalla:** `/season/{seasonSlug}/performance` → pestaña «Zonas y perfil».
**Feature:** `apps/web/features/user-profile/api/` · panel en `apps/web/components/performance/intensity-zones-panel.tsx`.
**Diseño:** Figma `19742:38` — «ZONAS · Configuración de zonas de intensidad».

Este documento es el contrato completo. No hace falta leer el frontend: todo lo que
el backend tiene que hacer está aquí, y su versión ejecutable está en
`features/user-profile/api/mocks/zones.handlers.test.ts` (24 tests que pasan hoy
contra el mock y deberían pasar mañana contra tu implementación).

---

# Zonas de intensidad (R016) — guía de conexión con backend

## 1. Cómo está montado esto (y por qué te ahorra tiempo)

El frontend está construido **contra el diseño**, no contra lo que el backend ya
sabía hacer. Cuatro capacidades del diseño no existen en la API de hoy; en vez de
recortarlas de la pantalla, se han **declarado**:

- **la especificación es ejecutable** — los handlers MSW implementan la semántica
  completa (no devuelven JSON fijo), y su test la fija caso por caso;
- **los esquemas son `.strict()`** — un campo de más en tu respuesta hace fallar el
  parseo con un mensaje que dice cuál es, en vez de propagarse silenciosamente;
- **la conexión es progresiva** — cada endpoint se puede activar por separado (§7).

| Archivo | Qué es |
|---|---|
| `features/user-profile/api/contracts/zones.contract.ts` | Los esquemas Zod y las 7 funciones de transporte. **El shape manda aquí.** |
| `features/user-profile/api/mocks/handlers.ts` | La semántica que tienes que reproducir, en JavaScript legible. |
| `features/user-profile/api/mocks/zones.handlers.test.ts` | El criterio de aceptación. |
| `features/user-profile/api/mocks/fixtures/sport-zones.json` | Un set realista: 6 zonas, 8 subzonas, 4 métricas. |
| `features/user-profile/api/mocks/fixtures/zone-defaults.json` | Nombre y color de estreno de una zona nueva. |
| `tests/unit/intensity-zones-panel.test.tsx` | Qué hace la pantalla con todo esto. |

---

## 2. Convenciones generales

- Prefijo `/api/v1/`. Rutas relativas a `users/me/sports/{sportProfileId}/zones`.
- JSON camelCase (el host .NET serializa camelCase por defecto).
- `Authorization: Bearer …` en todas.
- **Todos los verbos responden con el SET COMPLETO de zonas del deporte**, ordenado
  por `(metricCode, zoneNumber, subzoneIndex)`. Esto ya lo hace el PUT actual
  (aunque su `.Produces` diga lo contrario) y hay que mantenerlo: un alta o una baja
  provocan renumeraciones, y devolver el set entero es lo que evita un GET extra y
  una pantalla desincronizada durante 200 ms.
- Errores: `400 { errorCode, errorMessage }` — el shape que `ToHttpResult` ya emite y
  que `normalizeApiError` ya sabe leer.

---

## 3. Endpoints

| Método | Ruta | Para qué | ¿Existe hoy? |
|---|---|---|---|
| GET | `zones` | Leer la tabla | ✅ sí |
| PUT | `zones/{zoneId}` | Guardar UNA zona | ✅ sí |
| **PUT** | **`zones`** | **Guardar la tabla en lote** | ❌ no |
| **POST** | **`zones/groups`** | **Alta de zona** | ❌ no |
| **DELETE** | **`zones/groups/{zoneNumber}`** | **Baja de zona** | ❌ no |
| **POST** | **`zones/groups/{zoneNumber}/subzones`** | **Alta de subzona** | ❌ no |
| **DELETE** | **`zones/groups/{zoneNumber}/subzones/{subzoneIndex}`** | **Baja de subzona** | ❌ no |

> **Por qué `groups` y no `zones/{n}`:** `{zoneId}` ya es un GUID y una «zona» del
> diseño no es una fila, es el conjunto de filas que comparten `zoneNumber` a través
> de todas las métricas y subzonas. No tiene un id propio. `groups/{zoneNumber}` la
> direcciona sin colisionar con el PUT unitario. Y el lote va en `PUT zones` (la
> colección) en vez de `PUT zones/batch` justamente para que `batch` no compita con
> `{zoneId}` en el enrutador.

### 3.1 GET `zones`

```jsonc
[
  {
    "zoneId": "aaaa1100-0000-4000-8000-000000000010", // GUID
    "sportId": 1,
    "metricCode": "hr",          // 'load_factor' | 'hr' | 'power' | 'speed' | …
    "zoneNumber": 1,             // entero; IDENTIDAD de la zona, no su posición
    "subzoneIndex": 1,           // entero ≥ 1 · NUEVO · ver §5
    "zoneName": "Recuperación",
    "zoneColorHex": "#3DC34D",   // #RRGGBB, siempre 7 caracteres, mayúsculas
    "lowerValue": 95,            // decimal? — null = límite abierto por abajo
    "upperValue": 113,           // decimal? — null = límite abierto por arriba
    "source": "template"         // 'template' | 'user'
  }
]
```

`subzoneIndex` es **opcional en el contrato, con default 1**. Mientras no lo emitas,
el frontend lo lee como «esta zona tiene una sola subzona» y la pantalla funciona.
No hay big-bang.

### 3.2 PUT `zones` — guardado en LOTE

```jsonc
{
  "rows": [
    { "zoneId": "…", "zoneName": "Tempo", "zoneColorHex": "#FF6100",
      "lowerValue": 133, "upperValue": 149 }
  ]
}
```

- `rows` va **direccionado por `zoneId`**, no por `(metricCode, zoneNumber,
  subzoneIndex)`: un id opaco no se puede desincronizar de una renumeración
  ocurrida a medio camino.
- `rows` puede tocar **varias métricas a la vez** — es exactamente lo que hace el
  panel, que edita una tabla entera antes de guardar.
- **TODO O NADA.** Si una fila no valida, no se escribe **ninguna** y se responde
  400. Sin esto, un guardado a medias deja al entrenador con zonas que se pisan sin
  que nada se lo diga.
- Respuesta: el set completo ya persistido.

**Por qué no basta con N × PUT unitario:** una tabla de 6 zonas × 4 métricas son 24
peticiones. La versión anterior del panel las hacía secuenciales (porque cada una
devuelve el set entero y en paralelo se pisan en caché) y el guardado tardaba lo que
tarda una rueda girando medio minuto. Con el lote es una.

### 3.3 POST `zones/groups` — alta de zona

**Sin body.** El diseño no abre ningún formulario: pulsas «+ Añadir zona» y aparece
la fila. Decide el servidor:

- `zoneNumber` = máximo actual + 1;
- una fila **por cada `metricCode` ya presente** en el deporte. Una zona que exista
  en pulso pero no en potencia es una fila con huecos que la tabla no sabe pintar;
- `subzoneIndex` = 1, `lowerValue` = `upperValue` = `null`, `source` = `'user'`;
- `zoneName` y `zoneColorHex` de estreno: ver `fixtures/zone-defaults.json`
  («Zona {n}» y un gris neutro — una zona recién creada todavía no significa nada, y
  darle el verde de Z1 sería mentir sobre su intensidad).

### 3.4 DELETE `zones/groups/{zoneNumber}` — baja de zona

Borra **todas** las filas con ese `zoneNumber`, en todas las métricas y subzonas.

> **NO renumeres las zonas supervivientes.** Borrar Z2 deja `Z0, Z1, Z3, Z4, Z5`.
> Con hueco, a propósito: `zoneNumber` es la identidad de la zona —su color en los
> gráficos, su significado para el entrenador—, no su posición en una lista.
> Renumerar convertiría la Z3 roja de alguien en la Z2 ámbar de la noche a la mañana.

### 3.5 POST `zones/groups/{zoneNumber}/subzones` — alta de subzona

**Sin body.** El servidor asigna `subzoneIndex` = máximo de esa zona + 1, crea una
fila por métrica, hereda `zoneName` y `zoneColorHex` de la zona y deja los límites a
`null`. **La letra no viaja** (§6).

### 3.6 DELETE `zones/groups/{zoneNumber}/subzones/{subzoneIndex}`

Borra esa subzona en todas las métricas y **COMPACTA** los índices restantes
(`1,3 → 1,2`). Sin compactar, borrar la de en medio dejaría «Z3A» y «Z3C».

Si es la **única** subzona de la zona → **400 `subzone_last`**. Una zona sin filas es
un estado que nadie sabe pintar; quien quiera eso llama al DELETE de §3.4. El panel
ya elige el endpoint correcto según el recuento, así que este error es una red de
seguridad, no un camino habitual.

---

## 4. Factor de carga: la decisión que hay que leer entera

El contrato **decía** hasta esta entrega:

> *Z4 · NO existe campo de carga. El glosario es explícito: la carga es SIEMPRE
> derivada y jamás se persiste como entidad. Una zona son nombre + color + rango.*

Y por eso la versión anterior del panel **borró la columna que el diseño pide**. Esa
lectura confundía dos cosas:

| | Qué es | ¿Se persiste? |
|---|---|---|
| **Carga de una sesión** (TSS, load score) | La SALIDA del cálculo | ❌ nunca, sigue siendo derivada |
| **Factor de carga de una zona** | La ENTRADA del cálculo: cuánto pesa un minuto en esa zona | ✅ sí, y sin ella no hay cálculo |

El diseño edita **lo segundo**. No contradice el glosario: lo completa. Sin un factor
por zona, la carga no se puede derivar de ninguna manera — el coeficiente tiene que
salir de algún sitio, y hoy sale de una constante escondida en el backend que el
entrenador no puede tocar.

**Cómo se modela: sin campo nuevo.** Es una métrica más del catálogo.

- `metricCode`: `"load_factor"` (constante `LOAD_FACTOR_METRIC_CODE` en el contrato)
- unidad de presentación: `uds`
- rango por zona en una escala 0–100 (`0–10`, `10–20`, … `70–100` en el diseño)

Cero cambios de shape, cero migración de columna. El día que el catálogo de métricas
publique `load_factor` para un deporte, la columna aparece sola en la tabla — igual
que aparecerían `cadence` o `rpe`.

**Lo que hay que hacer en backend:** dar de alta `load_factor` en el catálogo de
métricas de zona y sembrar las plantillas por deporte. Nada más.

---

## 5. Subzonas: cómo se amplía la clave natural

Hoy una fila es `(metricCode, zoneNumber)` con `zoneNumber` entero. El diseño
necesita varias filas dentro de la misma zona (Z1A, Z1B). La clave pasa a ser
**`(metricCode, zoneNumber, subzoneIndex)`**, con `subzoneIndex` entero ≥ 1.

Se descartaron dos alternativas, y conviene que no vuelvan:

| Alternativa | Por qué no |
|---|---|
| `zoneNumber` decimal (1.1, 1.2) | Rompe el orden entero que ya usan el catálogo, los gráficos y los tokens `--color-zone-N`. Y `1.10 < 1.9` al ordenar. |
| Zona hija con `parentZoneId` | Un árbol de profundidad fija 2 disfrazado de árbol arbitrario. Invita a Z1A1 y a un backend recursivo que nadie ha pedido. |

**Techos declarados** (implementados en el mock; acordadlos o cambiadlos, pero que
existan): **12 zonas** por deporte (`zone_limit_reached`) y **6 subzonas** por zona
(`subzone_limit_reached`). La paleta `--color-zone-N` y las letras A-Z son finitas, y
una tabla sin tope acaba siendo un formulario de 200 filas que nadie puede leer.

---

## 6. Las letras A/B/C **no se persisten**

Está escrito en la propia banda del diseño:

> *Las letras (A, B, C…) se ponen solas al añadir subzonas: si una zona tiene una
> sola, se guarda sin letra.*

Son una **función pura de la posición**, resuelta en el cliente (`subzoneLabel` en el
contrato):

| Subzonas de la zona | Etiquetas |
|---|---|
| 1 | `Z1` |
| 2 | `Z1A`, `Z1B` |
| 3 | `Z1A`, `Z1B`, `Z1C` |

El backend guarda `subzoneIndex` y **nunca** la letra. La consecuencia es la buscada:
borrar `Z1A` convierte a `Z1B` en `Z1` sin que nadie renombre nada, y por eso el
DELETE de subzona tiene que compactar los índices (§3.6).

---

## 7. Plan de conexión

Cada paso es útil por sí solo y no rompe el anterior.

1. **`subzoneIndex` en el GET.** Emítelo (todo a 1 si aún no hay subzonas). El
   frontend ya lo lee y no cambia nada visible. Riesgo cero.
2. **`load_factor` en el catálogo + plantillas.** La columna «Factor de carga»
   aparece sola. Sigue sin haber endpoints nuevos.
3. **`PUT zones` (lote).** Es el que más se nota: el guardado pasa de 24 peticiones a
   una. **Verifica aquí el TODO-O-NADA**, es la parte que un test de humo no ve.
4. **`POST/DELETE zones/groups`.** Alta y baja de zona. Comprueba que NO renumeras.
5. **`POST/DELETE …/subzones`.** Alta y baja de subzona. **Verifica aquí el
   compactado de índices** y el 400 `subzone_last`.

El interruptor mock↔real es por módulo: `shared/auth/real-app-modules.ts`. Ojo con
el patrón (CLAUDE.md §3): `users/me/sports/:id/zones` **sin `$`** captura también
`…/zones/groups`, que es justo lo que quieres aquí — pero si algún día quieres
mockear solo una parte, ánclalo.

---

## 8. Cómo verificarlo

```bash
# desde apps/web — la spec ejecutable
npx vitest run features/user-profile tests/unit/intensity-zones-panel.test.tsx
```

Contra un entorno desplegado, sin sesión: **401 = existe · 404 = no desplegado ·
500 = roto**. Con sesión, sobre el lote: manda dos filas, una válida y una con
`zoneId` inexistente, y vuelve a leer — si la válida se guardó, el TODO-O-NADA no
está.

---

## 9. Decisiones tomadas y su porqué

| Decisión | Porqué |
|---|---|
| Todos los verbos devuelven el set completo | Un alta o una baja renumeran; devolver solo lo tocado obliga a un GET extra y a una pantalla desincronizada mientras llega. |
| El lote es TODO-O-NADA | Un guardado a medias deja zonas que se pisan sin que nada avise. Es peor que no guardar. |
| El lote se direcciona por `zoneId` | Un id opaco no se desincroniza de una renumeración ocurrida entre dos peticiones. |
| El alta no lleva body | El diseño no abre formulario. Pedirle datos al cliente para inventárselos igual es ceremonia. |
| El alta crea una fila por métrica | Una zona que existe en pulso pero no en potencia es una fila con huecos que la tabla no sabe pintar. |
| La baja de zona no renumera | `zoneNumber` es identidad (color, significado), no posición. Renumerar cambia el significado de las zonas de alguien sin avisar. |
| La baja de subzona sí compacta | Sin compactar, borrar la de en medio deja «Z3A» y «Z3C». |
| Las letras no se persisten | Son posición. Persistirlas obliga a un renombrado en cascada en cada alta y baja, y a un backend que sepa deletrear. |
| `subzoneIndex` opcional con default 1 | La pantalla nueva funciona contra el backend viejo. Sin big-bang y sin rama larga. |
| «Factor de carga» es una métrica, no un campo | Cero cambios de shape, cero migración. Y es literalmente lo que es: un rango por zona en una escala. |
| El solape de rangos es AVISO, no bloqueo | El backend no impone la invariante (Z3); bloquear en el cliente lo que el servidor acepta deja al entrenador sin poder guardar un estado legítimo. Y lo dice el pie del diseño. |
| El contrato exige `#RRGGBB` | El repositorio rechaza cualquier hex de longitud ≠ 7 con un 400 `zone_not_found` («La zona no existe») que no tiene nada que ver con la causa. Mejor que sea imposible enviarlo. |

---

## 10. Lo que NO está hecho

- **Nombre y color de zona no son editables en esta pantalla.** El diseño 19742:38 no
  les da sitio: la columna ZONA muestra la etiqueta derivada («Z1A»), no
  `zoneName`. El panel los reenvía tal cual vinieron del servidor en cada guardado.
  Hace falta decidir dónde viven — la propuesta es un editor al pulsar la pastilla de
  color de la banda de zona, que es el único sitio del diseño donde «la zona» (y no
  una de sus filas) es un objeto clicable.
- **No hay endpoint para reordenar zonas.** El orden lo da `zoneNumber` y solo se
  puede cambiar borrando y volviendo a crear.
- **No hay catálogo de métricas.** El nombre humano de `hr` o `load_factor` y su
  unidad se resuelven en el diccionario i18n del frontend
  (`lib/i18n/dictionaries/performance.ts`). Un `metricCode` desconocido se muestra
  con su código crudo y sin unidad — no se inventa traducción. Cuando el AppApi
  publique el catálogo, esas claves se borran.
- **No hay copia de zonas entre deportes** ni «restaurar plantilla», que es lo
  primero que va a pedir un entrenador con seis deportes configurados.
- **Traducciones:** el diccionario tiene fallback honesto a `es` en los 7 locales
  (deuda TV-559), igual que el resto de la pantalla.
