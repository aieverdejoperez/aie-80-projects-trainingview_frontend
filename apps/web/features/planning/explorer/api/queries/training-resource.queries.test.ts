import { describe, expect, it } from 'vitest';
import { shouldRetryTrainingQuery } from './training-resource.queries';

describe('training query retry policy', () => {
  it.each([400, 401, 404, 409])('does not retry permanent status %s', (status) => {
    expect(shouldRetryTrainingQuery(0, { status })).toBe(false);
  });

  it('allows a bounded retry for transient errors', () => {
    expect(shouldRetryTrainingQuery(0, { status: 500 })).toBe(true);
    expect(shouldRetryTrainingQuery(2, { status: 500 })).toBe(false);
  });
});
