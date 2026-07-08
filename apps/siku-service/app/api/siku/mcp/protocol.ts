// JSON-RPC 2.0 protocol + MCP tool catalogue for S5 (SIKU_SPEC.md §13).
// PURE + sin dependencias de Next/engine — testeable en aislamiento. El route.ts
// (route handler) aporta auth, rate-limit y los handlers reales de cada tool; aquí solo
// vive el sobre JSON-RPC, el catálogo de tools (§13.3), la validación Zod de argumentos
// y el despacho method→handler.

import { z } from 'zod';

// ─── JSON-RPC 2.0 ────────────────────────────────────────────────────────────

export const JSON_RPC_ERRORS = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
} as const;

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: string | number | null;
  method: string;
  params?: unknown;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: JsonRpcError;
}

export function jsonRpcResult(id: JsonRpcRequest['id'], result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result };
}

export function jsonRpcError(
  id: JsonRpcRequest['id'],
  code: number,
  message: string,
  data?: unknown,
): JsonRpcResponse {
  return {
    jsonrpc: '2.0',
    id,
    error: data === undefined ? { code, message } : { code, message, data },
  };
}

/** Valida el sobre JSON-RPC 2.0. `id` ausente se normaliza a null (notificación). */
export function parseJsonRpcRequest(
  raw: unknown,
): { ok: true; request: JsonRpcRequest } | { ok: false; error: JsonRpcError } {
  if (typeof raw !== 'object' || raw === null) {
    return {
      ok: false,
      error: {
        code: JSON_RPC_ERRORS.INVALID_REQUEST,
        message: 'Request no es un objeto',
      },
    };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.jsonrpc !== '2.0') {
    return {
      ok: false,
      error: {
        code: JSON_RPC_ERRORS.INVALID_REQUEST,
        message: 'jsonrpc debe ser "2.0"',
      },
    };
  }
  if (typeof obj.method !== 'string') {
    return {
      ok: false,
      error: {
        code: JSON_RPC_ERRORS.INVALID_REQUEST,
        message: 'method debe ser string',
      },
    };
  }
  const id =
    obj.id === undefined || obj.id === null
      ? null
      : typeof obj.id === 'string' || typeof obj.id === 'number'
        ? obj.id
        : null;
  return {
    ok: true,
    request: { jsonrpc: '2.0', id, method: obj.method, params: obj.params },
  };
}

// ─── Catálogo de tools MCP (SIKU_SPEC.md §13.3) ──────────────────────────────

export const McpToolSchemas = {
  siku_daily_recommendation: z.object({ user_id: z.string().min(1) }),
  siku_session_generate: z.object({
    prompt: z.string().min(1).max(10_000),
    sport: z.string().max(40).optional(),
    pool_length_m: z.union([z.literal(25), z.literal(50), z.literal(100)]).optional(),
  }),
  siku_athlete_load_summary: z.object({
    user_id: z.string().min(1),
    days_back: z.number().int().min(1).max(365).optional(),
  }),
} as const;

export type McpToolName = keyof typeof McpToolSchemas;

/** Lista devuelta por `tools/list` — el JSON Schema GUÍA al llamante (§13.3). */
export const MCP_TOOLS = [
  {
    name: 'siku_daily_recommendation',
    description: "Get today's training recommendation for a user",
    inputSchema: {
      type: 'object',
      properties: { user_id: { type: 'string' } },
      required: ['user_id'],
    },
  },
  {
    name: 'siku_session_generate',
    description: 'Generate a session IR (training session blocks) from natural language',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        sport: { type: 'string' },
        pool_length_m: { type: 'integer', enum: [25, 50, 100] },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'siku_athlete_load_summary',
    description: 'Get current CTL/ATL/TSB and interpretation for a user',
    inputSchema: {
      type: 'object',
      properties: {
        user_id: { type: 'string' },
        days_back: { type: 'number', default: 60 },
      },
      required: ['user_id'],
    },
  },
] as const;

export const MCP_TOOL_NAMES = MCP_TOOLS.map((t) => t.name) as McpToolName[];

// ─── Despacho method → handler ───────────────────────────────────────────────

/** Error que un handler de tool lanza cuando falta configuración (sin key/BD). */
export class McpToolUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'McpToolUnavailableError';
  }
}

export type McpToolHandlers = {
  [K in McpToolName]: (args: z.infer<(typeof McpToolSchemas)[K]>) => Promise<unknown>;
};

/**
 * Despacha una request JSON-RPC ya validada contra los handlers de tools. PURO respecto
 * a auth/rate-limit (los resuelve el route): aquí solo method routing + validación de
 * argumentos + envoltura del resultado/errores JSON-RPC.
 */
export async function dispatchMcp(
  request: JsonRpcRequest,
  handlers: McpToolHandlers,
): Promise<JsonRpcResponse> {
  if (request.method === 'tools/list') {
    return jsonRpcResult(request.id, { tools: MCP_TOOLS });
  }

  if (request.method === 'tools/call') {
    const params = (request.params ?? {}) as {
      name?: unknown;
      arguments?: unknown;
    };
    const name = params.name;
    if (typeof name !== 'string' || !MCP_TOOL_NAMES.includes(name as McpToolName)) {
      return jsonRpcError(
        request.id,
        JSON_RPC_ERRORS.INVALID_PARAMS,
        `Tool desconocida: ${String(name)}`,
      );
    }
    const toolName = name as McpToolName;
    const parsed = McpToolSchemas[toolName].safeParse(params.arguments ?? {});
    if (!parsed.success) {
      return jsonRpcError(
        request.id,
        JSON_RPC_ERRORS.INVALID_PARAMS,
        'Argumentos inválidos',
        parsed.error.issues,
      );
    }
    try {
      // El cast es seguro: toolName indexa handlers y McpToolSchemas en paralelo.
      const handler = handlers[toolName] as (args: unknown) => Promise<unknown>;
      const result = await handler(parsed.data);
      return jsonRpcResult(request.id, { content: result });
    } catch (err) {
      if (err instanceof McpToolUnavailableError) {
        // Config ausente (sin ANTHROPIC_API_KEY / sin BD): honesto, no un 200 fingido.
        return jsonRpcError(request.id, JSON_RPC_ERRORS.INTERNAL_ERROR, err.message);
      }
      console.error('[siku] mcp: handler falló —', request.method, err);
      return jsonRpcError(
        request.id,
        JSON_RPC_ERRORS.INTERNAL_ERROR,
        'Error interno ejecutando la tool',
      );
    }
  }

  return jsonRpcError(
    request.id,
    JSON_RPC_ERRORS.METHOD_NOT_FOUND,
    `Método no soportado: ${request.method}`,
  );
}
