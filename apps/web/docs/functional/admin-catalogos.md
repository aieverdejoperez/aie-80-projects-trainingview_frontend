# Documentación funcional — Admin/Catálogos (/es/admin/sports-catalog/*, /es/admin/dictionaries)

> Ticket: TV-645 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código): `apps/back-office/app/[locale]/admin/(panel)/sports-catalog/layout.tsx`, `.../sports-catalog/page.tsx`, `.../sports-catalog/{sports,disciplines,exercises,factors}/page.tsx`, `.../sports-catalog/_components/*`, `apps/back-office/app/[locale]/admin/(panel)/dictionaries/page.tsx`, `apps/back-office/components/admin/sports-catalog-form-modal.tsx`, `apps/back-office/features/admin/api/contracts/sports-catalog.contract.ts`, `apps/back-office/features/admin/api/contracts/dictionaries.contract.ts`, `apps/back-office/features/admin/api/mocks/{sports-catalog,flags-dicts}-fixtures.ts`, `apps/back-office/lib/admin/routes-config.ts`

## Funciones

El área de Catálogos del back-office agrupa dos módulos del bloque PRODUCTO de la navegación admin:

### Catálogo de deportes (`/es/admin/sports-catalog`)

- **Módulo con 4 sub-rutas reales deep-linkables**: `/sports`, `/disciplines`, `/exercises`, `/factors`. El padre `/es/admin/sports-catalog` **redirige** a `.../sports` (no tiene tabla propia).
- **Layout/chrome compartido** (`sports-catalog/layout.tsx`): un `CatalogProvider` carga **una sola vez** las 4 listas (sports, disciplines, exercises, factors) + las categorías de factores, expone lookups `id → nombre` y el estado/acciones del modal create/edit. Renderiza la nav de tabs (`CatalogTabs`, activa por URL) + `{children}` + el modal controlado por el context. Cada sub-página consume el context y renderiza **solo su tabla**.
- **CRUD por entidad** vía `SportsCatalogFormModal` (create/edit):
  - **Sports**: `{ name }`.
  - **Disciplines**: `{ sportId, name, exerciseIds? }` (un deporte + lista de ejercicios).
  - **Exercises**: `{ sportId, name (2–200 chars), requiredFactorIds? }` (factores requeridos sin duplicados).
  - **Factors**: `{ categoryId, name, applicableSportIds? }` + flag read `appliesToAllSports`.
- **Compatibilidad factor↔deporte**: `isFactorApplicableToSport()` bloquea seleccionar factores incompatibles en el editor de ejercicios (un factor aplica si `appliesToAllSports` o si el deporte está en `applicableSportIds`).
- **Categorías de factores** (`fetchFactorCategories`, read) pueblan el select de categoría del form de factor.
- **Locales soportados** (`fetchSupportedLocales`, read trivial/opcional).

### Diccionarios (`/es/admin/dictionaries`)

- **Editor de 8 diccionarios canónicos** (PRD §16) en tabs: `sports`, `exercise_types`, `equipment`, `metrics`, `intensity_zones`, `test_protocols`, `chip_categories`, y `user_custom_exercises` (cola de moderación).
- **Tabla por tipo** (`DictionaryTable`): búsqueda por nombre/slug, columnas Nombre / Slug / Categoría / Estado / Acciones, toggle **Activar/Desactivar** por entrada, botón "Crear entrada" y enlace "Traducir" hacia i18n (`/es/admin/i18n?model=<type>`).
- **Cola de moderación** (`CustomExercisesQueue`, tab `user_custom_exercises`): ejercicios creados por usuarios con `visibility=marketplace` que requieren **aprobación admin** antes de ser visibles en el catálogo público (PRD §16.RN-16-006). Botones Aprobar / Rechazar por item, con autor y fecha.
- Cada acción de diccionario emite `emitAudit` (`admin.dictionaries.toggle_active` / `approve_custom` / `reject_custom`).

## Propósito

Mantener la taxonomía deportiva y los diccionarios maestros que alimentan al producto: deportes, disciplinas, ejercicios y factores de entrenamiento (con sus categorías y relaciones), más los 8 diccionarios canónicos (tipos de ejercicio, equipamiento, métricas, zonas de intensidad, protocolos de test, categorías de chips) y la moderación del contenido generado por usuarios (ejercicios custom). Es el panel de gobierno del catálogo: lo que aquí se define y aprueba es lo que el producto y el marketplace muestran a los atletas.

## Comportamiento esperado

### Catálogo de deportes

1. Navegar a `/es/admin/sports-catalog` → redirect a `.../sports`.
2. El layout monta `CatalogProvider`, que dispara las cargas (`fetchSports`, `fetchDisciplines`, `fetchExercises`, `fetchFactors`, `fetchFactorCategories`) una vez y cachea/expone los datos + lookups a las tabs.
3. La sub-página activa renderiza su tabla desde el context. Cambiar de tab = navegación por `<Link>` (URL deep-linkable), no recarga de datos.
4. Crear/editar abre `SportsCatalogFormModal`:
   - El form valida con el schema Zod de la entidad (`Create*RequestSchema` / `Update*RequestSchema`, strict).
   - **Create** → `POST backoffice/sports-catalog/<entidad>` → devuelve la entidad creada (con `id`).
   - **Update** → `PUT backoffice/sports-catalog/<entidad>/{id}` → devuelve la entidad actualizada.
   - Al guardar, el modal notifica (`onSaved`) y el context refresca la lista correspondiente.
5. En el editor de ejercicios, los factores incompatibles con el deporte seleccionado se bloquean vía `isFactorApplicableToSport`. La lista de `requiredFactorIds` rechaza duplicados (Set en el form + refine en el schema).

### Diccionarios

1. `useRequirePermission('dictionaries.read')` gatea la página (UI affordance; enforce real en servidor).
2. Seleccionar un tab → `fetchDictionary(type)` → `GET backoffice/dictionaries/<type>`.
3. Buscar filtra cliente por nombre/slug.
4. Toggle estado → `dictionaryToggleActive(type, id, isActive)` → `PATCH backoffice/dictionaries/<type>/{id}` + `emitAudit`.
5. En `user_custom_exercises`, Aprobar/Rechazar → `dictionaryApproveCustom(id, approved)` → `POST backoffice/dictionaries/user_custom_exercises/{id}/{approve|reject}` + `emitAudit`; el item sale de la cola.

## Conexiones

- **Sports Catalog** (`sports-catalog.contract.ts`, grupo `backoffice/sports-catalog`, **camelCase**):
  - Lectura: `GET /sports`, `/disciplines`, `/exercises`, `/factors`, `/training-factor-categories`, `/locales`.
  - Mutación: `POST` + `PUT /{id}` para sports, disciplines, exercises, factors.
  - Mapeo a `BackofficeApi` real: `SportEndpoints`, `DisciplineEndpoints`, `ExerciseEndpoints`, `FactorEndpoints`, `TrainingFactorCategoryEndpoints`, `SupportedLocaleEndpoints` (host serializa camelCase, `Program.cs`).
- **Dictionaries** (`dictionaries.contract.ts`, prefix `backoffice/dictionaries/*`, **camelCase**): `GET /<type>`, `PATCH /<type>/{id}`, `POST /<type>/{id}/{approve|reject}`.
- **Prefijo API**: `apiClient` (ky, `@shared/api`) añade `/api/v1` una vez → rutas reales `/api/v1/backoffice/...` en `BackofficeApi` (`http://localhost:5274`).
- **Navegación**: `ADMIN_ROUTES.sportsCatalog.*` y `ADMIN_ROUTES.dictionaries()` / `ADMIN_ROUTES.i18n()` (derivados de `routes-config.ts`).
- **Audit**: `emitAudit` (`lib/admin/audit-client.ts`) para toggles y decisiones de moderación.
- **Mock**: fixtures en `features/admin/api/mocks/sports-catalog-fixtures.ts` y `flags-dicts-fixtures.ts`; handlers MSW activos cuando el módulo no está en `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`.

## Estado actual

- **Sports Catalog — REAL**: el módulo SportsCatalog del `BackofficeApi` **ya implementa de verdad** las lecturas y mutaciones (sports/disciplines/exercises/factors + categorías + locales). Cuando `sports-catalog` está en `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` (activo en beta), los contratos pegan al backend real; en caso contrario, MSW responde con las mismas formas. Contratos Zod strict alineados con los `*View` reales del backend.
- **Dictionaries — MOCK (FE-FIRST)**: el editor de los 8 diccionarios genéricos del diseño (R025.C08) corre contra MSW (`MOCK_DICTIONARIES`), strict-match al mock. El catálogo real de deportes/ejercicios del backend vive en el módulo SportsCatalog con **otro shape**; el editor de diccionarios genérico es una superficie distinta y no está cableado al backend real. La cola de moderación de `user_custom_exercises` y los endpoints `PATCH`/`approve`/`reject` siguen mockeados en frontend hasta que el backend real los implemente.
