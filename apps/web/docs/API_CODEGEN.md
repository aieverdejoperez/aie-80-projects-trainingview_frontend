# Codegen de contratos: OpenAPI del backend → schemas Zod

> OpenAPI (antes Swagger) es el formato estándar de descripción de APIs REST. No tiene
> relación con OpenAI. Todo este pipeline corre en local: sin red salvo el `pull`, sin
> servicios de terceros.

## Qué problema resuelve

Los contratos Zod de `features/<x>/api/contracts/` se escriben a mano, y los DTOs de .NET
también. Nada los sincroniza. Cuando el backend cambia la forma de una respuesta, el
frontend no se entera hasta que un `.parse()` revienta en runtime — normalmente en beta,
normalmente en la pantalla equivocada.

Este pipeline convierte ese fallo silencioso en un CI rojo con nombre y apellidos.

## Las tres piezas

| Ruta | Qué es |
|---|---|
| `api-spec/*.json` | El OpenAPI del backend, **commiteado**. Input determinista del codegen. |
| `lib/api/generated/**` | Schemas Zod generados por orval. **Output mecánico: no se edita a mano.** |
| `features/<x>/api/contracts/*.contract.ts` | Los contratos escritos a mano. **Siguen siendo la fuente de verdad de lo que consume la app.** |

Lo generado **no sustituye** a los contratos a mano. Es la proyección mecánica del backend,
y sirve para dos cosas: consultarla al escribir un contrato nuevo, y detectar cuándo el
backend se ha movido bajo tus pies.

## Comandos

```bash
npm run api:spec:pull     # baja el OpenAPI de beta → api-spec/
npm run api:gen           # regenera lib/api/generated/ desde api-spec/
npm run api:gen:check     # guard de drift (corre en CI)
```

`api:spec:pull --env=local` apunta a `localhost:5174` / `localhost:5175` si prefieres el
backend que tengas levantado. `--only=app-api` limita a un host.

## El flujo cuando el backend cambia

1. Pedro despliega un cambio de contrato en beta.
2. Corres `npm run api:spec:pull`. El diff de `api-spec/app-api.json` muestra qué cambió.
3. `npm run api:gen`. El diff de `lib/api/generated/` te dice **qué operaciones** cambiaron
   de forma, agrupadas por tag del backend (`training-session`, `identity-access`, …).
4. Alineas el contrato a mano correspondiente, su handler MSW y su fixture.
5. Commiteas spec + generados + contrato juntos.

Si te saltas el paso 3-4, `api:gen:check` falla en CI y nombra el fichero exacto.

## Por qué el spec se commitea

Para que generar no dependa de tener el backend levantado ni el SDK de .NET instalado, y
para que `api:spec:pull` sea el gesto **explícito** de "adopto los cambios de contrato del
backend". Un codegen que va a buscar el spec a la red en cada build no es determinista, y
convierte un despliegue del backend en una rotura sorpresa del build del frontend.

`info.version` se fija a `pinned` al descargar: Swashbuckle la cambia en cada build del
backend aunque el contrato sea idéntico, y produciría diffs de ruido.

## Obligatoriedad: el spec de hoy no la lleva

El documento OpenAPI que sirve Swashbuckle **no emitía `required`** y marcaba como `nullable`
todo tipo de referencia, aunque el record de C# no lo fuera. Resultado: 249 `.optional()` en
los schemas generados de app-api. Servían para detectar cambios de forma, pero no como verdad
de validación — aceptarían un `{}`.

Arreglado en backend, en el `AddSwaggerGen` de ambos hosts. **Hacen falta las dos opciones**,
y esto se verificó midiendo el documento generado, no leyendo la documentación:

```csharp
options.SupportNonNullableReferenceTypes();   // quita el `nullable`
options.NonNullableReferenceTypesAsRequired(); // añade el campo a `required`
```

Con solo la primera, `required` se queda exactamente igual (24 schemas de 77): baja el ruido de
`nullable` pero ningún campo pasa a obligatorio. Con las dos:

| | antes | después |
|---|---|---|
| schemas con `required` | 24 | 76 de 76 |
| propiedades obligatorias | 46 | 261 |
| propiedades `nullable` | 152 | 67 |

Y la semántica es correcta: `CalendarEventHeader.subtitle`, que es `string?` en C#, sigue siendo
`nullable` y queda **fuera** de `required`.

Lo fija `backend/tests/TrainingView.AppApi.IntegrationTests/OpenApiDocumentTests.cs`: si alguien
quita una de las dos opciones, esos tests fallan.

**Efecto la primera vez que beta redespliegue con el cambio:** `npm run api:spec:pull` traerá un
spec con `required`, `npm run api:gen:check` fallará (bien: para eso está) y `npm run api:gen`
producirá schemas mucho más estrictos. Ese diff es grande y es sano; hay que leerlo, no
descartarlo.

A medio plazo lo correcto es jubilar Swashbuckle 7.2 (legado en .NET 10) y pasar al generador
nativo `AddOpenApi()`, que soporta OpenAPI 3.1. Es su propio ticket.

## Deuda conocida (backend)

Dos cosas que abaratarían mucho el output generado:

- **No hay `operationId`.** Los 59 endpoints de AppApi no declaran nombre, así que orval
  sintetiza `PostApiV1ActivitiesActivityIdSchedule` desde verbo+ruta. Feo, y cambia si
  cambia la ruta. Se arregla con `.WithName("ScheduleActivity")` en cada endpoint.
- **`CustomSchemaIds(type => type.FullName)`** produce nombres como
  `TrainingViewAppApiEndpointsTrainingSessionScheduleActivityRequest`. Acortarlo a algo
  como `type.Name` con desambiguación por módulo dejaría los schemas legibles.

Ninguna de las dos bloquea el pipeline. Ambas mejoran el diff que lees cuando algo cambia.

## Un aviso sobre lo que hay hoy

`api-spec/` refleja lo que el backend expone **hoy**: 59 operaciones en AppApi, 98 en
BackofficeApi. Todo el dominio de planificación, biblioteca de entrenamientos y resultados
(`TrainingPlanning`, `WorkoutLibrary`, `TrainingResult`) no aparece porque **no existe
todavía en backend** — no hay tablas ni endpoints. Ese es el trabajo grande, y este
pipeline está montado precisamente para que llegue barato.
