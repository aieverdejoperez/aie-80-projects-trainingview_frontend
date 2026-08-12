// Tool registry — JSON Schema tool definitions passed to the Anthropic SDK's `tools`
// param, indexed by surface. SIKU_SPEC.md §7. Only `session_generator` (S1) is wired
// for Phase 2; S3/S4 tools land in their own phases (§14).
//
// [Schema fidelity note] `V6ExerciseNode.children` is typed loosely here
// (`{ type: 'object' }`, not a recursive `$ref`) rather than risk depending on
// recursive-schema support that isn't documented as guaranteed by the Anthropic tool-use
// API. These JSON Schemas exist to GUIDE the model's output shape; the actual strict
// validation happens server-side via the Zod schemas in `../schemas` once the tool_use
// input is received — see agentic-loop.ts.

import type { SikuSurface, SikuToolDefinition } from '../types';

const V6_NODE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    level: { type: 'integer', enum: [1, 2, 3, 4, 5] },
    kind: { type: 'string', enum: ['exercise', 'info'] },
    multiplier: { type: 'string', description: '"8x", "3x"' },
    volume: { type: 'string', description: '"100m", "30\'\'"' },
    style: {
      type: 'string',
      description: '"Crol", "Esp+PB" — omit if Crol simple (default)',
    },
    exerciseType: { type: 'string', enum: ['Tec', 'Suave', 'Prog', 'Sprint'] },
    zone: { type: 'string', description: '"Z1".."Z5", "Z2-Z4"' },
    material: { type: 'array', items: { type: 'string' } },
    rest: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['d', 'c'] },
        value: { type: 'string' },
      },
      required: ['mode', 'value'],
    },
    pace: { type: 'string' },
    prefix: {
      type: 'string',
      enum: ['Variación', 'Patrón', 'Patrón progresivo', 'Nota', 'Bucle continuo'],
    },
    text: { type: 'string' },
    children: { type: 'array', items: { type: 'object' } }, // see fidelity note above
  },
  required: ['id', 'level', 'kind'],
} as const;

const SESSION_BLOCK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    kind: {
      type: 'string',
      enum: ['warmup', 'mainset', 'block', 'cooldown', 'rest', 'notes'],
    },
    label: { type: 'string' },
    nodes: { type: 'array', items: V6_NODE_JSON_SCHEMA },
    duration_min: { type: 'number' },
    distance_m: { type: 'number' },
    intensity: { type: 'string', enum: ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'] },
  },
  required: ['id', 'kind', 'label'],
} as const;

const SESSION_GENERATOR_TOOLS: SikuToolDefinition[] = [
  {
    name: 'session.generate',
    description:
      'Emite la propuesta completa de bloques de sesión (SessionBlock[]) a partir de la petición del usuario. El servidor valida localmente y devuelve warnings + preview antes de ofrecer aplicar.',
    inputSchema: {
      type: 'object',
      properties: {
        blocks: { type: 'array', items: SESSION_BLOCK_JSON_SCHEMA },
        sport: { type: 'string' },
        pool_length_m: { type: 'integer', enum: [25, 50, 100] },
      },
      required: ['blocks', 'sport'],
    },
    executesOn: 'server',
  },
  {
    name: 'session.refine',
    description:
      'Emite una versión modificada de los bloques actuales tras una instrucción del usuario. El servidor calcula el diff contra previous_blocks y valida localmente.',
    inputSchema: {
      type: 'object',
      properties: {
        previous_blocks: { type: 'array', items: SESSION_BLOCK_JSON_SCHEMA },
        blocks: { type: 'array', items: SESSION_BLOCK_JSON_SCHEMA },
        sport: { type: 'string' },
        pool_length_m: { type: 'integer', enum: [25, 50, 100] },
      },
      required: ['previous_blocks', 'blocks', 'sport'],
    },
    executesOn: 'server',
  },
  {
    name: 'session.validate',
    description: 'Valida bloques contra las 6 reglas SIKU V5 sin generar ni modificar nada.',
    inputSchema: {
      type: 'object',
      properties: {
        blocks: { type: 'array', items: SESSION_BLOCK_JSON_SCHEMA },
        sport: { type: 'string' },
        pool_length_m: { type: 'integer', enum: [25, 50, 100] },
      },
      required: ['blocks', 'sport'],
    },
    executesOn: 'server',
  },
  {
    name: 'session.select_node',
    description: 'Resalta un nodo concreto en el editor (efecto secundario, sin resultado).',
    inputSchema: {
      type: 'object',
      properties: {
        block_id: { type: 'string' },
        node_id: { type: 'string' },
      },
      required: ['block_id', 'node_id'],
    },
    executesOn: 'frontend',
  },
  {
    name: 'session.apply_blocks',
    description:
      'Sustituye los bloques del editor por los propuestos. SIEMPRE requiere confirmación explícita del usuario (modal de diff) antes de aplicarse.',
    inputSchema: {
      type: 'object',
      properties: {
        blocks: { type: 'array', items: SESSION_BLOCK_JSON_SCHEMA },
        diff: { type: 'array', items: { type: 'object' } },
        requires_confirmation: { type: 'boolean' },
      },
      required: ['blocks', 'requires_confirmation'],
    },
    executesOn: 'frontend',
  },
];

// Tool independiente de información de la plataforma (petición Carles 2026-07-03).
// Server tool determinista: devuelve la sección relevante del KB platform-guide.md
// (validación estricta con PlatformInfoInputSchema en agentic-loop.ts, patrón F1).
// Transversal a las 3 superficies: preguntar "¿dónde está X en la app?" es legítimo
// desde cualquier chat SIKU y no muta nada.
const PLATFORM_TOOLS: SikuToolDefinition[] = [
  {
    name: 'platform.info',
    description:
      'Devuelve la guía oficial de un área de la plataforma TrainingView (qué hace, dónde vive en la UI, qué está disponible hoy). Úsalo SIEMPRE que el usuario pregunte cómo funciona o dónde está algo de la app — responde a partir de la guía devuelta, sin inventar funciones.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          enum: [
            'inicio',
            'calendario',
            'temporadas',
            'sesiones',
            'zonas',
            'ajustes',
            'onboarding',
          ],
          description: 'Área de la plataforma sobre la que se pregunta.',
        },
        question: {
          type: 'string',
          description: 'Pregunta original del usuario (máx. 300 caracteres, opcional).',
        },
      },
      required: ['topic'],
    },
    executesOn: 'server',
  },
];

// Tools de LECTURA DE DATOS REALES (SIKU_LEARNING_SPEC.md §9): proxian endpoints del
// AppApi con el Bearer del usuario reenviado verbatim (handlers en athlete-data.ts).
// ⚠️ NO forman parte de TOOLS_BY_SURFACE: el agentic loop los añade a la surface SOLO
// cuando recibe el contexto de ejecución `appApi` (RunSikuLoopOptions) — que el
// servicio construye únicamente si SIKU_APPAPI_BASE_URL está configurada. Sin la env,
// el modelo ni los ve y el comportamiento actual queda intacto.
export const ATHLETE_DATA_TOOLS: SikuToolDefinition[] = [
  {
    name: 'athlete.get_profile',
    description:
      'Lee el perfil deportivo REAL del atleta autenticado: edad, zona horaria y sus deportes configurados (nivel, objetivo, sesiones/semana y el sport_profile_id de cada uno). Úsalo antes de personalizar una propuesta. No devuelve nombre ni email.',
    inputSchema: { type: 'object', properties: {} },
    executesOn: 'server',
  },
  {
    name: 'athlete.get_zones',
    description:
      'Lee las zonas de entrenamiento REALES del atleta para un deporte concreto (usa el sport_profile_id devuelto por athlete.get_profile). Prefiérelas SIEMPRE a las zonas genéricas Z1..Z5 al proponer intensidades.',
    inputSchema: {
      type: 'object',
      properties: {
        sport_profile_id: {
          type: 'string',
          description: 'GUID del perfil deportivo (de athlete.get_profile).',
        },
      },
      required: ['sport_profile_id'],
    },
    executesOn: 'server',
  },
  {
    name: 'calendar.get_upcoming',
    description:
      'Lee las próximas actividades programadas del calendario REAL del atleta (ventana por defecto: 7 días). Úsalo para no proponer sesiones que choquen con lo ya planificado.',
    inputSchema: {
      type: 'object',
      properties: {
        days: {
          type: 'integer',
          minimum: 1,
          maximum: 31,
          description: 'Días hacia delante (default 7).',
        },
      },
    },
    executesOn: 'server',
  },
];

// Tool de lectura de la carga PROPIA de SIKU (athlete_load, ingesta §9). A diferencia
// de ATHLETE_DATA_TOOLS (proxy al AppApi de Pedro), lee el Postgres propio de SIKU, así
// que se registra por un canal DISTINTO: el loop lo añade SOLO con el contexto
// `sikuData` inyectado (que el servicio construye cuando hay BD, via getLatestAthleteLoad).
// Sin él, el modelo no lo ve — mismo patrón lazy que ATHLETE_DATA_TOOLS.
export const SIKU_DATA_TOOLS: SikuToolDefinition[] = [
  {
    name: 'athlete.get_load',
    description:
      'Lee la carga de entrenamiento REAL del atleta autenticado: forma/fatiga (TSB, CTL, ATL), volumen de los últimos 7 días (sesiones y TSS) y su última sesión completada. Úsalo para adaptar la intensidad a su fatiga actual — prefiérelo a asumir que llega descansado. Si no hay datos, lo indica y debes decirlo con honestidad.',
    inputSchema: { type: 'object', properties: {} },
    executesOn: 'server',
  },
];

// ─── S3 Plan Mutator (SIKU_SPEC.md §7.2) ─────────────────────────────────────
//
// Tools de la superficie `plan_mutator`: chat flotante sobre /season/[slug]. Igual que
// `session.apply_blocks` de S1, las MUTACIONES son tools FRONTEND — mutan el store
// Zustand `usePlanningCreatorStore` en el navegador (no hay endpoint server de planning;
// la persistencia del plan vive en el cliente / futuro AppApi de Pedro, NUNCA en SIKU).
// El id-chain macro→meso→micro→day→session es posicional en las acciones del store; el
// modelo lo obtiene llamando primero a `planning.get_state` (read, sin confirmación) —
// así el árbol NO infla el system prompt y escala a planes grandes (planes con muchos
// micros no caben en el contexto base). La validación estricta la hace el bridge del
// cliente (plan-tool-bridge.ts) contra los schemas Zod de ../schemas/tool-input.schema.
const PLAN_MUTATOR_TOOLS: SikuToolDefinition[] = [
  {
    name: 'planning.get_state',
    description:
      'Devuelve el árbol ACTUAL de la temporada activa (macrociclos → mesociclos → microciclos → días → sesiones) con sus ids, nombres, fechas y para cada sesión su duración e intensidad. Úsalo SIEMPRE antes de proponer un cambio, para referenciar los ids reales. No muta nada.',
    inputSchema: { type: 'object', properties: {} },
    executesOn: 'frontend',
  },
  {
    name: 'planning.update_session',
    description:
      'Modifica una sesión existente del plan (nombre, tipo, duración en minutos, intensidad o descripción). Requiere los ids exactos de planning.get_state. SIEMPRE requiere confirmación del usuario antes de aplicarse.',
    inputSchema: {
      type: 'object',
      properties: {
        macro_id: { type: 'string' },
        meso_id: { type: 'string' },
        micro_id: { type: 'string' },
        day_id: { type: 'string' },
        session_id: { type: 'string' },
        patch: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            type: {
              type: 'string',
              description: 'p.ej. "endurance", "intervals", "recovery"',
            },
            duration_min: { type: 'integer', minimum: 0, maximum: 600 },
            intensity: {
              type: 'string',
              enum: ['low', 'moderate', 'high', 'maximal'],
            },
            description: { type: 'string' },
          },
        },
        requires_confirmation: { type: 'boolean' },
      },
      required: ['macro_id', 'meso_id', 'micro_id', 'day_id', 'session_id', 'patch'],
    },
    executesOn: 'frontend',
  },
  {
    name: 'planning.add_session',
    description:
      'Añade una nueva sesión a un día concreto del plan. Requiere los ids de día (de planning.get_state). Opcionalmente define nombre, tipo, duración e intensidad; si se omiten, se crea una sesión por defecto. SIEMPRE requiere confirmación del usuario.',
    inputSchema: {
      type: 'object',
      properties: {
        macro_id: { type: 'string' },
        meso_id: { type: 'string' },
        micro_id: { type: 'string' },
        day_id: { type: 'string' },
        session: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            type: { type: 'string' },
            duration_min: { type: 'integer', minimum: 0, maximum: 600 },
            intensity: {
              type: 'string',
              enum: ['low', 'moderate', 'high', 'maximal'],
            },
            description: { type: 'string' },
          },
        },
        requires_confirmation: { type: 'boolean' },
      },
      required: ['macro_id', 'meso_id', 'micro_id', 'day_id'],
    },
    executesOn: 'frontend',
  },
  {
    name: 'planning.remove_session',
    description:
      'Elimina una sesión existente del plan. Requiere los ids exactos de planning.get_state. SIEMPRE requiere confirmación del usuario antes de aplicarse.',
    inputSchema: {
      type: 'object',
      properties: {
        macro_id: { type: 'string' },
        meso_id: { type: 'string' },
        micro_id: { type: 'string' },
        day_id: { type: 'string' },
        session_id: { type: 'string' },
        requires_confirmation: { type: 'boolean' },
      },
      required: ['macro_id', 'meso_id', 'micro_id', 'day_id', 'session_id'],
    },
    executesOn: 'frontend',
  },
];

const NAVIGATION_TOOLS: SikuToolDefinition[] = [
  {
    name: 'nav.navigate',
    description: 'Navega a otra ruta de la app. Acción inmediata, sin confirmación.',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
    executesOn: 'frontend',
  },
  {
    name: 'nav.open_modal',
    description: 'Abre un modal genérico de confirmación o información.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['confirm_mutation', 'session_diff', 'info'],
        },
        title: { type: 'string' },
        body: { type: 'string' },
        cta_confirm: { type: 'string' },
        cta_cancel: { type: 'string' },
      },
      required: ['type', 'title', 'body'],
    },
    executesOn: 'frontend',
  },
];

// ─── S4 Monitoring Reader (SIKU_SPEC.md §7.3) ────────────────────────────────
//
// Superficie `monitoring_reader`: chat de Q&A sobre la forma/fatiga del atleta. Su tool
// de lectura vive en TOOLS_BY_SURFACE (siempre ofrecido → el Q&A es fiable aun sin BD:
// el handler devuelve un marcador honesto "sin datos"), a diferencia de athlete.get_load
// de S1 que se inyecta lazy solo con `sikuData`. Lee la MISMA carga propia (athlete_load)
// reutilizando handleAthleteGetLoad (agentic-loop.ts) — no duplica la query. NO le pide
// nada a Pedro (dominio propio, excepción v1.3).
//
// `monitoring.get_recent_sessions` queda FUERA a propósito: athlete_load guarda solo el
// snapshot latest-por-día con UNA `last_session`, no una serie de sesiones — implementarlo
// sería inventar un histórico que no existe. Entra cuando haya ingesta/endpoint de serie
// real (SIKU_SPEC.md §7.3, pendiente de dato histórico).
const MONITORING_TOOLS: SikuToolDefinition[] = [
  {
    name: 'monitoring.get_load_metrics',
    description:
      'Lee la forma/fatiga ACTUAL del atleta autenticado: TSB (forma), CTL (fondo), ATL (fatiga), ramp rate, volumen de los últimos 7 días (sesiones y TSS) y su última sesión completada. Úsalo para responder cualquier pregunta sobre su estado de carga. Si no hay datos, lo indica y debes decirlo con honestidad — no inventes cifras.',
    inputSchema: { type: 'object', properties: {} },
    executesOn: 'server',
  },
];

const TOOLS_BY_SURFACE: Record<SikuSurface, SikuToolDefinition[]> = {
  session_generator: [...SESSION_GENERATOR_TOOLS, ...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
  // S3 (Phase 4) — muta el store de temporadas vía tools frontend (SIKU_SPEC.md §7.2).
  plan_mutator: [...PLAN_MUTATOR_TOOLS, ...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
  // S4 (Phase 5) — lectura de forma/fatiga sobre athlete_load (SIKU_SPEC.md §7.3).
  monitoring_reader: [...MONITORING_TOOLS, ...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
  // S2 no pasa por el agentic loop: su único tool (daily.recommend) se registra ad hoc
  // en la ronda de daily-recommender.ts — read+suggest, sin mutaciones (§12.5.4).
  daily_recommender: [],
};

export function getToolsForSurface(surface: SikuSurface): SikuToolDefinition[] {
  return TOOLS_BY_SURFACE[surface];
}

/** Anthropic SDK expects `input_schema`, not `inputSchema` — this adapts our internal shape at the call boundary. */
export function toAnthropicToolParam(tool: SikuToolDefinition): {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
} {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: tool.inputSchema,
  };
}

// ─── OpenAI-compatible function calling (Nivel 1 — SIKU_LEARNING_SPEC.md §6.3) ──────
//
// La API de OpenAI (y los servidores compatibles: Groq/Together/DeepInfra/vLLM) exige
// nombres de función `^[a-zA-Z0-9_-]+$` — nuestros tools llevan punto (`session.generate`).
// Mapeo determinista y reversible: `.` ↔ `__`. Es lossless porque ningún tool del
// registry usa `__` en su nombre (los guiones bajos simples como `apply_blocks` no
// colisionan); si algún día se registra un tool con `__`, este mapeo debe revisarse.

export function toOpenAiFunctionName(name: string): string {
  return name.replace(/\./g, '__');
}

export function fromOpenAiFunctionName(name: string): string {
  return name.replace(/__/g, '.');
}

/**
 * Equivalente OpenAI de toAnthropicToolParam: mismo JSON Schema del registry (los
 * schemas GUÍAN al modelo; la validación estricta sigue siendo Zod en agentic-loop.ts),
 * envuelto en el shape `function` de chat.completions. Sin `strict: true` a propósito —
 * no todos los servidores compatibles (vLLM, Groq) lo soportan.
 */
export function toOpenAiToolParam(tool: SikuToolDefinition): {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
} {
  return {
    type: 'function',
    function: {
      name: toOpenAiFunctionName(tool.name),
      description: tool.description,
      parameters: tool.inputSchema,
    },
  };
}
