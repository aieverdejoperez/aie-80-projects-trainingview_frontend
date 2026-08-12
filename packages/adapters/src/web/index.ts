import type { Repositories } from '@tv/data';
import { webAuthAdapter } from './auth.adapter';
import { webPlanningAdapter } from './planning.adapter';

export const webRepositories: Repositories = {
  auth: webAuthAdapter,
  planning: webPlanningAdapter,
};

export { webAuthAdapter } from './auth.adapter';
export { webPlanningAdapter } from './planning.adapter';
