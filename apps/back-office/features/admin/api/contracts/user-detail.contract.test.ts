import { apiClient } from '@shared/api';
import { describe, expect, it, vi } from 'vitest';
import {
  PushPermissionResponseViewSchema,
  PushSubscriptionViewSchema,
  fetchAdminUserPushPermissionResponses,
  fetchAdminUserPushSubscriptions,
} from './user-detail.contract';

vi.mock('@shared/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('user-detail contract', () => {
  describe('PushSubscriptionViewSchema', () => {
    it('parses valid push subscription DTO', () => {
      const parsed = PushSubscriptionViewSchema.parse({
        endpoint: 'https://fcm.googleapis.com/fcm/send/12345',
        createdAt: '2026-08-18T12:00:00Z',
      });
      expect(parsed.endpoint).toBe('https://fcm.googleapis.com/fcm/send/12345');
      expect(parsed.createdAt).toBe('2026-08-18T12:00:00Z');
    });

    it('tolerates missing or nullish fields with fallback defaults', () => {
      const parsed = PushSubscriptionViewSchema.parse({});
      expect(parsed.endpoint).toBe('');
      expect(typeof parsed.createdAt).toBe('string');
    });
  });

  describe('PushPermissionResponseViewSchema', () => {
    it('parses valid push permission response DTO', () => {
      const parsed = PushPermissionResponseViewSchema.parse({
        id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        deviceId: 'device-abc-123',
        permission: 'granted',
        respondedAt: '2026-08-18T12:00:00Z',
        userAgent: 'Mozilla/5.0 Chrome/120',
      });
      expect(parsed.id).toBe('9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d');
      expect(parsed.deviceId).toBe('device-abc-123');
      expect(parsed.permission).toBe('granted');
      expect(parsed.respondedAt).toBe('2026-08-18T12:00:00Z');
      expect(parsed.userAgent).toBe('Mozilla/5.0 Chrome/120');
    });

    it('tolerates non-uuid or missing id and nullish fields with safe fallbacks', () => {
      const parsed = PushPermissionResponseViewSchema.parse({
        deviceId: null,
        permission: null,
        respondedAt: null,
      });
      expect(typeof parsed.id).toBe('string');
      expect(parsed.deviceId).toBe('');
      expect(parsed.permission).toBe('default');
      expect(typeof parsed.respondedAt).toBe('string');
    });
  });

  describe('fetchAdminUserPushSubscriptions', () => {
    it('returns empty array when endpoint returns 404', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: async () => ({}),
      } as unknown as Response);

      const result = await fetchAdminUserPushSubscriptions('user-1');
      expect(result).toEqual([]);
    });

    it('parses array response properly', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => [
          {
            endpoint: 'https://example.com/push/1',
            createdAt: '2026-08-18T10:00:00Z',
          },
        ],
      } as unknown as Response);

      const result = await fetchAdminUserPushSubscriptions('user-1');
      expect(result).toHaveLength(1);
      expect(result[0]?.endpoint).toBe('https://example.com/push/1');
    });
  });

  describe('fetchAdminUserPushPermissionResponses', () => {
    it('returns empty array when endpoint returns 404', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        status: 404,
        ok: false,
        json: async () => ({}),
      } as unknown as Response);

      const result = await fetchAdminUserPushPermissionResponses('user-1');
      expect(result).toEqual([]);
    });

    it('parses responses properly when 200 OK', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => [
          {
            id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
            deviceId: 'dev-1',
            permission: 'granted',
            respondedAt: '2026-08-18T10:00:00Z',
            userAgent: 'Mozilla/5.0',
          },
        ],
      } as unknown as Response);

      const result = await fetchAdminUserPushPermissionResponses('user-1');
      expect(result).toHaveLength(1);
      expect(result[0]?.deviceId).toBe('dev-1');
      expect(result[0]?.permission).toBe('granted');
    });
  });
});
