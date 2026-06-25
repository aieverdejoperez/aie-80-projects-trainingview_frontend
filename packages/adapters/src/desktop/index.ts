import type { Repositories } from '@tv/data';
import { desktopAuthAdapter } from './auth.adapter';
import { desktopPlanningAdapter } from './planning.adapter';

export const desktopRepositories: Repositories = {
  auth: desktopAuthAdapter,
  planning: desktopPlanningAdapter,
};

export { desktopAuthAdapter } from './auth.adapter';
export { desktopPlanningAdapter } from './planning.adapter';
