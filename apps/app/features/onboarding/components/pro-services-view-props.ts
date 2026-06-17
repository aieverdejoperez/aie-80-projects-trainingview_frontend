// pro-services-view-props.ts — CONTRATO de R005.C007 (Servicios y precios).
// figma-frame: R005.C007

export interface ProServiceItem {
  name: string;
  description: string | null;
  /** Precio en céntimos de euro. */
  priceCents: number;
  active: boolean;
}

export interface ProServicesViewProps {
  stripeConnected: boolean;
  services: ReadonlyArray<ProServiceItem>;
  /** Servicio nuevo en edición (form inline) o null. */
  draftName: string;
  draftPrice: string;
  saving: boolean;
  errorMessage?: string;
  onDraftNameChange: (v: string) => void;
  onDraftPriceChange: (v: string) => void;
  onAddService: () => void;
  onRemoveService: (index: number) => void;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}
