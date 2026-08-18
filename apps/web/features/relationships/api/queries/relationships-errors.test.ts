import { normalizeApiError } from '@/lib/api/api-error';
import { describe, expect, it } from 'vitest';
describe('relationship API errors', () => {
  it('exposes the conflict code and message to the UI', async () => {
    const error = await normalizeApiError({
      response: new Response(
        JSON.stringify({
          errorCode: 'relation_already_exists',
          errorMessage: 'Ya existe una relación.',
        }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    });
    expect(error.code).toBe('relation_already_exists');
    expect(error.status).toBe(409);
    expect(error.message).toBe('Ya existe una relación.');
  });
});
