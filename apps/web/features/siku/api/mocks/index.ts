// Barrel — handlers MSW del feature siku.

import { sikuDailyHandlers } from './daily.handlers';
import { sikuFeedbackHandlers } from './feedback.handlers';
import { sikuMemoryHandlers } from './memory.handlers';
import { sikuStreamHandlers } from './stream.handlers';

export const sikuHandlers = [
  ...sikuStreamHandlers,
  ...sikuDailyHandlers,
  ...sikuFeedbackHandlers,
  ...sikuMemoryHandlers,
];
