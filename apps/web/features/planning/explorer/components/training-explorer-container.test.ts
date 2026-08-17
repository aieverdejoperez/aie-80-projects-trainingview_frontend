import { describe, expect, it } from 'vitest';
import { buildTrainingDetailUrl } from './training-explorer-container';

describe('training explorer detail navigation', () => {
  it('preserves resource, scope and owner filters when opening a detail', () => {
    const params = new URLSearchParams({
      resource: 'planification',
      scope: 'all',
      owner_user_id: '22222222-2222-4222-8222-222222222222',
    });

    expect(
      buildTrainingDetailUrl('/training/planifications/[planificationId]', 'plan-1', params),
    ).toBe(
      '/training/planifications/plan-1?resource=planification&scope=all&owner_user_id=22222222-2222-4222-8222-222222222222',
    );
  });
});
