// Barrel — handlers MSW del feature siku.

import { sikuFeedbackHandlers } from './feedback.handlers';
import { sikuStreamHandlers } from './stream.handlers';

export const sikuHandlers = [...sikuStreamHandlers, ...sikuFeedbackHandlers];
