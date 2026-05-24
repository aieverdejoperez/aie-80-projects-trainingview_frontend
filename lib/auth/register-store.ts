// Register flow state — held across R002.C006 (account) → R002.C007 (verify) → R002.C008 (welcome).
// Intencionalmente NOT persisted to localStorage: si el usuario refresca a mitad de flujo, reinicia.
// RN-A-000: `role` legacy preservado para retrocompat con código viejo, pero el nuevo flujo
// sólo usa `initial_intent` (athlete|pro|business). Backend siempre crea athlete.

import type {
  AuthInitialIntent,
  AuthValidatePromoResponse,
  UserRole,
} from '@/features/auth/api/contracts';
import { create } from 'zustand';

type AppliedPromo = Extract<AuthValidatePromoResponse, { valid: true }>;

interface RegisterDraft {
  /** @deprecated — RN-A-000: usar initial_intent. Preservado para retrocompat. */
  role: UserRole | null;
  initial_intent: AuthInitialIntent | null;
  username: string | null;
  email: string | null;
  user_id: string | null;
  verification_expires_at: string | null;
  verification_code: string | null;
  applied_promo: AppliedPromo | null;
}

interface RegisterState extends RegisterDraft {
  setRole: (role: UserRole) => void;
  setInitialIntent: (intent: AuthInitialIntent) => void;
  setAfterRegister: (data: {
    email: string;
    user_id: string;
    username?: string | null;
    initial_intent?: AuthInitialIntent | null;
    applied_promo?: AppliedPromo | null;
    verification_expires_at?: string | null;
    verification_code?: string | null;
  }) => void;
  setAppliedPromo: (promo: AppliedPromo | null) => void;
  reset: () => void;
}

const initial: RegisterDraft = {
  role: null,
  initial_intent: null,
  username: null,
  email: null,
  user_id: null,
  verification_expires_at: null,
  verification_code: null,
  applied_promo: null,
};

export const useRegisterStore = create<RegisterState>((set) => ({
  ...initial,
  setRole: (role) => set({ role }),
  setInitialIntent: (initial_intent) => set({ initial_intent }),
  setAfterRegister: (data) =>
    set({
      email: data.email,
      user_id: data.user_id,
      verification_expires_at: data.verification_expires_at ?? null,
      verification_code: data.verification_code ?? null,
      username: data.username ?? null,
      initial_intent: data.initial_intent ?? null,
      applied_promo: data.applied_promo ?? null,
    }),
  setAppliedPromo: (applied_promo) => set({ applied_promo }),
  reset: () => set({ ...initial }),
}));
