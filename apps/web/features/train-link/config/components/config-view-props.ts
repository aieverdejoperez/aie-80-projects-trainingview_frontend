// config-view-props.ts — contrato visual de la pantalla train-link/config (R041).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.
//
// El form expone valores planos editables + callbacks (patrón login-view §10). La
// conversión dinero (euros↔céntimos) y el split de `sports` viven en el container;
// el view sólo presenta y emite cambios.

export interface ConfigViewProps {
  /** El coach acepta nuevos clientes (visible en el marketplace). */
  acceptingClients: boolean;
  /** Tarifa por hora en la divisa, como texto editable (euros). */
  hourlyRate: string;
  /** ISO-4217 de la tarifa (sólo display en v0). */
  currency: string;
  /** Deportes como texto separado por comas (editable). */
  sports: string;
  /** Aceptar propuestas automáticamente sin revisión manual. */
  autoAcceptProposals: boolean;
  loading: boolean;
  error: boolean;
  /** true mientras se guarda la config. */
  saving: boolean;
  onAcceptingClientsChange: (v: boolean) => void;
  onHourlyRateChange: (v: string) => void;
  onSportsChange: (v: string) => void;
  onAutoAcceptProposalsChange: (v: boolean) => void;
  onSave: () => void;
}
