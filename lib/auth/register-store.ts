// Register flow state — held across R01.C06 → R01.C07 → R01.C08 pages.
// Intentionally NOT persisted to localStorage: if user refreshes mid-flow, they restart.

import { create } from 'zustand';
import type { UserRole } from '@/lib/api/contracts/auth.contract';

interface RegisterDraft {
  role: UserRole | null;
  email: string | null;
  user_id: string | null;
  verification_expires_at: string | null;
}

interface RegisterState extends RegisterDraft {
  setRole: (role: UserRole) => void;
  setAfterRegister: (data: {
    email: string;
    user_id: string;
    verification_expires_at: string;
  }) => void;
  reset: () => void;
}

const initial: RegisterDraft = {
  role: null,
  email: null,
  user_id: null,
  verification_expires_at: null,
};

export const useRegisterStore = create<RegisterState>((set) => ({
  ...initial,
  setRole: (role) => set({ role }),
  setAfterRegister: (data) =>
    set({
      email: data.email,
      user_id: data.user_id,
      verification_expires_at: data.verification_expires_at,
    }),
  reset: () => set({ ...initial }),
}));
