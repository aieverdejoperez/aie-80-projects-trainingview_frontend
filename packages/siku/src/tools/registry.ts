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
    style: { type: 'string', description: '"Crol", "Esp+PB" — omit if Crol simple (default)' },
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
    kind: { type: 'string', enum: ['warmup', 'mainset', 'block', 'cooldown', 'rest', 'notes'] },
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
          enum: ['inicio', 'calendario', 'temporadas', 'sesiones', 'zonas', 'ajustes', 'onboarding'],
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
        type: { type: 'string', enum: ['confirm_mutation', 'session_diff', 'info'] },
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

const TOOLS_BY_SURFACE: Record<SikuSurface, SikuToolDefinition[]> = {
  session_generator: [...SESSION_GENERATOR_TOOLS, ...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
  // S3/S4 tool sets land in their own phases (SIKU_SPEC.md §14 Phase 4/5).
  plan_mutator: [...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
  monitoring_reader: [...PLATFORM_TOOLS, ...NAVIGATION_TOOLS],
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
  return { name: tool.name, description: tool.description, input_schema: tool.inputSchema };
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
  function: { name: string; description: string; parameters: Record<string, unknown> };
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
