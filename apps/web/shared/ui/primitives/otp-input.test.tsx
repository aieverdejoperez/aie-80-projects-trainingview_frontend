// OtpInput — cubre render, paste, navegación por teclado y callback onComplete.

import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { fireEvent, renderWithProviders, screen } from '@/tests/shared/render';

import { OtpInput } from './otp-input';

function ControlledOtp({
  initial = '',
  onComplete,
  length,
  invalid,
  disabled,
}: {
  initial?: string;
  onComplete?: (v: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <OtpInput
      value={value}
      onChange={setValue}
      onComplete={onComplete}
      length={length}
      invalid={invalid}
      disabled={disabled}
    />
  );
}

describe('OtpInput', () => {
  it('renderiza 6 celdas por defecto con role group y aria-labels', () => {
    renderWithProviders(<ControlledOtp />);
    const group = screen.getByRole('group');
    expect(group).toBeInTheDocument();
    for (let i = 1; i <= 6; i += 1) {
      expect(screen.getByLabelText(`Dígito ${i} de 6`)).toBeInTheDocument();
    }
  });

  it('respeta la prop length para renderizar N celdas', () => {
    renderWithProviders(<ControlledOtp length={4} />);
    expect(screen.getByLabelText('Dígito 1 de 4')).toBeInTheDocument();
    expect(screen.getByLabelText('Dígito 4 de 4')).toBeInTheDocument();
    expect(screen.queryByLabelText('Dígito 5 de 4')).not.toBeInTheDocument();
  });

  it('marca aria-invalid cuando invalid=true', () => {
    renderWithProviders(<ControlledOtp invalid />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    expect(first).toHaveAttribute('aria-invalid', 'true');
  });

  it('deshabilita todas las celdas cuando disabled=true', () => {
    renderWithProviders(<ControlledOtp disabled />);
    for (let i = 1; i <= 6; i += 1) {
      expect(screen.getByLabelText(`Dígito ${i} de 6`)).toBeDisabled();
    }
  });

  it('solo la primera celda tiene autoComplete=one-time-code', () => {
    renderWithProviders(<ControlledOtp />);
    expect(screen.getByLabelText('Dígito 1 de 6')).toHaveAttribute('autocomplete', 'one-time-code');
    expect(screen.getByLabelText('Dígito 2 de 6')).toHaveAttribute('autocomplete', 'off');
  });

  it('escribe un dígito y avanza el foco a la siguiente celda', () => {
    renderWithProviders(<ControlledOtp />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    first.focus();
    fireEvent.keyDown(first, { key: '3' });
    expect(screen.getByLabelText('Dígito 1 de 6')).toHaveValue('3');
    expect(document.activeElement).toBe(screen.getByLabelText('Dígito 2 de 6'));
  });

  it('ArrowRight mueve el foco a la siguiente celda', () => {
    renderWithProviders(<ControlledOtp />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByLabelText('Dígito 2 de 6'));
  });

  it('ArrowLeft mueve el foco a la celda anterior', () => {
    renderWithProviders(<ControlledOtp />);
    const second = screen.getByLabelText('Dígito 2 de 6');
    second.focus();
    fireEvent.keyDown(second, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(screen.getByLabelText('Dígito 1 de 6'));
  });

  it('Backspace en celda vacía retrocede el foco y limpia la celda anterior', () => {
    renderWithProviders(<ControlledOtp initial="12" />);
    const third = screen.getByLabelText('Dígito 3 de 6');
    third.focus();
    fireEvent.keyDown(third, { key: 'Backspace' });
    expect(document.activeElement).toBe(screen.getByLabelText('Dígito 2 de 6'));
    expect(screen.getByLabelText('Dígito 2 de 6')).toHaveValue('');
  });

  it('paste de 6 dígitos rellena todas las celdas y dispara onComplete', () => {
    const handleComplete = vi.fn();
    renderWithProviders(<ControlledOtp onComplete={handleComplete} />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    fireEvent.paste(first, {
      clipboardData: { getData: () => '123456' },
    });
    expect(screen.getByLabelText('Dígito 1 de 6')).toHaveValue('1');
    expect(screen.getByLabelText('Dígito 6 de 6')).toHaveValue('6');
    expect(handleComplete).toHaveBeenCalledWith('123456');
  });

  it('paste sanea caracteres no numéricos y trunca al length', () => {
    renderWithProviders(<ControlledOtp length={4} />);
    const first = screen.getByLabelText('Dígito 1 de 4');
    fireEvent.paste(first, {
      clipboardData: { getData: () => 'ab12cd34ef56gh78' },
    });
    expect(screen.getByLabelText('Dígito 1 de 4')).toHaveValue('1');
    expect(screen.getByLabelText('Dígito 2 de 4')).toHaveValue('2');
    expect(screen.getByLabelText('Dígito 3 de 4')).toHaveValue('3');
    expect(screen.getByLabelText('Dígito 4 de 4')).toHaveValue('4');
  });

  it('onComplete se dispara al introducir el último dígito por teclado', () => {
    const handleComplete = vi.fn();
    renderWithProviders(<ControlledOtp initial="12345" onComplete={handleComplete} />);
    const sixth = screen.getByLabelText('Dígito 6 de 6');
    sixth.focus();
    fireEvent.keyDown(sixth, { key: '6' });
    expect(handleComplete).toHaveBeenCalledWith('123456');
  });

  it('no dispara onComplete cuando el código aún está incompleto', () => {
    const handleComplete = vi.fn();
    renderWithProviders(<ControlledOtp onComplete={handleComplete} />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    first.focus();
    fireEvent.keyDown(first, { key: '1' });
    expect(handleComplete).not.toHaveBeenCalled();
  });

  it('ignora teclas no numéricas y no avanza el foco', () => {
    renderWithProviders(<ControlledOtp />);
    const first = screen.getByLabelText('Dígito 1 de 6');
    first.focus();
    fireEvent.keyDown(first, { key: 'a' });
    expect(screen.getByLabelText('Dígito 1 de 6')).toHaveValue('');
    expect(document.activeElement).toBe(screen.getByLabelText('Dígito 1 de 6'));
  });
});
