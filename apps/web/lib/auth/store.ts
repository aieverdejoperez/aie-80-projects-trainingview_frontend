// Auth state via Zustand — minimal client state.
// Server state (user profile, etc.) stays in TanStack Query, not here.

import { create } from 'zustand';
import {
  clearAuthSession,
  clearSessionFlag,
  getAccessToken,
  getSessionFlag,
  setAccessToken,
  setSessionFlag,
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
    setSessionFlag(true);
    setAccessToken(accessToken);
    set({ isAuthenticated: true, email });
  },
  logout: () => {
    clearSessionFlag();
    clearAuthSession();
    set({ isAuthenticated: false, email: null });
  },
  hydrate: () => {
    set({ isAuthenticated: getSessionFlag() || Boolean(getAccessToken()) });
  },
}));
