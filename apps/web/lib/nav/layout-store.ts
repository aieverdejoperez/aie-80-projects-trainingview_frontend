'use client';

// NavLayoutStore — coordinación reactiva de la interfaz móvil.
// Permite que componentes flotantes independientes (SIKU, Asistente de Inicio 'Empezar',
// Banner PWA de instalación) conozcan si hay submenú activo en la ruta y qué acciones
// flotantes existen para calcular su posicionamiento dinámico y no solaparse nunca.

import { create } from 'zustand';

interface NavLayoutState {
  /** Indica si la barra de sub-navegación contextual está activa y mostrándose en móvil */
  hasSubNav: boolean;
  setHasSubNav: (hasSubNav: boolean) => void;

  /** Indica si el botón flotante de SIKU está montado y visible en la ruta actual */
  isSikuActive: boolean;
  setIsSikuActive: (active: boolean) => void;

  /** Indica si el botón flotante de Onboarding 'Empezar' está visible */
  isOnboardingActive: boolean;
  setIsOnboardingActive: (active: boolean) => void;

  /** Indica si el prompt de instalación PWA está actualmente abierto y visible */
  isPwaPromptOpen: boolean;
  setIsPwaPromptOpen: (open: boolean) => void;
}

export const useNavLayoutStore = create<NavLayoutState>((set) => ({
  hasSubNav: false,
  setHasSubNav: (hasSubNav) => set({ hasSubNav }),

  isSikuActive: false,
  setIsSikuActive: (isSikuActive) => set({ isSikuActive }),

  isOnboardingActive: false,
  setIsOnboardingActive: (isOnboardingActive) => set({ isOnboardingActive }),

  isPwaPromptOpen: false,
  setIsPwaPromptOpen: (isPwaPromptOpen) => set({ isPwaPromptOpen }),
}));
