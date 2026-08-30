import { describe, expect, it } from 'vitest';

import { HomeDashboardResponseSchema } from '@/features/home/api/contracts';
import { mapHomeDashboard } from '@/features/home/api/mappers/dashboard.mapper';
import { HomeView } from '@/features/home/components/home-view';

import { renderWithProviders } from '../shared/render';

const FECHA = '2026-08-29';

function dto(mensajes: unknown[]) {
  return {
    user: { firstName: 'Ana', lastName: 'Ruiz', initials: 'AR' },
    referenceDate: FECHA,
    week: {
      completedActivities: 0,
      plannedActivities: 0,
      durationMinutes: 0,
      adherencePct: null,
      days: Array.from({ length: 7 }, (_, i) => ({
        date: `2026-08-${String(24 + i).padStart(2, '0')}`,
        activities: 0,
        plannedActivities: 0,
        completedActivities: 0,
        durationMinutes: 0,
        distanceMeters: 0,
        sportDisciplineIds: [],
      })),
    },
    messages: mensajes,
  } as unknown as Parameters<typeof mapHomeDashboard>[0];
}

function pintar(mensajes: unknown[]) {
  const dashboard = HomeDashboardResponseSchema.parse(mapHomeDashboard(dto(mensajes)));
  return renderWithProviders(
    <HomeView
      dashboard={dashboard}
      loading={false}
      onNewSession={() => undefined}
      onStartSession={() => undefined}
      onAthleteAction={() => undefined}
      onSendMessage={() => undefined}
    />,
  );
}

describe('Mensajes en el inicio', () => {
  it('SIN conversaciones la tarjeta SIGUE estando', () => {
    // Es el caso que Laurent veía: cero hilos y ninguna tarjeta.
    const { container } = pintar([]);
    expect(container.textContent).toContain('Mensajes');
  });

  it('y deja escribir: el compositor está aunque no haya ni un hilo', () => {
    // Una tarjeta vacía que no deja hacer nada sería sólo un hueco con título. Lo que la
    // justifica es poder empezar la primera conversación desde aquí.
    const { container } = pintar([]);
    expect(container.querySelector('input, textarea')).not.toBeNull();
  });

  it('dice POR QUÉ está vacía en vez de enseñar una lista de nada', () => {
    const { container } = pintar([]);
    expect(container.textContent).toContain('Todavía no tienes ninguna conversación');
  });

  it('CONTROL · con conversaciones NO se pinta el texto de vacío', () => {
    // Sin este control, un estado vacío pintado siempre pasaría las tres pruebas de
    // arriba y estaría mintiendo a quien sí tiene mensajes.
    const { container } = pintar([
      {
        id: '1',
        from: 'Coach Laura',
        initials: 'CL',
        tag: 'Coach',
        preview: 'Te he actualizado el plan',
        time: 'hace 1 h',
        unread: true,
        attachment: null,
      },
    ]);
    expect(container.textContent).toContain('Coach Laura');
    // LOS DOS textos de vacío, no sólo uno. Con el primer intento comprobaba nada más
    // «Todavía no tienes ninguna conversación», y al sabotear la condición para que el
    // bloque se pintara SIEMPRE la prueba pasó igual: con un mensaje presente el bloque
    // enseñaba el OTRO texto, el del filtro. Un control que sólo mira una de las dos
    // salidas no discrimina.
    expect(container.textContent).not.toContain('Todavía no tienes ninguna conversación');
    expect(container.textContent).not.toContain('Ninguna conversación con ese filtro');
  });
});
