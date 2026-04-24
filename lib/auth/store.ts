// Auth state via Zustand — minimal client state.
// Server state (user profile, etc.) stays in TanStack Query, not here.

import { create } from 'zustand';
import { clearMockAuth, getMockAuth, setMockAuth } from './session';

type AuthState = {
  isAuthenticated: boolean;
  email: string | null;
  login: (email: string) => void;
  logout: () => void;
  hydrate: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  email: null,
  login: (email) => {
    setMockAuth(true);
    set({ isAuthenticated: true, email });
  },
  logout: () => {
    clearMockAuth();
    set({ isAuthenticated: false, email: null });
  },
  hydrate: () => {
    set({ isAuthenticated: getMockAuth() });
  },
}));
