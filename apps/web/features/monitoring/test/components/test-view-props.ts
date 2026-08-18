// test-view-props.ts — contrato visual de la pantalla monitoring/test (R020).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { TestProtocol } from '../api/contracts/test-protocols.contract';

export interface TestViewProps {
  protocols: TestProtocol[];
  loading: boolean;
  error: boolean;
  /** id del protocolo con un inicio en curso (o null). */
  startingId: string | null;
  onStart: (protocol: TestProtocol) => void;
}
