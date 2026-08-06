import { create } from 'zustand';

export type SikuContextSurface = 'global_assistant' | 'session_generator' | 'coach_assistant';

export interface SikuContext {
  surface: SikuContextSurface;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

interface SikuStore {
  isOpen: boolean;
  context: SikuContext;
  openGlobalSiku: (context?: Partial<SikuContext>) => void;
  closeGlobalSiku: () => void;
}

export const useSikuStore = create<SikuStore>((set) => ({
  isOpen: false,
  context: { surface: 'global_assistant' },
  openGlobalSiku: (ctx) =>
    set((state) => ({
      isOpen: true,
      context: { ...state.context, ...ctx, surface: ctx?.surface || 'global_assistant' },
    })),
  closeGlobalSiku: () => set({ isOpen: false }),
}));
