import type { AuthSsoProvider } from '@/features/auth/api/contracts';

type GoogleSsoStatePayload = {
  provider?: string;
};

export function getProviderFromSsoState(state: string | null): AuthSsoProvider | null {
  if (!state) return null;
  const payloadPart = state.split('.', 1)[0];
  if (!payloadPart) return null;

  try {
    const decoded = base64UrlDecode(payloadPart);
    const parsed = JSON.parse(decoded) as GoogleSsoStatePayload;
    if (
      parsed.provider === 'google' ||
      parsed.provider === 'apple' ||
      parsed.provider === 'microsoft' ||
      parsed.provider === 'facebook'
    ) {
      return parsed.provider;
    }
  } catch {
    return null;
  }

  return null;
}

function base64UrlDecode(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');

  if (typeof atob === 'function') {
    return atob(padded);
  }

  return Buffer.from(padded, 'base64').toString('utf8');
}
