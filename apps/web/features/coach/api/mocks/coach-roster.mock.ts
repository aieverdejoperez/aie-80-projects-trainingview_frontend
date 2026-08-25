import type { CoachRosterResponse } from '../contracts/coach.contract';

// Roster de ejemplo del entrenador. Vivía DENTRO de `useCoachRosterQuery` como respaldo
// silencioso: si la petición fallaba, la query devolvía esto y la pantalla pintaba cuatro
// atletas inventados como si fueran los del entrenador. En beta eso pasaba SIEMPRE, porque
// la URL estaba mal escrita. Aquí, en la capa de mocks, hace lo que debe: alimentar el
// desarrollo local sin poder colarse jamás en producción.
export const MOCK_ROSTER: CoachRosterResponse = {
  totalAthletes: 4,
  activeAthletesCount: 4,
  athletes: [
    {
      id: 'c1010101-0000-0000-0000-000000000001',
      athleteId: 'a1010101-0000-0000-0000-000000000001',
      displayName: 'Carlos Mendoza',
      email: 'carlos.mendoza@example.com',
      primarySport: 'Ciclismo de Ruta',
      activePlanName: 'Preparación Quebrantahuesos 2026',
      complianceStatus: 'green',
      complianceRatePercentage: 94,
      lastSessionDate: '2026-08-02',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000002',
      athleteId: 'a1010101-0000-0000-0000-000000000002',
      displayName: 'Lucía Fernández',
      email: 'lucia.f@example.com',
      primarySport: 'Triatlón Olímpico',
      activePlanName: 'Base Aeróbica Triatlón',
      complianceStatus: 'yellow',
      complianceRatePercentage: 75,
      lastSessionDate: '2026-08-01',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000003',
      athleteId: 'a1010101-0000-0000-0000-000000000003',
      displayName: 'Marc Torres',
      email: 'marc.torres@example.com',
      primarySport: 'Running 10K',
      activePlanName: 'Sub-40 10K Maratonina',
      complianceStatus: 'green',
      complianceRatePercentage: 88,
      lastSessionDate: '2026-08-03',
      contractStatus: 'active',
    },
    {
      id: 'c1010101-0000-0000-0000-000000000004',
      athleteId: 'a1010101-0000-0000-0000-000000000004',
      displayName: 'Elena Prieto',
      email: 'elena.prieto@example.com',
      primarySport: 'Trail Running',
      activePlanName: 'Ultra Trail Pirineos',
      complianceStatus: 'red',
      complianceRatePercentage: 42,
      lastSessionDate: '2026-07-28',
      contractStatus: 'active',
    },
  ],
};
