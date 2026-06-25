import { describe, expect, it } from 'vitest';
import { resolveNotificationTypeSelection } from './notification-type-selector';

describe('resolveNotificationTypeSelection', () => {
  it('keeps the current type when it is present in the catalog', () => {
    expect(
      resolveNotificationTypeSelection('emailValidation', [
        {
          notificationType: 'emailValidation',
          label: 'Email validation',
          availablePlaceholders: [],
        },
        {
          notificationType: 'passwordRecovery',
          label: 'Password recovery',
          availablePlaceholders: [],
        },
      ]),
    ).toBe('emailValidation');
  });

  it('falls back to the first remote type when the current one is missing', () => {
    expect(
      resolveNotificationTypeSelection('emailValidation', [
        {
          notificationType: 'passwordRecovery',
          label: 'Password recovery',
          availablePlaceholders: [],
        },
      ]),
    ).toBe('passwordRecovery');
  });

  it('keeps the current type when the catalog is empty', () => {
    expect(resolveNotificationTypeSelection('passwordRecovery', [])).toBe('passwordRecovery');
  });
});
