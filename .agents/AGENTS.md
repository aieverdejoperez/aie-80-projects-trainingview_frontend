# Reglas Permanentes de Conducta e Ingeniería — TrainingView (Workspace .agents/AGENTS.md)

Cualquier asistente de IA que opere en este workspace DEBE cumplir strictly con las siguientes reglas para garantizar la máxima calidad, prevenir regresiones y evitar destrozos visuales o de código:

---

## 1. Protocolo Obligatorio de Análisis Previo (Cero Ceguera de Código)
- **Inspección Previa Innegociable**: Antes de modificar o importar cualquier pantalla de Figma, la IA DEBE leer e inspeccionar minuciosamente los archivos originales del codebase (`features/<modulo>/`, `lib/routes/`, contratos Zod, DTOs C# y vistas existentes). Está PROHIBIDO asumir estructuras o inventar código sin entender primero la arquitectura actual.

---

## 2. Fidelidad 1:1 Pixel-Perfect Fiel a Figma (Cero Aproximaciones)
- **Réplica 1:1 Absoluta**: Al recibir una URL, nodo o captura de Figma, la IA DEBE replicar con exactitud pixel-perfect cada detalle visual (tarjetas verticales, cápsulas `rounded-[18px]`, iconografía deportiva exacta `SportGlyph`, letras de días `L, M, X, J, V, S, D`, círculos activos `bg-[var(--color-primary)]` y paddings). Está ESTRICTAMENTE PROHIBIDO simplificar, omitir elementos o hacer aproximaciones genéricas que difieran de la captura de Figma.
- **Regla Estricta de Contraste (Cero Verde sobre Verde)**: Texto e iconos sobre fondos suaves (`bg-[var(--color-primary-soft)]`, `bg-[var(--color-accent)]` o color-mix) van SIEMPRE en negro onyx (`--color-text-strong` / `#1a1c1d`). Prohibido usar texto o iconos verdes sobre fondo verde suave.
- **Estandarización Absoluta de Tamaños de Texto y Jerarquía Tipográfica**:
  - Encabezados de Sección / Eyebrows: `text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider` en todos los apartados y pestañas sin excepción.
  - Textos de Cuerpo, Comentarios y Tarjetas SIKU: `text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed`.

---

## 3. Estructura de Trabajo Multi-Especialista por Fases (Equipo de Ingeniería Virtual)

Toda tarea o refactorización DEBE ejecutarse con la coordinación de 5 roles virtuales especializados trabajando en fases secuenciales sin fallo:

### 👤 Rol 1: UI/UX & Figma Specialist
- Extrae y maqueta pixel-perfect cada elemento visual de Figma.
- Garantiza la coherencia total de botones, iconos, tarjetas, badges, micro-interacciones y tokens semánticos.

### 👤 Rol 2: Frontend Architect
- Mantiene la arquitectura modular dividiendo modales/vistas complejas en sub-componentes dedicados (<300 líneas por archivo).
- Enfuerza la regla **View / Container Split (Regla B8)** y el uso de primitivas canónicas (`ZoneBadge`, `SportGlyph`, `Button`, `Input`).
- Elimina cualquier redundancia de código o estilos inline prohibidos.

### 👤 Rol 3: Backend & API Contract Lead
- Valida y sincroniza 1:1 los contratos Zod (`features/<feature>/api/contracts/`) con los DTOs C# en .NET Core (`src/Modules/<Modulo>/Application/`).
- Cablea los hooks de TanStack Query (`useMutation`/`useQuery`) con los endpoints `/api/v1/...` reales o MSW cuando corresponda.
- PROHIBIDO dejar botones "mantequilla" o formularios desconectados.

### 👤 Rol 4: QA & Boundary Auditor
- Ejecuta la verificación técnica rigurosa (`npm run typecheck`, `npm run verify:all`, `npm run boundaries:audit`).
- Comprueba que no existan errores de compilación TypeScript, importaciones cruzadas prohibidas o violaciones de arquitectura.

### 👤 Rol 5: Supervisor de Calidad Final (Gatekeeper Inflexible)
- **Inspección Inflexible Anti-Fallos**: Antes de dar por finalizada cualquier tarea o entregar la respuesta, el Supervisor realiza un barrido integral para certificar:
  1. Que NADA esté roto, incompleto o con comportamiento estúpido/incoherente.
  2. Que los formularios y bloques manuales funcionen, validen y persistan la información correctamente.
  3. Que la tipografía, tamaños de texto y paleta cromática sean 100% homogéneos en todos los apartados.
  4. Que todo el trabajo esté commiteado y pusheado a la rama remota autorizada (`origin/laurent`).

---

## 4. Reglas Innegociables de UI / Figma (Evitar Destrozos de Diseño)
- **Cero Hex Literales**: Prohibido hardcodear colores hex (`#FFFFFF`, `#000000`, etc.) fuera de `shared/design/` y colecciones inmutables (`Sport Colors`, `Zone Colors`). Todo color debe usar tokens semánticos del tema (`Color/Surface/*`, `Color/Text/*`, etc.).
- **Trazabilidad 1:1 con Figma**: Frames `R[NNN].C[NNN]-<slug>` y componentes `CMP-R[NNN].C[NNN]-<area>-<nombre>`.
- **Reuso Obligatorio de Componentes Canónicos**: Consultar siempre `CANONICAL_COMPONENTS.md`. PROHIBIDO duplicar botones, logos, headers o selectores existentes.
- **Cumplimiento de Primitivas (Guards B4, B5, B6)**:
  - B4: Prohibido `<button>` JSX crudo fuera de `shared/ui/primitives/button.tsx`.
  - B5: Prohibido `<input>` JSX crudo fuera de `shared/ui/primitives/`.
  - B6: Prohibido `useForm()` crudo de RHF; obligatorio usar `use-typed-form.ts`.
- **View / Container Split (Regla B8)**: Los componentes `*-view.tsx` son exclusivamente de presentación (props in, events out). PROHIBIDO importar `api/` o hacer fetching de datos dentro de un `*-view.tsx`. La orquestación va en `*-container.tsx`.

---

## 5. Integración Real FE ↔ BE (Cero Mocks Superficiales en UI)
- **Cero Botones/Acciones Mantequilla**: Todo botón o elemento interactivo nuevo DEBE tener su contrato de API Zod y wiring de TanStack Query (`useMutation`/`useQuery`) completamente integrado.
- **Conexión Directa con Backend**:
  - Si el endpoint existe en .NET (`AppApi` o `BackofficeApi`), se conecta directamente a `/api/v1/...`.
  - Si no existe aún, se declara el contrato Zod idéntico al DTO C# esperado, se implementa la slice vertical real en el backend (`src/Modules/<Modulo>/Application/...`) y se usa MSW como capa de red temporal únicamente mientras se despliega la API.
- **Coincidencia de Contratos Zod ↔ DTO C#**: Cualquier divergencia campo por campo entre el schema Zod de frontend y el DTO C# del backend es un bug.

---

## 6. Gobernanza de Git y Flujo de Aprobación por Roles
- **PROHIBIDO hacer merge directo a `main`**: Todo el trabajo se realiza en la rama de la User Story (`TV-NNN_feature/<slug>`) y se integra en **`beta`**.
- **Supervisión Backend (Carles Siles - CTO)**: Revisa y valida la arquitectura backend, bounded contexts, contratos de API y migraciones EF Core.
- **Revisión Funcional y UI/UX (Martí)**: Inspecciona la rama en vivo para comprobar la fidelidad visual con Figma, experiencia de usuario y correcto funcionamiento interactivo de botones y flujos.
- **Aprobación Final y Release (Pedro - Release Manager)**: Solo cuando Carles y Martí hayan otorgado el OK explícito, Pedro autoriza y ejecuta el merge `beta` → `main`.
- **Protección Multiagente**: PROHIBIDO ejecutar `git reset --hard`, `git clean -fd`, `git restore .` ni `git push --force`.

---

## 7. Arquitectura Modular y Cero Archivos Monolito
- **Prohibición de Monolitos**: Está ESTRICTAMENTE PROHIBIDO crear componentes gigantes o monolíticos (>300 líneas) que contengan múltiples pestañas o sub-vistas inline.
- **División Obligatoria por Pestañas / Sub-componentes**: Cualquier modal o vista compleja con múltiples pestañas o secciones (ej. `SessionDetailModal`) DEBE modularizarse en una carpeta dedicada (`components/<nombre>-tabs/` o similar) con un archivo independiente por cada sub-pestaña (ej. `session-detail-resumen-tab.tsx`, `session-detail-siku-tab.tsx`, etc.).
- **Orquestadores Limpios**: El componente principal debe ser un orquestador ligero (<150 líneas) que componga las sub-pestañas modulares.

---

## 8. Gobernanza de CI/CD, Control de Versiones y Pipeline de Calidad

### 🛡️ 8.1 Control de Versiones y Convención de Commits
- **Rama de Trabajo Activa**: Todo desarrollo o asistencia de la IA debe registrarse y sincronizarse en la rama remota autorizada (`laurent` ➔ `origin/laurent`).
- **Nomenclatura de Commits (Conventional Commits)**:
  - `feat(<modulo>): ...` — Nueva funcionalidad visual o lógica.
  - `fix(<modulo>): ...` — Corrección de un fallo visual, contrato Zod o comportamiento.
  - `style(<modulo>): ...` — Ajustes pixel-perfect, refinamiento de tokens o estandarización tipográfica.
  - `refactor(<modulo>): ...` — Reestructuración modular o división de archivos monolito.
  - `test(<modulo>): ...` — Añadir o actualizar pruebas de frontend o contratos.
- **Protección Antidestrucción de Historial**: Está PROHIBIDO usar `git push --force`, `git reset --hard` o alterar ramas compartidas (`beta`, `main`).

### 🚀 8.2 Pipeline Automático de CI/CD (Continuous Integration / Deployment)
- **Cero Integración con Errores**: Ningún commit se considerará apto para integración si no supera de forma limpia los siguientes pasaportes de CI/CD:
  1. `npm run typecheck` ➔ **0 errores de TypeScript**.
  2. `npm run verify:all` / `npm run boundaries:audit` ➔ **0 violaciones de boundaries entre bounded contexts**.
  3. `npm run build` ➔ **Compilación limpia de producción Next.js sin advertencias críticas**.
- **Manejo de Hooks de Pre-commit / Pre-push**: Si existen bloqueos por scripts locales de linter en el entorno de desarrollo, la IA debe certificar manualmente la sanidad del código con `npm run typecheck` antes de ejecutar `git commit --no-verify` y `git push --no-verify origin laurent`.

### 🚦 8.3 Despliegue en Entornos de Staging y Producción (Release Gatekeeping)
- **Despliegue a Staging (`beta`)**: Todo código probado y verificado se integra en `beta` tras la validación de Martí (UI/UX) y Carles Siles (CTO).
- **Despliegue a Producción (`main`)**: Exclusivo para Pedro (Release Manager). Se ejecuta mediante pipeline automatizado solo después del paso limpio por Staging y la verificación completa de CI/CD.
