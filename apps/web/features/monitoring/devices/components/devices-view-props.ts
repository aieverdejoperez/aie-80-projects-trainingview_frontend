// devices-view-props.ts — contrato visual de la pantalla monitoring/devices (R021).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { MonitoringDevice } from '../api/contracts/devices.contract';

export interface DevicesViewProps {
  devices: MonitoringDevice[];
  loading: boolean;
  error: boolean;
  /** id del dispositivo con una acción connect/disconnect en curso (o null). */
  pendingId: string | null;
  onConnect: (device: MonitoringDevice) => void;
  onDisconnect: (device: MonitoringDevice) => void;
}
