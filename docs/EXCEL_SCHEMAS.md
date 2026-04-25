# Excel Schemas — TrainingView

Esquemas operativos de los dos workbooks Excel del proyecto. Referenciado desde `CLAUDE.md` §5.

---

## 1. Excel Handoff Figma → `TrainingView_Design_Handoff_Master.xlsx` (19 hojas)

Workbook entregable maestro Figma → Frontend. Sincroniza con `frontend/docs/registry.json` solo para los campos que se solapen (frames, components, APIs, mocks, flows, routes, jira refs).

| # | Hoja | Contenido |
|---|---|---|
| 00 | `00_README` | Índice + leyenda IDs `BTN-R10-C07-001` / `CMP-NAV-012` / `FLW-R11-003` + estados `TBD` / `INFERRED` / `DEFERRED` / `discarded` |
| 01 | `01_FRAME_REGISTRY` | Inventario de frames Figma (R001-R071.Cnnn) · estado · página · tamaño · enlace |
| 02 | `02_UI_ELEMENTS` | Botones, inputs, badges, tags, chips por frame con sus IDs `BTN-RNN-CNN-NNN` |
| 03 | `03_COMPONENT_LIBRARY` | Componentes reutilizables del Design System (`CMP-*`) |
| 04 | `04_FLOW_MATRIX` | Flujos cross-frame `FLW-RNN-NNN` (origen → destino, trigger, condiciones) |
| 05 | `05_ROLE_VISIBILITY` | Visibilidad por rol (11 roles) por frame/componente |
| 06 | `06_ROUTE_MAP` | Rutas Next.js ↔ frames (autoritative para implementación) |
| 07 | `07_API_CONTRACT` | Contratos API consumidos por frame (request/response Zod) |
| 08 | `08_DB_MAPPING` | Tablas PostgreSQL implicadas por frame (~63 tablas) |
| 09 | `09_EVENT_TRACKING` | Eventos analytics/telemetría por interacción |
| 10 | `10_COPY_ASSETS` | Copy literal por frame (i18n keys, fallbacks ES) |
| 11 | `11_QA` | Casos de prueba por frame (Gherkin) |
| 12 | `12_REUSE` | Detección de duplicados/reusos entre frames |
| 13 | `13_CHANGELOG` | **SIEMPRE actualizar** en cada cambio. Incluye `spatial_shift` post-revisión espacial Figma |
| 14 | `14_OPEN_QUESTIONS` | OQ pendientes con owner/fecha/severity |
| 15 | `15_MODULE_SPEC` | Spec de módulo (R-block) consolidado |
| 16 | `16_DEV_PLAN` | Roadmap de implementación por bloque/fase |
| 17 | `17_ICON_LIBRARY` | Inventario `CMP-ICON-*` con SVG inline + uso |
| 18 | `18_PROJECT_STATUS` | Dashboard estado: % frames cubiertos, OQ abiertas, dependencias |

### Reglas de edición (vinculantes)

- Apertura SIEMPRE con `openpyxl.load_workbook(...)` (preserva fórmulas/estilos).
- **Nunca sobrescribir/renumerar filas existentes**. Insertar en primera fila vacía.
- IDs desconocidos → `TBD` / `INFERRED` / `DEFERRED` (nunca dejar vacío).
- Borrar = `status="discarded"`, no eliminar fila.
- Cada cambio → entrada en `13_CHANGELOG` (fecha, hoja, fila, IDs, motivo).
- Guardar al final con `wb.save(path)`. Verificar tras guardar.

---

## 2. Excel Frontend Registry → `TrainingView_Frontend_Registry.xlsx` (9 hojas)

Workbook operativo de la fase frontend. **Se regenera automáticamente** desde `frontend/docs/registry.json` con `python frontend/scripts/create_registry_xlsx.py`. NUNCA editar a mano.

| # | Hoja | Contenido |
|---|---|---|
| 00 | `00_README` | Índice + cómo regenerar (`python frontend/scripts/create_registry_xlsx.py`) |
| 01 | `01_PAGES` | `PAGE-RNNN.CNNN-*` con ruta Next.js + frame Figma origen + estado dev |
| 02 | `02_COMPONENTS` | `CMP-RNNN.CNNN-*` y `CMP-*` reutilizables |
| 03 | `03_API_CONTRACTS` | `API-{METHOD}-{path}` con DTO request/response Zod |
| 04 | `04_MOCK_FIXTURES` | `MOCK-{key}-{variant}` (success/error/edge) por API |
| 05 | `05_FLOWS` | `FLW-RNNN.CNNN-{slug}` (entry → states → exit) |
| 06 | `06_JIRA_MAP` | Mapping page/component/api ↔ issue Jira (TV-NN) |
| 07 | `07_DEPENDENCIES_BACK` | Dependencias bloqueadas por backend (qué espera el front) |
| 08 | `08_CHANGELOG` | Auto-generado desde git commits con scope canónico |
| 09 | `09_OPEN_QUESTIONS` | OQ frontend (resolución técnica, no producto) |

### Flujo sync

1. Editar `frontend/docs/registry.json` (SSoT).
2. Ejecutar `python frontend/scripts/create_registry_xlsx.py`.
3. Excel queda regenerado. NUNCA editar `.xlsx` directamente; el script sobrescribe.

---

## 3. Diferencias clave entre ambos

| Aspecto | Handoff Master (19 hojas) | Frontend Registry (9 hojas) |
|---|---|---|
| Audiencia | Diseño + Producto + Backend + QA | Solo Frontend dev |
| Edición | Manual con `openpyxl`, append-only | Auto-regenerado desde registry.json |
| Granularidad | Frame-level (incluye copy, QA, eventos) | Implementación (page/cmp/api/mock/flow) |
| Cambios | Trazables en `13_CHANGELOG` interno | Trazables en git + `08_CHANGELOG` |
| Verdad | Espejo de Figma + decisiones producto | Espejo de `registry.json` |
