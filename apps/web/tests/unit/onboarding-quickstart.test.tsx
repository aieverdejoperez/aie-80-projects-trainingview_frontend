// El asistente de inicio: que enseñe el progreso REAL y que «no me lo recuerdes» PERSISTA.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// El componente anterior era ficción entera, y ninguna puerta podía cazarlo porque toda
// la ficción compilaba:
//
//   · Los cuatro pasos venían con `completed: true, true, true, false` ESCRITO A MANO. Te
//     decía «Crear una temporada ✓» tuvieras temporada o no.
//   · La barra ponía `width: '75%'` FIJO. Siempre 75 %, para todo el mundo.
//   · El badge decía «1» a pelo.
//   · «Saltar» lanzaba confeti, cerraba el panel y NO GUARDABA NADA: al recargar volvía.
//
// Los cuatro son de la misma clase: un número que parece un dato y no lo es. Un test de
// contrato no los caza —no hay contrato que romper— así que la prueba tiene que vivir
// donde se ven: en la pantalla.

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { OnboardingQuickStart } from '@/features/onboarding/components/onboarding-quickstart';

import { renderWithProviders } from '../shared/render';

const saltar = vi.fn();

/** Se controla el hook, no la red: lo que se prueba es la PANTALLA contra un progreso. */
vi.mock('@/features/onboarding/api/queries', () => ({
  useOnboardingProgressQuery: () => (globalThis as never as { __progreso: unknown }).__progreso,
  useSkipOnboardingMutation: (opts: { onSuccess?: () => void }) => ({
    mutate: () => {
      saltar();
      opts.onSuccess?.();
    },
    isPending: false,
  }),
}));

function conProgreso(data: unknown) {
  (globalThis as never as { __progreso: unknown }).__progreso = {
    data,
    refetch: vi.fn(),
  };
}

const PROGRESO = {
  onboardingType: 'athlete',
  currentStep: 3,
  totalSteps: 4,
  isCompleted: false,
  isSkipped: false,
  responses: {},
};

describe('asistente de inicio · el número sale del dato', () => {
  it('con currentStep 3 de 4 quedan 2 pasos y el avance es 50 %, no 75 %', () => {
    // 75 % era el valor que llevaba escrito a pelo. Si vuelve, esto se pone rojo.
    conProgreso(PROGRESO);
    const { container } = renderWithProviders(<OnboardingQuickStart />);

    fireEvent.click(screen.getByRole('button', { name: /te quedan 2 pasos/i }));

    expect(container.textContent).toContain('50%');
    expect(container.textContent).not.toContain('75%');
    expect(container.textContent).toContain('2 de 4 pasos completados');
  });

  it('el contador cambia con el dato — no es un «1» fijo', () => {
    conProgreso({ ...PROGRESO, currentStep: 2 });
    const a = renderWithProviders(<OnboardingQuickStart />);
    expect(a.container.querySelector('[aria-expanded]')?.textContent).toBe('3');

    conProgreso({ ...PROGRESO, currentStep: 4 });
    const b = renderWithProviders(<OnboardingQuickStart />);
    expect(b.container.querySelector('[aria-expanded]')?.textContent).toBe('1');
  });

  it('«no me lo recuerdes» LLAMA a la mutación que lo persiste', async () => {
    // Antes solo lanzaba confeti: al recargar el asistente volvía como si nada.
    saltar.mockClear();
    conProgreso(PROGRESO);
    renderWithProviders(<OnboardingQuickStart />);

    fireEvent.click(screen.getByRole('button', { name: /te quedan 2 pasos/i }));
    fireEvent.click(screen.getByRole('button', { name: /no me lo recuerdes/i }));

    await waitFor(() => expect(saltar).toHaveBeenCalledTimes(1));
  });

  it('terminado, saltado o sin cargar ⇒ no se pinta NADA', () => {
    // Un asistente de inicio que sigue ahí cuando ya has acabado es ruido permanente.
    for (const caso of [
      { ...PROGRESO, isCompleted: true },
      { ...PROGRESO, isSkipped: true },
      { ...PROGRESO, currentStep: 5 },
      undefined,
    ]) {
      conProgreso(caso);
      const { container } = renderWithProviders(<OnboardingQuickStart />);
      expect(container.querySelector('[aria-expanded]')).toBeNull();
    }
  });

  it('ya no existe una segunda píldora flotante «Empezar»', () => {
    // La fusión: un solo control flotante, el de SIKU. La píldora negra desaparece.
    conProgreso(PROGRESO);
    const { container } = renderWithProviders(<OnboardingQuickStart />);
    expect(container.textContent).not.toContain('Empezar');
  });
});

describe('asistente de inicio · la lista no contradice al contador', () => {
  it('si el backend cuenta MAS pasos de los que se saben nombrar, no se lista ninguno', () => {
    // El caso real que se vio en pantalla: el mock manda `totalSteps: 6` y aqui solo hay
    // cuatro rotulos, asi que el panel decia «te quedan 6 pasos» y listaba 4. Ensenar los
    // cuatro como si fueran la lista entera es la misma mentira que se acaba de quitar.
    conProgreso({ ...PROGRESO, currentStep: 1, totalSteps: 6 });
    const { container } = renderWithProviders(<OnboardingQuickStart />);
    fireEvent.click(screen.getByRole('button', { name: /te quedan 6 pasos/i }));

    expect(container.textContent).toContain('vas por el paso 1 de 6');
    expect(container.textContent).not.toContain('Crear una temporada');
    expect(container.querySelectorAll('li')).toHaveLength(0);
  });

  it('si cuadran, la lista SI se pinta (control: sin esto lo de arriba pasaria siempre)', () => {
    conProgreso({ ...PROGRESO, currentStep: 1, totalSteps: 4 });
    const { container } = renderWithProviders(<OnboardingQuickStart />);
    fireEvent.click(screen.getByRole('button', { name: /te quedan 4 pasos/i }));

    expect(container.querySelectorAll('li')).toHaveLength(4);
    expect(container.textContent).toContain('Crear una temporada');
  });
});
