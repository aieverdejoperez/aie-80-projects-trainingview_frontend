// pro-session-tour-view-props.ts — CONTRATO de R005.C008 (Tour de sesión).
// figma-frame: R005.C008
// Pantalla informativa (preview del editor SIKU): no persiste datos, solo navega.

export interface ProSessionTourViewProps {
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}
