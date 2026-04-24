// MSW — browser-side service worker. Enabled only when NEXT_PUBLIC_MOCK_API=true.

import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);
