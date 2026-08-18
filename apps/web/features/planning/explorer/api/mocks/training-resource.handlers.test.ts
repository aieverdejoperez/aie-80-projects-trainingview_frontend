import { describe, expect, it } from 'vitest';
import {
  isTrainingRequestAuthenticated,
  paginateTrainingResourceItems,
  selectTrainingResourceItems,
  trainingResourceNotFoundResponse,
} from './training-resource.handlers';

describe('training resource MSW semantics', () => {
  const items = [
    {
      id: 'own',
      access_mode: 'owner',
      owner_user_id: '11111111-1111-4111-8111-111111111111',
    },
    {
      id: 'own',
      access_mode: 'public',
      owner_user_id: '11111111-1111-4111-8111-111111111111',
    },
    {
      id: 'public',
      access_mode: 'public',
      owner_user_id: '22222222-2222-4222-8222-222222222222',
    },
    {
      id: 'private-other',
      access_mode: 'owner',
      owner_user_id: '22222222-2222-4222-8222-222222222222',
    },
  ];

  it('applies own, public and all visibility semantics', () => {
    expect(selectTrainingResourceItems(items, 'own')).toEqual([items[0]]);
    expect(selectTrainingResourceItems(items, 'public')).toEqual([items[2]]);
    expect(selectTrainingResourceItems(items, 'all')).toEqual([items[0], items[2]]);
  });
  it('restricts owner filters and keeps own/public duplicates once', () => {
    expect(
      selectTrainingResourceItems(items, 'all', '22222222-2222-4222-8222-222222222222'),
    ).toEqual([
      {
        id: 'public',
        access_mode: 'public',
        owner_user_id: '22222222-2222-4222-8222-222222222222',
      },
    ]);
    expect(
      selectTrainingResourceItems(items, 'all', '11111111-1111-4111-8111-111111111111'),
    ).toEqual([
      {
        id: 'own',
        access_mode: 'owner',
        owner_user_id: '11111111-1111-4111-8111-111111111111',
      },
    ]);
  });

  it('paginates with a cursor without repeating pages', () => {
    const first = paginateTrainingResourceItems([{ id: 'one' }, { id: 'two' }]);
    const second = paginateTrainingResourceItems([{ id: 'one' }, { id: 'two' }], first.next_cursor);
    expect(first).toEqual({ items: [{ id: 'one' }], next_cursor: 'page-2' });
    expect(second).toEqual({ items: [{ id: 'two' }], next_cursor: null });
  });

  it('does not repeat items when equal dates span cursor pages', () => {
    const sameDate = [
      { id: 'one', start_at_utc: '2026-07-29T07:00:00Z' },
      { id: 'two', start_at_utc: '2026-07-29T07:00:00Z' },
    ];
    const first = paginateTrainingResourceItems(sameDate);
    const second = paginateTrainingResourceItems(sameDate, first.next_cursor);
    expect(first.items.map((item) => (item as { id: string }).id)).toEqual(['one']);
    expect(second.items.map((item) => (item as { id: string }).id)).toEqual(['two']);
  });
  it('requires an authenticated request for training resources', () => {
    expect(isTrainingRequestAuthenticated(new Request('https://example.test'))).toBe(false);
    expect(
      isTrainingRequestAuthenticated(
        new Request('https://example.test', {
          headers: { Authorization: 'Bearer test' },
        }),
      ),
    ).toBe(true);
    expect(
      isTrainingRequestAuthenticated(
        new Request('https://example.test', {
          headers: { Cookie: 'tv_session=true' },
        }),
      ),
    ).toBe(true);
  });

  it.each(['season', 'planification', 'activity'])(
    'uses the uniform 404 payload for %s',
    async () => {
      const response = trainingResourceNotFoundResponse();
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toEqual({
        error_code: 'resource_not_found',
        error_message: 'Resource not found.',
      });
    },
  );
});
