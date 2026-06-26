// pro-welcome-view-props.ts — CONTRATO de la pantalla Welcome coach (frame R005.C001).
// SSoT de la costura view↔container (split-on-export, guard B10). El re-import NO
// sobrescribe este archivo: solo puede AÑADIR props (opcionales/con default).

export interface ProWelcomeViewProps {
  /** Nombre de pila para el saludo "Hola, {nombre}" (null → "Hola"). */
  greeting: string | null;
  submitting: boolean;
  /** CTA "Empezar configuración" → R005.C002 (datos profesionales). */
  onStart: () => void;
  /** "Saltar por ahora" / "Saltar y explorar primero" → home. */
  onSkip: () => void;
}
