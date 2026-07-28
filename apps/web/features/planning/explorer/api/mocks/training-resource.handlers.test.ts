import { describe, expect, it } from 'vitest';
import {
  paginateTrainingResourceItems,
  selectTrainingResourceItems,
} from './training-resource.handlers';

describe('training resource MSW semantics', () => {
  const items = [
    { id: 'own', access_mode: 'owner', owner_user_id: '11111111-1111-4111-8111-111111111111' },
    { id: 'own', access_mode: 'public', owner_user_id: '11111111-1111-4111-8111-111111111111' },
    { id: 'public', access_mode: 'public', owner_user_id: '22222222-2222-4222-8222-222222222222' },
    {
      id: 'private-other',
      access_mode: 'owner',
      owner_user_id: '22222222-2222-4222-8222-222222222222',
    },
  ];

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
      { id: 'own', access_mode: 'owner', owner_user_id: '11111111-1111-4111-8111-111111111111' },
    ]);
  });

  it('paginates with a cursor without repeating pages', () => {
    const first = paginateTrainingResourceItems([{ id: 'one' }, { id: 'two' }]);
    const second = paginateTrainingResourceItems([{ id: 'one' }, { id: 'two' }], first.next_cursor);
    expect(first).toEqual({ items: [{ id: 'one' }], next_cursor: 'page-2' });
    expect(second).toEqual({ items: [{ id: 'two' }], next_cursor: null });
  });
});
