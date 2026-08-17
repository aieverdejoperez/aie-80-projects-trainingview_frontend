'use client';

// streaming-container.tsx — wiring de monitoring/streaming. Cablea
// useStreamingConfigQuery y renderiza <StreamingView/>. La conexión real aún no tiene
// endpoint (v0 estructura-antes-de-mockup): el handler queda como punto de extensión y
// el view emite el evento monitoring.streaming.connect. El view no toca api/ (B8).

import { useState } from 'react';
import { useStreamingConfigQuery } from '../api/queries';
import { StreamingView } from './streaming-view';

export function StreamingContainer() {
  const { data, isPending, isError } = useStreamingConfigQuery();
  const [connecting, setConnecting] = useState(false);

  const handleConnect = () => {
    // TODO(backend): cablear la mutation de conexión cuando exista el endpoint.
    setConnecting(true);
  };

  return (
    <StreamingView
      config={data ?? null}
      loading={isPending}
      error={isError}
      connecting={connecting}
      onConnect={handleConnect}
    />
  );
}
