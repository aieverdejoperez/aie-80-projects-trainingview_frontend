// Barrel público del feature social-training. Re-exporta cada sub-feature (pantalla):
//   groups (R023) · challenges (R024) · routes (R025) · events (R026) · gamification (R027)
// Los handlers MSW viven en './mocks' (no aquí, para no meter msw en el bundle de
// componentes). El worker MSW importa de '@/features/social-training/mocks'.
export * from "./groups";
export * from "./challenges";
export * from "./routes";
export * from "./events";
export * from "./gamification";
