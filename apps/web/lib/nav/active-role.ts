'use client';

// Modo de navegación activo (Deportista / Entrenador / Empresa) — copia cliente
// del "contexto" del usuario que controla el selector de rol del top-nav.
// Persiste en localStorage para mantener el modo entre recargas. El backend real
// servirá el contexto vía GET /users/me/context (active_role_id); este store es
// el espejo cliente hasta que se conecte (ver handbook figma-design-conventions §9.3).

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { safeMigrate } from '@/shared/persist/safe-persist';

import type { UserRole } from '@/features/auth/api/contracts';
import type { NavRole } from './top-nav-config';
import { navRoleFromUserRole } from './top-nav-config';

const STORAGE_KEY = 'tv_active_role_v1';

export type CreatedProfilesMap = Record<NavRole, boolean>;

const DEFAULT_CREATED_PROFILES: CreatedProfilesMap = {
  deportista: true,
  entrenador: false,
  empresa: false,
};

interface ActiveRoleState {
  /** null = aún no elegido; el consumidor cae al rol derivado del usuario. */
  role: NavRole | null;
  /** Mapa de perfiles creados por el usuario (deportista/entrenador/empresa). */
  createdProfiles: CreatedProfilesMap;
  setRole: (role: NavRole) => void;
  addProfile: (role: NavRole) => void;
  hasProfile: (role: NavRole) => boolean;
  ensureInitialized: (userRole?: UserRole | null) => void;
}

export const useActiveRoleStore = create<ActiveRoleState>()(
  persist(
    (set, get) => ({
      role: null,
      createdProfiles: DEFAULT_CREATED_PROFILES,
      setRole: (role) => set({ role }),
      addProfile: (role) =>
        set((state) => ({
          createdProfiles: {
            ...state.createdProfiles,
            [role]: true,
          },
          role,
        })),
      hasProfile: (role) => {
        const state = get();
        return Boolean(state.createdProfiles[role]);
      },
      ensureInitialized: (userRole) => {
        const state = get();
        const primary = navRoleFromUserRole(userRole);
        if (!state.createdProfiles[primary]) {
          set((s) => ({
            createdProfiles: {
              ...s.createdProfiles,
              [primary]: true,
            },
          }));
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 0,
      migrate: safeMigrate<Partial<ActiveRoleState>>({
        name: STORAGE_KEY,
        version: 0,
      }),
    },
  ),
);
