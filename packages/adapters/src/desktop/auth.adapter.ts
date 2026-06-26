// Desktop adapter: calls Rust Tauri commands → SQLite.
// No network, no cookies. Tokens stored in OS keychain via tauri-plugin-keychain.
//
// AuthLoginResponse (web contract) expects tokens/sessionId that don't exist
// in offline mode. We synthesize compatible values so shared hooks work.

import type { AuthRepository } from '@tv/data';
import type {
  AuthCurrentUser,
  AuthLoginRequest,
  AuthLoginResponse,
  AuthMagicLinkRequest,
  AuthRecoveryRequest,
  AuthRegisterRequest,
} from '@tv/types/auth';
import { invoke } from '@tauri-apps/api/core';

// Shape returned by Rust auth commands (snake_case, no tokens).
interface RustAuthResponse {
  user_id: string;
  email: string;
  username: string | null;
  role: string;
  display_name: string | null;
  avatar_url: string | null;
}

// Far-future expiry sentinel used for offline "tokens" (no real expiry on keychain).
const FAR_FUTURE = new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000).toISOString();

function rustToLoginResponse(r: RustAuthResponse): AuthLoginResponse {
  return {
    userId: r.user_id,
    sessionId: null,
    // Use user_id as a stable offline "access token" — hooks that read it
    // only care that it's truthy; actual bearer auth only happens on the web adapter.
    accessToken: r.user_id,
    accessTokenExpiresAt: FAR_FUTURE,
    refreshTokenExpiresAt: FAR_FUTURE,
    requires2fa: false,
    challengeToken: null,
    user: {
      id: r.user_id,
      email: r.email,
      username: r.username ?? undefined,
      role: r.role as AuthCurrentUser['role'],
      display_name: r.display_name ?? undefined,
      avatar_url: r.avatar_url,
    },
  };
}

export const desktopAuthAdapter: AuthRepository = {
  login: async (input: AuthLoginRequest): Promise<AuthLoginResponse> => {
    const r = await invoke<RustAuthResponse>('auth_login', { input });
    return rustToLoginResponse(r);
  },

  logout: (): Promise<void> =>
    invoke('auth_logout'),

  register: async (input: AuthRegisterRequest): Promise<void> => {
    await invoke<RustAuthResponse>('auth_register', { input });
  },

  getCurrentUser: async (): Promise<AuthCurrentUser> => {
    const r = await invoke<RustAuthResponse>('auth_get_current_user');
    return {
      id: r.user_id,
      email: r.email,
      username: r.username ?? undefined,
      role: r.role as AuthCurrentUser['role'],
      display_name: r.display_name ?? undefined,
      avatar_url: r.avatar_url,
    };
  },

  sendMagicLink: (_input: AuthMagicLinkRequest): Promise<void> =>
    Promise.reject(new Error('Magic link not available in offline mode')),

  sendRecoveryEmail: (_input: AuthRecoveryRequest): Promise<void> =>
    Promise.reject(new Error('Password recovery requires internet connection')),

  verifyTwoFa: (_challengeToken: string, _code: string): Promise<AuthLoginResponse> =>
    Promise.reject(new Error('2FA not available in offline mode')),
};
