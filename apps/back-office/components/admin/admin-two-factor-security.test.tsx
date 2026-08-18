import * as React from 'react';
/** @vitest-environment jsdom */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  fetchStatus: vi.fn(),
  startEnrollment: vi.fn(),
  verifyEnrollment: vi.fn(),
  disable: vi.fn(),
  regenerate: vi.fn(),
}));

vi.mock('./admin-totp-input', () => ({
  AdminTotpInput: ({
    value,
    onChange,
    disabled,
  }: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) =>
    React.createElement('input', {
      'aria-label': 'Código TOTP de 6 dígitos',
      value,
      disabled,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    }),
}));

vi.mock('@shared/utils/cn', () => ({
  cn: (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(' '),
}));

vi.mock('@/features/admin/api/contracts/security.contract', () => ({
  fetchTwoFactorStatus: mocks.fetchStatus,
  startTwoFactorEnrollment: mocks.startEnrollment,
  verifyTwoFactorEnrollment: mocks.verifyEnrollment,
  disableTwoFactor: mocks.disable,
  regenerateTwoFactorRecoveryCodes: mocks.regenerate,
}));

import { AdminTwoFactorSecurity } from './admin-two-factor-security';

const disabledStatus = {
  status: 'disabled' as const,
  isEnabled: false,
  enabledAt: null,
  enrollmentExpiresAt: null,
};

const enabledStatus = {
  status: 'enabled' as const,
  isEnabled: true,
  enabledAt: '2026-07-15T10:00:00.000Z',
  enrollmentExpiresAt: null,
};

const enrollment = {
  enrollment_id: 'enrollment-1',
  qr_code_data_url: 'data:image/png;base64,AA==',
  secret: 'JBSWY3DPEHPK3PXP',
  uri: 'otpauth://totp/TrainingView:admin@example.com?secret=JBSWY3DPEHPK3PXP',
};

const recoveryCodes = {
  enrolled: true as const,
  recovery_codes: Array.from({ length: 10 }, (_, index) => `CODE-${index + 1}`),
};

function enterTotpCode() {
  fireEvent.change(screen.getByLabelText('Código TOTP de 6 dígitos'), {
    target: { value: '123456' },
  });
}

describe('AdminTwoFactorSecurity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('starts and verifies enrollment before showing recovery codes', async () => {
    mocks.fetchStatus.mockResolvedValue(disabledStatus);
    mocks.startEnrollment.mockResolvedValue(enrollment);
    mocks.verifyEnrollment.mockResolvedValue(recoveryCodes);
    mocks.fetchStatus.mockResolvedValueOnce(disabledStatus).mockResolvedValueOnce(enabledStatus);

    render(React.createElement(AdminTwoFactorSecurity));
    await screen.findByText('No hay ningún segundo factor activo en esta cuenta.');

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar enrolamiento' }));
    expect(await screen.findByAltText('Código QR para configurar 2FA')).toBeTruthy();
    expect(screen.queryByText('CODE-1')).not.toBeTruthy();

    enterTotpCode();
    fireEvent.click(screen.getByRole('button', { name: 'Verificar y activar' }));

    await waitFor(() =>
      expect(mocks.verifyEnrollment).toHaveBeenCalledWith('enrollment-1', '123456'),
    );
    expect(await screen.findByText('CODE-1')).toBeTruthy();
    expect(screen.getByText('CODE-10')).toBeTruthy();
  });

  it('regenerates codes and disables an enabled account', async () => {
    mocks.fetchStatus.mockResolvedValue(enabledStatus);
    mocks.regenerate.mockResolvedValue(recoveryCodes);
    mocks.disable.mockResolvedValue(undefined);

    render(React.createElement(AdminTwoFactorSecurity));
    await screen.findByText(/Activa desde/);
    expect(
      (
        screen.getByRole('button', {
          name: 'Desactivar 2FA',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Regenerar recovery codes' }));
    await waitFor(() => expect(mocks.regenerate).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('CODE-1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));
    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'secret' },
    });
    enterTotpCode();
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));

    await waitFor(() => expect(mocks.disable).toHaveBeenCalledWith('secret', '123456'));
  });

  it.each([
    ['disabled', disabledStatus],
    [
      'pending',
      {
        status: 'pending' as const,
        isEnabled: false,
        enabledAt: null,
        enrollmentExpiresAt: null,
      },
    ],
  ])('does not show disable action when 2FA is %s', async (_label, state) => {
    mocks.fetchStatus.mockResolvedValue(state);
    render(React.createElement(AdminTwoFactorSecurity));
    await screen.findByText('No hay ningún segundo factor activo en esta cuenta.');
    expect(screen.queryByRole('button', { name: 'Desactivar 2FA' })).not.toBeTruthy();
  });

  it('handles an incomplete status response with a generic error', async () => {
    mocks.fetchStatus.mockRejectedValue(new Error('missing fields'));
    render(React.createElement(AdminTwoFactorSecurity));
    expect(
      await screen.findByText('No se pudo completar la acción de seguridad. Inténtalo de nuevo.'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Desactivar 2FA' })).not.toBeTruthy();
  });

  it('opens the disable confirmation form after the initial action', async () => {
    mocks.fetchStatus.mockResolvedValue(enabledStatus);
    render(React.createElement(AdminTwoFactorSecurity));
    await screen.findByText(/Activa desde/);

    expect(screen.queryByLabelText('Contraseña actual')).not.toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));

    expect(screen.getByLabelText('Contraseña actual')).toBeTruthy();
    expect(screen.getByText('Confirmar desactivación de 2FA')).toBeTruthy();
  });

  it('shows a generic error when disable fails', async () => {
    mocks.fetchStatus.mockResolvedValue(enabledStatus);
    mocks.disable.mockRejectedValue(new Error('backend details'));
    render(React.createElement(AdminTwoFactorSecurity));
    await screen.findByText(/Activa desde/);
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));
    fireEvent.change(screen.getByLabelText('Contraseña actual'), {
      target: { value: 'secret' },
    });
    enterTotpCode();
    fireEvent.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));
    expect(
      await screen.findByText('No se pudo completar la acción de seguridad. Inténtalo de nuevo.'),
    ).toBeTruthy();
    expect(screen.queryByText('backend details')).not.toBeTruthy();
  });
});
