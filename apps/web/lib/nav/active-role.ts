'use client';

// Modo de navegación activo (Deportista / Entrenador / Empresa) — copia cliente
// del "contexto" del usuario que controla el selector de rol del top-nav.
// Persiste en localStorage para mantener el modo entre recargas. El backend real
// servirá el contexto vía GET /users/me/context (active_role_id); este store es
// el espejo cliente hasta que se conecte (ver handbook figma-design-conventions §9.3).

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { safeMigrate } from '@/shared/persist/safe-persist';

import type { NavRole } from './top-nav-config';

const STORAGE_KEY = 'tv_active_role_v1';

interface ActiveRoleState {
  /** null = aún no elegido; el consumidor cae al rol derivado del usuario. */
  role: NavRole | null;
  setRole: (role: NavRole) => void;
}

export const useActiveRoleStore = create<ActiveRoleState>()(
  persist(
    (set) => ({
      role: null,
      setRole: (role) => set({ role }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      // Versión efectiva actual (default de zustand): se declara explícita para
      // que safeMigrate proteja con backup + fail-open. NO subirla sin añadir
      // su paso en `migrations`.
      version: 0,
      migrate: safeMigrate<Partial<ActiveRoleState>>({
        name: STORAGE_KEY,
        version: 0,
      }),
    },
  ),
);
