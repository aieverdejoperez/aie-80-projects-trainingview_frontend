// MSW browser worker for backoffice.

import { adminAuthHandlers } from '@/features/admin/api/mocks';
import { setupWorker } from 'msw/browser';

export const worker = setupWorker(...adminAuthHandlers);
