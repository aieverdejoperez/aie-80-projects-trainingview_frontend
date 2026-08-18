// useTypedForm — tests del único entry point sancionado a react-hook-form.
// Cubre: forma del return, submit válido (dispara onSubmit + emite eventId),
// submit inválido (no dispara onSubmit, expone errores de Zod), forwarding
// de eventProps, y stability del `submit` envuelto.

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { type EventAdapter, flush, registerAdapter } from '@/shared/analytics';
import { useTypedForm } from '@/shared/forms/use-typed-form';

const LoginSchema = z.object({
  email: z.string().email('Email no válido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

type LoginValues = z.infer<typeof LoginSchema>;

const defaultValues: LoginValues = { email: '', password: '' };

describe('useTypedForm', () => {
  let received: { id: string; props?: Record<string, unknown> }[];
  let adapter: EventAdapter;

  beforeEach(() => {
    // Drena cualquier evento residual de tests previos antes de registrar
    // el adapter de este test (la cola es module-level).
    flush();
    received = [];
    adapter = (batch) => {
      for (const ev of batch) received.push({ id: ev.id, props: ev.props });
    };
    registerAdapter(adapter);
  });

  it('retorna la API esperada (register, handleSubmit, formState, submit)', () => {
    const onSubmit = vi.fn();
    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues,
        onSubmit,
      }),
    );

    expect(typeof result.current.register).toBe('function');
    expect(typeof result.current.handleSubmit).toBe('function');
    expect(typeof result.current.submit).toBe('function');
    expect(result.current.formState).toBeDefined();
    expect(result.current.formState.isSubmitted).toBe(false);
    expect(result.current.getValues()).toEqual(defaultValues);
  });

  it('llama a onSubmit con los valores parseados cuando son válidos', async () => {
    const onSubmit = vi.fn();
    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues,
        onSubmit,
      }),
    );

    await act(async () => {
      result.current.setValue('email', 'user@trainingview.test');
      result.current.setValue('password', 'supersecret');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      email: 'user@trainingview.test',
      password: 'supersecret',
    });
  });

  it('emite el eventId al pipeline de analytics con eventProps', async () => {
    const onSubmit = vi.fn();
    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues,
        eventProps: { method: 'password' },
        onSubmit,
      }),
    );

    await act(async () => {
      result.current.setValue('email', 'tracker@trainingview.test');
      result.current.setValue('password', 'supersecret');
    });

    await act(async () => {
      await result.current.submit();
    });

    // El pipeline de analytics encola y drena cada FLUSH_INTERVAL_MS;
    // forzamos el drenado para asertar contra el adapter de test.
    flush();

    expect(received).toHaveLength(1);
    expect(received[0]?.id).toBe('auth.login.submit');
    expect(received[0]?.props).toEqual({ method: 'password' });
  });

  it('no llama a onSubmit ni emite evento cuando la validación falla', async () => {
    const onSubmit = vi.fn();
    const { result } = renderHook(() => {
      const form = useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues,
        onSubmit,
      });
      // Tocar formState.errors fuerza la subscripción del proxy de RHF
      // para que el render se actualice cuando aparezcan errores.
      void form.formState.errors;
      return form;
    });

    // email inválido + password corto -> ambos rechazados por Zod
    await act(async () => {
      result.current.setValue('email', 'no-es-email');
      result.current.setValue('password', '123');
    });

    await act(async () => {
      await result.current.submit();
    });

    flush();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(received).toHaveLength(0);

    // tras un submit fallido, react-hook-form rellena formState.errors.
    const errors = result.current.formState.errors;
    expect(errors.email).toBeDefined();
    expect(errors.email?.message).toBe('Email no válido');
    expect(errors.password).toBeDefined();
    expect(errors.password?.message).toBe('Mínimo 8 caracteres');
  });

  it('soporta onSubmit asíncrono y respeta la promesa hasta resolverse', async () => {
    let resolveOuter: (() => void) | undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveOuter = resolve;
        }),
    );

    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues: {
          email: 'async@trainingview.test',
          password: 'supersecret',
        },
        onSubmit,
      }),
    );

    let submitPromise: Promise<void> | undefined;
    await act(async () => {
      submitPromise = result.current.submit();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveOuter?.();
      await submitPromise;
    });
  });

  it('acepta el mode "onChange" sin reventar la inicialización', () => {
    const onSubmit = vi.fn();
    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues,
        onSubmit,
        mode: 'onChange',
      }),
    );

    expect(result.current.formState.isValid).toBe(false);
  });

  it('respeta defaultValues pasados al hook', () => {
    const onSubmit = vi.fn();
    const seeded: LoginValues = {
      email: 'seed@trainingview.test',
      password: 'seededpass',
    };
    const { result } = renderHook(() =>
      useTypedForm({
        schema: LoginSchema,
        eventId: 'auth.login.submit',
        defaultValues: seeded,
        onSubmit,
      }),
    );

    expect(result.current.getValues()).toEqual(seeded);
  });
});
