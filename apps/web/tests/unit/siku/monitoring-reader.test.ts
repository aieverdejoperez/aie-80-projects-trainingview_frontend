// @vitest-environment node
//
// S4 Monitoring Reader (SIKU_SPEC.md §7.3). Guardas del wiring de la superficie:
// (1) monitoring_reader expone monitoring.get_load_metrics (server tool, sin input) +
//     platform.info + navegación, sin filtrar tools de otras superficies (S1/S3);
// (2) el data-path (handleAthleteGetLoad) ya lo cubre athlete-get-load-tool.test.ts — S4
//     lo reutiliza, no lo duplica.

import { getToolsForSurface } from '@tv/siku/tools';
import { describe, expect, it } from 'vitest';

describe('registry · superficie monitoring_reader', () => {
  const tools = getToolsForSurface('monitoring_reader');
  const names = tools.map((t) => t.name);

  it('expone monitoring.get_load_metrics como server tool sin parámetros', () => {
    const tool = tools.find((t) => t.name === 'monitoring.get_load_metrics');
    expect(tool).toBeDefined();
    expect(tool?.executesOn).toBe('server');
    expect(tool?.inputSchema).toMatchObject({ type: 'object' });
    expect(tool?.inputSchema?.properties ?? {}).toEqual({});
  });

  it('mantiene platform.info y navegación transversales', () => {
    expect(names).toContain('platform.info');
    expect(names).toContain('nav.navigate');
  });

  it('no filtra tools de S1 (session.*) ni de S3 (planning.*)', () => {
    expect(names.some((n) => n.startsWith('session.'))).toBe(false);
    expect(names.some((n) => n.startsWith('planning.'))).toBe(false);
  });
});
