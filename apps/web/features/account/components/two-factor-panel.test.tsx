import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { TwoFactorPanel } from './two-factor-panel';

const mockUseTwoFaDisable = vi.fn();
const mockUseTwoFaEnrollStart = vi.fn();
const mockUseTwoFaEnrollVerify = vi.fn();
const mockUseTwoFaRegenerateRecoveryCodes = vi.fn();
const mockUseTwoFaStatus = vi.fn();

vi.mock('../api/queries/use-two-fa', () => ({
  useTwoFaDisable: () => mockUseTwoFaDisable(),
  useTwoFaEnrollStart: () => mockUseTwoFaEnrollStart(),
  useTwoFaEnrollVerify: () => mockUseTwoFaEnrollVerify(),
  useTwoFaRegenerateRecoveryCodes: () => mockUseTwoFaRegenerateRecoveryCodes(),
  useTwoFaStatus: () => mockUseTwoFaStatus(),
}));

function makeMutation<T>(
  overrides: Partial<{ mutateAsync: () => Promise<T>; isPending: boolean }> = {},
) {
  return {
    mutateAsync: vi.fn().mockResolvedValue({}),
    isPending: false,
    ...overrides,
  };
}

describe('TwoFactorPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseTwoFaStatus.mockReturnValue({
      isSuccess: true,
      enabled: false,
    });
    mockUseTwoFaDisable.mockReturnValue(makeMutation());
    mockUseTwoFaRegenerateRecoveryCodes.mockReturnValue(makeMutation());
  });

  async function openSetup() {
    const user = userEvent.setup();
    renderWithProviders(<TwoFactorPanel />);
    await user.click(screen.getByRole('button', { name: /Configurar m.todo/i }));
    return user;
  }

  it('muestra error de codigo incorrecto cuando backend responde invalid_code', async () => {
    mockUseTwoFaEnrollStart.mockReturnValue(
      makeMutation({
        mutateAsync: vi.fn().mockResolvedValue({
          enrollment_id: 'enroll-1',
          qr_code_data_url: 'data:image/png;base64,AAAA',
          secret: 'ABCDEFGHIJKLMNOP',
        }),
      }),
    );
    mockUseTwoFaEnrollVerify.mockReturnValue(
      makeMutation({
        mutateAsync: vi
          .fn()
          .mockRejectedValue(
            Object.assign(new Error('invalid code'), { code: 'invalid_code', kind: 'business' }),
          ),
      }),
    );

    const user = await openSetup();
    await user.type(screen.getByPlaceholderText('000000'), '123456');
    await user.click(screen.getByRole('button', { name: /Verificar y activar/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Codigo incorrecto. Intentalo de nuevo.');
  });

  it('regenera el enrollment cuando backend responde invalid_enrollment', async () => {
    const enrollStartMutate = vi
      .fn()
      .mockResolvedValueOnce({
        enrollment_id: 'enroll-1',
        qr_code_data_url: 'data:image/png;base64,AAAA',
        secret: 'ABCDEFGHIJKLMNOP',
      })
      .mockResolvedValueOnce({
        enrollment_id: 'enroll-2',
        qr_code_data_url: 'data:image/png;base64,BBBB',
        secret: 'QRSTUVWXYZABCDEF',
      });

    mockUseTwoFaEnrollStart.mockReturnValue(
      makeMutation({
        mutateAsync: enrollStartMutate,
      }),
    );
    mockUseTwoFaEnrollVerify.mockReturnValue(
      makeMutation({
        mutateAsync: vi
          .fn()
          .mockRejectedValue(
            Object.assign(new Error('invalid enrollment'), {
              code: 'invalid_enrollment',
              kind: 'business',
            }),
          ),
      }),
    );

    const user = await openSetup();
    expect(screen.getByText('ABCDEFGHIJKLMNOP')).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('000000'), '123456');
    await user.click(screen.getByRole('button', { name: /Verificar y activar/i }));

    expect(enrollStartMutate).toHaveBeenCalledTimes(2);
    expect(screen.getByText('QRSTUVWXYZABCDEF')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La configuracion cambio mientras verificabas. Ya generamos un QR nuevo; vuelve a escanearlo y usa el codigo actualizado.',
    );
  });
});
