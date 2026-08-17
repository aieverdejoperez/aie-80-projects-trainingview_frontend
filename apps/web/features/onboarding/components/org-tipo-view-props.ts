// org-tipo-view-props.ts — CONTRATO de la pantalla TipoOrg (frame R006.C001).
// SSoT de la costura view↔container (split-on-export, guard B10). El re-import NO
// sobrescribe este archivo: solo puede AÑADIR props (opcionales/con default).

/** Tipos de organización seleccionables en R006.C001. */
export type OrgTipo = 'club' | 'centro' | 'academia' | 'federacion';

export interface OrgTipoViewProps {
  selected: OrgTipo;
  submitting: boolean;
  onSelect: (tipo: OrgTipo) => void;
  /** "Anterior" → vuelve a la pantalla previa (Paso 2 del registro). */
  onBack: () => void;
  /** "Siguiente" → R006.C002 (datos de la organización). */
  onContinue: () => void;
  /** "Saltar por ahora" → home. */
  onSkip: () => void;
}
