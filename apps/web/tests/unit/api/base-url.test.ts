import { BFF_BASE_PATH, getApiBaseUrl, getApiTransport } from '@/lib/api/base-url';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('base-url transport toggle', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('default transport es direct', () => {
    vi.stubEnv('NEXT_PUBLIC_API_TRANSPORT', '');
    expect(getApiTransport()).toBe('direct');
  });

  it('direct devuelve la URL pública configurada', () => {
    vi.stubEnv('NEXT_PUBLIC_API_TRANSPORT', 'direct');
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.trainingview.es/api/v1');
    expect(getApiBaseUrl()).toBe('https://api.trainingview.es/api/v1');
  });

  it('proxy devuelve el path BFF same-origin con prefijo /api/v1 preservado', () => {
    vi.stubEnv('NEXT_PUBLIC_API_TRANSPORT', 'proxy');
    expect(getApiTransport()).toBe('proxy');
    expect(getApiBaseUrl()).toBe(BFF_BASE_PATH);
    expect(getApiBaseUrl()).toBe('/bff/api/v1');
  });

  it('proxy ignora NEXT_PUBLIC_API_BASE_URL (la API no se expone)', () => {
    vi.stubEnv('NEXT_PUBLIC_API_TRANSPORT', 'proxy');
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.trainingview.es/api/v1');
    expect(getApiBaseUrl()).toBe('/bff/api/v1');
  });

  it('valor desconocido cae a direct (fail-safe)', () => {
    vi.stubEnv('NEXT_PUBLIC_API_TRANSPORT', 'garbage');
    expect(getApiTransport()).toBe('direct');
  });
});
