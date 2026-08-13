import type { CoachTemplatesResponse } from '../contracts/coach.contract';

export const MOCK_TEMPLATES: CoachTemplatesResponse = {
  templates: [
    {
      id: 't1010101-0000-0000-0000-000000000001',
      title: 'Series HIIT Vo2Max en Rampa',
      description: '5x (3 min al 110% FTP + 2 min recuperación)',
      sportCode: 'cycling',
      sessionType: 'Interválico',
      durationMinutes: 75,
      intensityLevel: 'Alta',
      createdAt: '2026-07-15',
    },
    {
      id: 't1010101-0000-0000-0000-000000000002',
      title: 'Rodaje Z2 Umbral Aeróbico',
      description: 'Rodaje continuo a ritmo constante en Z2',
      sportCode: 'running',
      sessionType: 'Resistencia',
      durationMinutes: 90,
      intensityLevel: 'Media',
      createdAt: '2026-07-18',
    },
    {
      id: 't1010101-0000-0000-0000-000000000003',
      title: 'Fuerza Específica y Estabilidad Core',
      description: 'Circuito 4 rondas: Sentadillas, Peso Muerto, Planca',
      sportCode: 'strength',
      sessionType: 'Fuerza',
      durationMinutes: 45,
      intensityLevel: 'Alta',
      createdAt: '2026-07-22',
    },
  ],
};
