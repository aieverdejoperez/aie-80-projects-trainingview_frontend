// Emisor + mapper de la ingesta de carga a SIKU (features/home/api/siku-load.ts).
// Valida el mapeo honesto dashboard → AthleteLoad y que el POST a
// /api/siku/ingest/load usa la URL/headers correctos y jamás lanza (fire-and-forget).

import type { HomeStat, HomeTrainingLoad } from '@/features/home/api/contracts/dashboard.contract';
import { deriveAthleteLoad, sendSikuLoad } from '@/features/home/api/siku-load';
import type { AthleteLoad } from '@tv/siku/schemas';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/session', () => ({
  getAccessToken: vi.fn(() => 'test-token'),
}));

function makeTrainingLoad(overrides: Partial<HomeTrainingLoad> = {}): HomeTrainingLoad {
  return {
    rangeLabel: '6 semanas',
    ctl: [58, 62, 65, 70, 74, 78, 82],
    atl: [50, 55, 52, 60, 58, 66, 64],
    forma: '82',
    fatiga: '64',
    estado: '+18',
    estadoTag: 'óptimo',
    ...overrides,
  };
}

const STATS: HomeStat[] = [
  {
    key: 'sessions_week',
    label: 'Sesiones',
    value: '4/6',
    delta: '+1',
    deltaTone: 'up',
  },
  {
    key: 'load_tss',
    label: 'Carga (TSS)',
    value: '420',
    delta: '+8%',
    deltaTone: 'up',
  },
];

describe('deriveAthleteLoad', () => {
  it('mapea último de ctl/atl y parsea estado "+18" → tsb 18', () => {
    const load = deriveAthleteLoad(makeTrainingLoad(), STATS);
    expect(load.ctl).toBe(82);
    expect(load.atl).toBe(64);
    expect(load.tsb).toBe(18);
  });

  it('parsea estado negativo "-5" → tsb -5', () => {
    const load = deriveAthleteLoad(makeTrainingLoad({ estado: '-5' }));
    expect(load.tsb).toBe(-5);
  });

  it('estado vacío/no numérico → tsb derivado de ctl − atl', () => {
    const load = deriveAthleteLoad(makeTrainingLoad({ estado: '' }));
    // ctl 82 − atl 64 = 18
    expect(load.tsb).toBe(18);
  });

  it('series vacías → ctl/atl null y tsb null (sin estado parseable ni fallback)', () => {
    const load = deriveAthleteLoad(makeTrainingLoad({ ctl: [], atl: [], estado: '—' }));
    expect(load.ctl).toBeNull();
    expect(load.atl).toBeNull();
    expect(load.tsb).toBeNull();
  });

  it('deriva sessions_7d/tss_7d de los stat cards conocidos', () => {
    const load = deriveAthleteLoad(makeTrainingLoad(), STATS);
    expect(load.sessions_7d).toBe(4);
    expect(load.tss_7d).toBe(420);
  });

  it('sin stats → sessions_7d/tss_7d null (no se inventan)', () => {
    const load = deriveAthleteLoad(makeTrainingLoad());
    expect(load.sessions_7d).toBeNull();
    expect(load.tss_7d).toBeNull();
  });

  it('ramp_rate y last_session siempre null (el dashboard no los expone)', () => {
    const load = deriveAthleteLoad(makeTrainingLoad(), STATS);
    expect(load.ramp_rate).toBeNull();
    expect(load.last_session).toBeNull();
  });
});

describe('sendSikuLoad', () => {
  beforeEach(() => {
    vi.spyOn(global, 'fetch').mockResolvedValue(new Response(null, { status: 202 }));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hace POST a /api/siku/ingest/load con Bearer y body válido', () => {
    const load = deriveAthleteLoad(makeTrainingLoad(), STATS);
    expect(() => sendSikuLoad(load)).not.toThrow();

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const call = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const [url, init] = call as [string, RequestInit];
    expect(String(url)).toContain('/api/siku/ingest/load');
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(init?.keepalive).toBe(true);
    expect(JSON.parse(init?.body as string)).toMatchObject({
      ctl: 82,
      atl: 64,
      tsb: 18,
    });
  });

  it('NO envía un snapshot todo-null (el refine lo rechaza) y avisa', () => {
    const empty: AthleteLoad = {
      tsb: null,
      ctl: null,
      atl: null,
      ramp_rate: null,
      sessions_7d: null,
      tss_7d: null,
      last_session: null,
    };
    sendSikuLoad(empty);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalled();
  });

  it('no lanza aunque el fetch falle (fire-and-forget)', () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('network down'));
    const load = deriveAthleteLoad(makeTrainingLoad(), STATS);
    expect(() => sendSikuLoad(load)).not.toThrow();
  });
});
