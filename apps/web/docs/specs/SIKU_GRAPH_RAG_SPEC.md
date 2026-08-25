# SIKU Graph RAG — Base de Conocimiento Científica

**Version:** 1.0 (Borrador) · 2026-08-24
**Status:** DRAFT — Pendiente de revisión y aprobación antes de implementar.
**Objetivo:** Dotar a SIKU del conocimiento de toda la bibliografía científica y metodológica del equipo (PDFs, libros, manuales) sin inundar el presupuesto de tokens ni generar respuestas clónicas, utilizando una arquitectura de **Grafo de Conocimiento (Knowledge Graph) sobre PostgreSQL**.

---

## 1. Fundamento Técnico: ¿Por qué Graph RAG y no RAG Vectorial Clásico?

Un RAG tradicional divide los PDFs en trozos de texto y busca similitud matemática (caja negra). El problema es que a veces recupera párrafos irrelevantes o contradictorios.

El **Graph RAG** utiliza un LLM en fase de ingesta (offline) para leer los libros y extraer **Conceptos (Nodos)** y **Reglas (Aristas/Relaciones)**. 
- **Ventaja de Negocio:** Es 100% auditable. El equipo (humanos) puede consultar la base de datos con SQL y leer reglas literales como `(Z5) --[REQUIERE]--> (Descanso 1:1)`, editarlas o borrarlas.
- **Ventaja de IA:** Cuando el usuario pide un plan, SIKU extrae un sub-grafo perfecto (ej. todo lo relacionado con Maratón y Umbral) que ocupa apenas ~200 tokens en el System Prompt, reduciendo costes y forzando precisión clínica.

---

## 2. Arquitectura de Datos (PostgreSQL)

Se reutilizará la infraestructura actual de PostgreSQL (`pgvector` ya está habilitado según `SIKU_LEARNING_SPEC.md v1.17`). Necesitamos una nueva migración SQL con dos tablas relacionales para simular el grafo:

### A. Tabla de Entidades (`kg_nodes`)
```sql
CREATE TABLE kg_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label VARCHAR(50) NOT NULL,    -- Ej: 'ZONA_ENERGIA', 'METRICA', 'SINTOMA'
    name VARCHAR(255) UNIQUE NOT NULL, -- Ej: 'VO2Max', 'TSB_Critico'
    description TEXT,              -- Definición científica extraída
    embedding vector(1536),        -- (Opcional) Para buscar nodos por similitud semántica si el atleta usa sinónimos
    created_at TIMESTAMP DEFAULT now()
);
```

### B. Tabla de Relaciones (`kg_edges`)
```sql
CREATE TABLE kg_edges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_node_id UUID REFERENCES kg_nodes(id) ON DELETE CASCADE,
    target_node_id UUID REFERENCES kg_nodes(id) ON DELETE CASCADE,
    relation_type VARCHAR(50) NOT NULL, -- Ej: 'IMPROVES', 'REQUIRES', 'PREVENTS'
    weight FLOAT DEFAULT 1.0,           -- Fuerza de la evidencia (1.0 = Consenso científico)
    citation_source VARCHAR(255),       -- Ej: 'Manual_Triatlon_Cap4.pdf'
    UNIQUE(source_node_id, target_node_id, relation_type)
);
-- Índices necesarios para recorrer el grafo rápido
CREATE INDEX idx_kg_edges_source ON kg_edges(source_node_id);
CREATE INDEX idx_kg_edges_target ON kg_edges(target_node_id);
```

---

## 3. Pipeline de Ingesta (Offline)

Antes de que SIKU lo pueda usar en la app, hay que llenar el grafo. Esto se hará mediante un script TypeScript (`scripts/ingest-graph.ts`) que solo ejecutarán los desarrolladores al añadir nuevos libros.

1. **Lectura:** El script lee los `.md` o `.pdf` de `/docs/science/`.
2. **Extracción (LLM):** Se envía cada página a un modelo rápido y barato (ej. `gpt-4o-mini`) con el siguiente prompt estricto (JSON Schema):
   *"Lee este texto científico. Extrae una lista de entidades (Nodos) y las reglas que las conectan (Aristas). Formato: [{ source: 'Z4', relation: 'MEJORA', target: 'Lactato' }]"*
3. **Upsert en BD:** El script inserta las entidades en `kg_nodes` (con `ON CONFLICT DO NOTHING` para no duplicar 'VO2Max' si aparece en 5 libros) y luego inserta las relaciones en `kg_edges`.

---

## 4. Pipeline de Recuperación (Runtime en `builder.ts`)

Cuando un atleta pide *"Quiero preparar un maratón, me noto estancado en mi ritmo umbral"*:

1. **Entity Extraction (Rápido):** Extraemos las keywords de la frase del atleta usando regex o un prompt ultrarrápido (Entidades: `Maratón`, `Ritmo Umbral`).
2. **Query de Grafo (Sub-Graph Fetch):** Hacemos una consulta SQL (usando `Recursive CTE` si queremos profundidad 2, o simples JOINs) para traernos los nodos vecinos.
3. **Inyección en Prompt:** Traducimos el sub-grafo a texto natural en `builder.ts` y lo sumamos al `contextPrompt`:
   ```markdown
   # Principios Científicos a Aplicar Hoy (Extraídos del Grafo):
   - El [Ritmo Umbral] REQUIERE [Series de 8-15 min].
   - El [Ritmo Umbral] MEJORA el [Rendimiento en Maratón].
   - El [Ritmo Umbral] PREVIENE [La acumulación temprana de lactato].
   ```

---

## 5. Consideraciones Previas (A revisar por el equipo antes de implementar)

Antes de programar esto, debemos alinear las siguientes decisiones:

1. **Limpieza del Grafo (Ontología):** Si dejamos que el LLM extraiga entidades libremente, creará el nodo "Umbral" y el nodo "Umbral de Lactato" como si fuesen distintos. **Decisión:** ¿Usamos OpenAI Embeddings sobre los nombres de los nodos en el momento de inserción para fusionar conceptos similares automáticamente, o mantenemos un catálogo fijo de ~50 conceptos permitidos (Ontología Estricta)?
2. **Manejo de Contradicciones:** Si el libro A dice `(Estirar) --[PREVIENE]--> (Lesiones)` y el libro B dice `(Estirar) --[NO_PREVIENE]--> (Lesiones)`, ¿cómo arbitra el grafo? **Decisión:** Sugerimos añadir la columna `weight` y `citation_source`. Ante contradicciones, SIKU deberá abstenerse o citar ambas posturas.
3. **Coste Inicial:** Trocear 20 libros mediante llamadas a LLM estructuradas para poblar el grafo puede costar unos ~5-15$ en la API de OpenAI. Es un coste de una sola vez (ingesta offline), pero debe aprobarse.
4. **Validación Médica:** ¿Dejamos que los libros sobreescriban el archivo `safety.md`? **Decisión:** Nunca. `safety.md` debe mantenerse como el Guardarraíl Supremo (Hard-Coded) en `builder.ts`. El Grafo solo aporta reglas de *rendimiento*, no de triaje médico.

---

## 6. Fases de Ejecución y Reparto de Responsabilidades

### Fase 1: Arquitectura Core y V6 (✅ YA REALIZADA)
**Responsable:** SDD Engineer / Backend
- **Qué se ha hecho:** 
  - Refactor del motor de SIKU para usar *Vercel AI SDK* (streamText).
  - Implementación de **Tools Estructurados** (pply_session_blocks adaptado al árbol V6ExerciseNode del editor real).
  - Creación del **System Prompt Builder** (uilder.ts) y de los guardarraíles clínicos (safety.md, 
otation.md).
  - Inyección de **Semilla de Variabilidad** matemática para evitar monotonía.
- **Estado:** 100% Completado. SIKU ya genera sesiones milimétricas y es seguro.

### Fase 2: Definición Ontológica y Curación de Datos (⏳ PENDIENTE)
**Responsable:** Equipo de Deporte / Entrenadores Élite + CTO
- **Qué hay que hacer:** 
  - Recopilar los libros, manuales y directrices científicas en una carpeta (en PDF o Markdown).
  - Definir la **Ontología Básica**: Aprobar si dejamos que el LLM invente entidades (Nodos) libremente o si el equipo deportivo define una lista maestra de Nodos permitidos (Ej. 'Umbral', 'VO2Max', 'TSB').
  - Arbitrar cómo manejar las contradicciones entre libros (Punto 5 del spec).
- **Cuándo:** Inmediatamente. Sin la materia prima de los entrenadores, los ingenieros no pueden poblar el grafo.

### Fase 3: Tuberías de Base de Datos y Backend (⏳ PENDIENTE)
**Responsable:** SDD Engineer / Backend (Ingeniería de Datos)
- **Qué hay que hacer:**
  - Escribir y ejecutar la **Migración SQL** en PostgreSQL para crear kg_nodes y kg_edges.
  - Desarrollar el script de **Ingesta Offline** (scripts/ingest-graph.ts) que use openai.embeddings o extracción JSON para procesar los libros de la Fase 2 y llenar las tablas.
  - Testear que el script no duplique nodos.
- **Cuándo:** Una vez que la Fase 2 entregue el primer lote de libros (aunque sea un libro de prueba).

### Fase 4: Conexión RAG al Motor de SIKU (⏳ PENDIENTE)
**Responsable:** SDD Engineer / Backend + Prompt Engineer
- **Qué hay que hacer:**
  - Modificar el archivo uilder.ts (ya preparado) para que se conecte a Postgres.
  - Programar la **Query SQL de Recuperación** (Sub-Graph Fetch) que lee la frase del atleta, busca en el grafo y concatena los 3 o 4 principios científicos relevantes.
  - Asegurar que este sub-grafo inyectado no rompa el límite de tokens ni contradiga a safety.md.
- **Cuándo:** En cuanto la BD tenga datos (Fase 3).

### Fase 5: QA y Consumo Frontend (⏳ PENDIENTE)
**Responsable:** Frontend / QA
- **Qué hay que hacer:**
  - Probar la interacción real en el chat. Verificar que las sesiones que devuelve la herramienta pply_session_blocks se renderizan perfectamente en el V6ExerciseNode de la UI (Frontend).
  - Realizar tests adversariales (Ej. intentar que SIKU contradiga el grafo o el safety.md).
- **Cuándo:** Como cierre final del flujo.
