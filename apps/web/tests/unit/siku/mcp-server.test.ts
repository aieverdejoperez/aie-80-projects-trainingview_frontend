// @vitest-environment node
//
// S5 MCP Server (SIKU_SPEC.md §13). Cubre la lógica PURA del endpoint (el route handler
// solo añade transporte): sobre JSON-RPC 2.0, auth service-to-service fail-closed,
// catálogo/dispatch de tools y la interpretación de carga. Los módulos viven en
// apps/siku-service; se importan por ruta relativa (misma convención que el resto del
// motor testeado desde apps/web).

import type { AthleteLoad } from '@tv/siku/schemas';
import { describe, expect, it, vi } from 'vitest';
import { checkMcpAuth } from '../../../../siku-service/app/api/siku/mcp/auth';
import { buildLoadSummary } from '../../../../siku-service/app/api/siku/mcp/load-summary';
import {
  JSON_RPC_ERRORS,
  MCP_TOOL_NAMES,
  type McpToolHandlers,
  dispatchMcp,
  parseJsonRpcRequest,
} from '../../../../siku-service/app/api/siku/mcp/protocol';

function fakeHandlers(overrides: Partial<McpToolHandlers> = {}): McpToolHandlers {
  return {
    siku_daily_recommendation: vi.fn(async () => ({ ok: 'daily' })),
    siku_session_generate: vi.fn(async () => ({ blocks: [] })),
    siku_athlete_load_summary: vi.fn(async () => ({ ok: 'load' })),
    ...overrides,
  };
}

const rpc = (method: string, params?: unknown, id: string | number = 1) => ({
  jsonrpc: '2.0' as const,
  id,
  method,
  params,
});

describe('MCP · auth service-to-service (fail-closed)', () => {
  it('sin SIKU_MCP_SECRET → 501 (deshabilitado)', () => {
    expect(checkMcpAuth('Bearer whatever', undefined)).toEqual({
      ok: false,
      status: 501,
      message: expect.any(String),
    });
  });

  it('bearer que no coincide → 401', () => {
    const r = checkMcpAuth('Bearer nope', 'the-secret');
    expect(r).toMatchObject({ ok: false, status: 401 });
  });

  it('header ausente → 401', () => {
    expect(checkMcpAuth(null, 'the-secret')).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('bearer correcto → ok', () => {
    expect(checkMcpAuth('Bearer the-secret', 'the-secret')).toEqual({
      ok: true,
    });
  });
});

describe('MCP · sobre JSON-RPC 2.0', () => {
  it('rechaza jsonrpc distinto de 2.0', () => {
    const r = parseJsonRpcRequest({
      jsonrpc: '1.0',
      method: 'tools/list',
      id: 1,
    });
    expect(r.ok).toBe(false);
  });

  it('rechaza method no-string', () => {
    const r = parseJsonRpcRequest({ jsonrpc: '2.0', id: 1 });
    expect(r.ok).toBe(false);
  });

  it('acepta un request válido y normaliza id ausente a null', () => {
    const r = parseJsonRpcRequest({ jsonrpc: '2.0', method: 'tools/list' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.request.id).toBeNull();
  });
});

describe('MCP · dispatch', () => {
  it('tools/list devuelve los 3 tools de §13.3', async () => {
    const res = await dispatchMcp(rpc('tools/list'), fakeHandlers());
    const tools = (res.result as { tools: Array<{ name: string }> }).tools;
    expect(tools.map((t) => t.name).sort()).toEqual([...MCP_TOOL_NAMES].sort());
  });

  it('método RPC inexistente → -32601', async () => {
    const res = await dispatchMcp(rpc('foo/bar'), fakeHandlers());
    expect(res.error?.code).toBe(JSON_RPC_ERRORS.METHOD_NOT_FOUND);
  });

  it('tools/call de tool desconocida → -32602', async () => {
    const res = await dispatchMcp(
      rpc('tools/call', { name: 'nope', arguments: {} }),
      fakeHandlers(),
    );
    expect(res.error?.code).toBe(JSON_RPC_ERRORS.INVALID_PARAMS);
  });

  it('tools/call con argumentos inválidos → -32602', async () => {
    const res = await dispatchMcp(
      rpc('tools/call', { name: 'siku_athlete_load_summary', arguments: {} }),
      fakeHandlers(),
    );
    expect(res.error?.code).toBe(JSON_RPC_ERRORS.INVALID_PARAMS);
  });

  it('tools/call válido invoca el handler y envuelve el resultado en content', async () => {
    const handler = vi.fn(async () => ({ available: false }));
    const res = await dispatchMcp(
      rpc('tools/call', {
        name: 'siku_athlete_load_summary',
        arguments: { user_id: 'u1' },
      }),
      fakeHandlers({ siku_athlete_load_summary: handler }),
    );
    expect(handler).toHaveBeenCalledWith({ user_id: 'u1' });
    expect(res.result).toEqual({ content: { available: false } });
  });
});

describe('MCP · buildLoadSummary', () => {
  it('sin datos → available:false', () => {
    expect(buildLoadSummary(null)).toMatchObject({ available: false });
  });

  it('TSB positivo → fresco', () => {
    const load = {
      tsb: 12,
      ctl: 50,
      atl: 38,
      ramp_rate: 3,
      sessions_7d: 5,
      tss_7d: 300,
      last_session: null,
    } as AthleteLoad;
    expect(buildLoadSummary(load)).toMatchObject({
      available: true,
      form_state: 'fresco',
    });
  });

  it('TSB muy negativo → muy_fatigado', () => {
    const load = {
      tsb: -35,
      ctl: 70,
      atl: 105,
      ramp_rate: 9,
      sessions_7d: 8,
      tss_7d: 700,
      last_session: null,
    } as AthleteLoad;
    expect(buildLoadSummary(load)).toMatchObject({
      available: true,
      form_state: 'muy_fatigado',
    });
  });
});
