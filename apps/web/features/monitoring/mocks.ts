// Agregador de handlers MSW del feature monitoring (todas las pantallas).
// Separado del barrel público (index.ts) para no arrastrar msw al bundle de
// componentes. El worker MSW importa de '@/features/monitoring/mocks'.
import { devicesHandlers } from './devices/api/mocks';
import { indoorHandlers } from './indoor/api/mocks';
import { outdoorHandlers } from './outdoor/api/mocks';
import { streamingHandlers } from './streaming/api/mocks';
import { testHandlers } from './test/api/mocks';

export const monitoringHandlers = [
  ...devicesHandlers,
  ...outdoorHandlers,
  ...indoorHandlers,
  ...testHandlers,
  ...streamingHandlers,
];
