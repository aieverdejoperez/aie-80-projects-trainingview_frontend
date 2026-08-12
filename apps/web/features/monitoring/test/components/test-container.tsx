'use client';

// test-container.tsx — wiring de monitoring/test. Cablea useTestProtocolsQuery y
// renderiza <TestView/>. El inicio real del protocolo aún no tiene endpoint (v0
// estructura-antes-de-mockup): el handler queda como punto de extensión y el view
// emite el evento monitoring.test.start. El view no toca api/ (B8).

import { useState } from 'react';
import type { TestProtocol } from '../api/contracts/test-protocols.contract';
import { useTestProtocolsQuery } from '../api/queries';
import { TestView } from './test-view';

export function TestContainer() {
  const { data, isPending, isError } = useTestProtocolsQuery();
  const [startingId, setStartingId] = useState<string | null>(null);

  const handleStart = (protocol: TestProtocol) => {
    // TODO(backend): cablear la mutation de inicio de test cuando exista el endpoint.
    setStartingId(protocol.id);
  };

  return (
    <TestView
      protocols={data?.protocols ?? []}
      loading={isPending}
      error={isError}
      startingId={startingId}
      onStart={handleStart}
    />
  );
}
