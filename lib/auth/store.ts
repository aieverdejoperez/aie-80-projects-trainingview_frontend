// Auth state via Zustand — minimal client state.
// Server state (user profile, etc.) stays in TanStack Query, not here.

import { create } from 'zustand';
import {
  clearAuthSession,
  clearMockAuth,
  getAccessToken,
  getMockAuth,
  setAccessToken,
  setMockAuth,
} from './session';

type AuthState = {
  isAuthenticated: boolean;
  email: string | null;
  login: (email: string, accessToken?: string | null, sessionId?: string | null) => void;
  logout: () => void;
  hydrate: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  email: null,
  login: (email, accessToken = null, _sessionId = null) => {
    setMockAuth(true);
    setAccessToken(accessToken);
    set({ isAuthenticated: true, email });
  },
  logout: () => {
    clearMockAuth();
    clearAuthSession();
    set({ isAuthenticated: false, email: null });
  },
  hydrate: () => {
    set({ isAuthenticated: getMockAuth() || Boolean(getAccessToken()) });
  },
}));
