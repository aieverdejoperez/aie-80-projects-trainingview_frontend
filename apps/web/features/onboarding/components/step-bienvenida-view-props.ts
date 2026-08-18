// step-bienvenida-view-props.ts — CONTRATO de la pantalla Bienvenida Atleta
// (frame R004.C001 / 8529:2). SSoT de la costura view↔container (split-on-export,
// guard B10). El re-import NO sobrescribe este archivo: solo puede AÑADIR props.

export interface StepBienvenidaViewProps {
  /** Nombre de pila para el hero "BIENVENIDO {nombre}." (null → "BIENVENIDO"). */
  greeting: string | null;
  submitting: boolean;
  /** CTA "Comenzar configuración" → primer paso (perfil). */
  onStart: () => void;
  /** Href de "Configurar más tarde desde Ajustes" (saltar a /home). */
  laterSettingsHref: string;
}
