'use client';

// devices-container.tsx — wiring de monitoring/devices. Cablea useDevicesQuery +
// mutations connect/disconnect. Renderiza <DevicesView/>.

import { useState } from 'react';
import type { MonitoringDevice } from '../api/contracts/devices.contract';
import {
  useConnectDeviceMutation,
  useDevicesQuery,
  useDisconnectDeviceMutation,
} from '../api/queries';
import { DevicesView } from './devices-view';

export function DevicesContainer() {
  const { data, isPending, isError } = useDevicesQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const connect = useConnectDeviceMutation();
  const disconnect = useDisconnectDeviceMutation();

  const handleConnect = (device: MonitoringDevice) => {
    setPendingId(device.id);
    connect.mutate(device.id, { onSettled: () => setPendingId(null) });
  };
  const handleDisconnect = (device: MonitoringDevice) => {
    setPendingId(device.id);
    disconnect.mutate(device.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <DevicesView
      devices={data?.devices ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
    />
  );
}
