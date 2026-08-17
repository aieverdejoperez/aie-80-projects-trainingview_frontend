import { create } from 'zustand';

export type SikuContextSurface =
  | 'global_assistant'
  | 'session_generator'
  | 'plan_mutator'
  | 'monitoring_reader'
  | 'coach_assistant';

export interface SikuContext {
  surface: SikuContextSurface;
  /**
   * Datos sueltos que cada superficie adjunta al contexto (id de sesión, de temporada,
   * de atleta…). `unknown` y no `any`: quien los lee tiene que decir de qué tipo son,
   * que es justo la comprobación que hace falta en un saco abierto como éste.
   */
  [key: string]: unknown;
}

interface SikuStore {
  isOpen: boolean;
  context: SikuContext;
  activeConversationId: string | null;
  openGlobalSiku: (context?: Partial<SikuContext>) => void;
  closeGlobalSiku: () => void;
  setActiveConversationId: (id: string | null) => void;
  startNewConversation: () => void;
}

export const useSikuStore = create<SikuStore>((set) => ({
  isOpen: false,
  context: { surface: 'global_assistant' },
  activeConversationId: null,
  openGlobalSiku: (ctx) =>
    set((state) => ({
      isOpen: true,
      context: {
        ...state.context,
        ...ctx,
        surface: ctx?.surface || 'global_assistant',
      },
    })),
  closeGlobalSiku: () => set({ isOpen: false }),
  setActiveConversationId: (id) => set({ activeConversationId: id }),
  startNewConversation: () => set({ activeConversationId: null }),
}));
