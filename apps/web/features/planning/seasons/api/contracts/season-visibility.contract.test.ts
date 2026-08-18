import { describe, expect, it } from 'vitest';
import {
  SeasonVisibilityResponseSchema,
  SetSeasonVisibilityRequestSchema,
} from './season-visibility.contract';

describe('season visibility contracts', () => {
  it('maps the snake_case response to the client model', () => {
    expect(
      SeasonVisibilityResponseSchema.parse({
        season_id: 'season-1',
        is_public: true,
      }),
    ).toEqual({ seasonId: 'season-1', isPublic: true });
  });

  it('rejects responses with missing or extra fields', () => {
    expect(() => SeasonVisibilityResponseSchema.parse({ season_id: 'season-1' })).toThrow();
    expect(() =>
      SeasonVisibilityResponseSchema.parse({
        season_id: 'season-1',
        is_public: false,
        owner_user_id: 'user-1',
      }),
    ).toThrow();
  });

  it('accepts only the public flag in the update payload', () => {
    expect(SetSeasonVisibilityRequestSchema.parse({ is_public: false })).toEqual({
      is_public: false,
    });
    expect(() => SetSeasonVisibilityRequestSchema.parse({ is_public: 'true' })).toThrow();
    expect(() =>
      SetSeasonVisibilityRequestSchema.parse({
        is_public: true,
        owner_user_id: 'user-1',
      }),
    ).toThrow();
  });
});
