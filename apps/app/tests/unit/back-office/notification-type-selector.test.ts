import { describe, expect, it } from 'vitest';
import {
  buildNotificationTypeSelectorState,
  resolveNotificationTypeSelection,
} from '../../../../back-office/features/admin/notifications/notification-type-selector';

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

  it('returns null when the catalog is empty', () => {
    expect(resolveNotificationTypeSelection('passwordRecovery', [])).toBeNull();
  });
});

describe('buildNotificationTypeSelectorState', () => {
  it('disables the selector and shows a loading hint while the catalog is loading', () => {
    expect(
      buildNotificationTypeSelectorState('emailValidation', [], {
        errorMessage: null,
        loading: true,
      }),
    ).toEqual({
      displayValue: '',
      emptyLabel: 'Cargando catálogo de tipos de notificación...',
      isDisabled: true,
      resolvedType: null,
      showRetryAction: false,
    });
  });

  it('disables the selector and exposes a retry hint when the catalog request fails', () => {
    expect(
      buildNotificationTypeSelectorState('emailValidation', [], {
        errorMessage: 'No se pudo cargar el catálogo de tipos de notificación.',
        loading: false,
      }),
    ).toEqual({
      displayValue: '',
      emptyLabel: 'No se pudo cargar el catálogo de tipos de notificación.',
      isDisabled: true,
      resolvedType: null,
      showRetryAction: true,
    });
  });

  it('disables the selector when the backend returns no types', () => {
    expect(
      buildNotificationTypeSelectorState('passwordRecovery', [], {
        errorMessage: null,
        loading: false,
      }),
    ).toEqual({
      displayValue: '',
      emptyLabel: 'No hay tipos configurados desde backend.',
      isDisabled: true,
      resolvedType: null,
      showRetryAction: false,
    });
  });

  it('keeps the current technical identifier when it is available', () => {
    expect(
      buildNotificationTypeSelectorState(
        'emailValidation',
        [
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
        ],
        {
          errorMessage: null,
          loading: false,
        },
      ),
    ).toEqual({
      displayValue: 'emailValidation',
      emptyLabel: null,
      isDisabled: false,
      resolvedType: 'emailValidation',
      showRetryAction: false,
    });
  });
});
