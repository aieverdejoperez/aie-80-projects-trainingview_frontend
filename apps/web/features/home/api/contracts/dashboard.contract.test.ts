// Tests de contrato — home/dashboard.contract.ts
//
// La fixture home-dashboard.json es la respuesta del dashboard que sirve MSW; debe
// parsear HomeDashboardResponseSchema sin tocar. Golden + blindaje strict (a nivel
// de respuesta y de stat card anidada). No hay request schema (GET sin params).

import { describe, expect, it } from 'vitest';

import dashboardFixture from '../mocks/fixtures/home-dashboard.json';
import {
  HomeDashboardResponseSchema,
  HomeStatSchema,
  mapBackendHomeDashboardDtoToResponse,
} from './dashboard.contract';

describe('home · dashboard.contract', () => {
  describe('HomeDashboardResponseSchema (golden)', () => {
    it('parsea la fixture home-dashboard.json sin lanzar', () => {
      expect(() => HomeDashboardResponseSchema.parse(dashboardFixture)).not.toThrow();
    });

    it('conserva todas las stat cards de la fixture', () => {
      const parsed = HomeDashboardResponseSchema.parse(dashboardFixture);
      expect(parsed.stats).toHaveLength(dashboardFixture.stats.length);
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() =>
        HomeDashboardResponseSchema.parse({ ...dashboardFixture, __extra: 1 }),
      ).toThrow();
    });

    it('rechaza un campo inesperado en una stat card (`.strict()`)', () => {
      const [firstStat] = dashboardFixture.stats;
      expect(() => HomeStatSchema.parse({ ...firstStat, __extra: 1 })).toThrow();
    });
  });

  describe('BackendHomeDashboardDtoSchema (real backend endpoint)', () => {
    it('mapea correctamente una respuesta real del backend DTO a HomeDashboardResponse', () => {
      const mockBackendDto = {

        generatedAtUtc: '2026-08-03T10:00:00Z',
        referenceDate: '2026-08-03',
        user: {
          userId: 'usr-1',
          firstName: 'Pedro',
          lastName: 'González',
          initials: 'PG',
          timeZone: 'Europe/Madrid',
        },
        streak: { currentDays: 3, bestDays: 7 },
        period: {
          days: 7,
          fromDate: '2026-07-27',
          toDate: '2026-08-03',
          activities: 4,
          plannedActivities: 5,
          completedActivities: 4,
          durationMinutes: 240,
          distanceMeters: 35000,
          adherencePct: 80,
          previousActivities: 3,
          previousCompletedActivities: 3,
          previousDurationMinutes: 180,
          previousDistanceMeters: 25000,
        },
        todayActivities: [
          {
            activityId: 'act-1',
            sportDisciplineId: 'running',
            title: 'Z2 Run',
            status: 'planned',
            scheduled: true,
            startAtUtc: '2026-08-03T18:00:00Z',
            durationMinutes: 45,
            plan: {
              type: 'Endurance',
              intensity: 'moderate',
              description: 'Rodaje Z2',
              durationMinutes: 45,
              distanceKm: 8.5,
              zones: [{ zone: 'Z2', minutes: 45 }],
            },
          },
        ],
        week: {
          weekStart: '2026-07-27',
          weekEnd: '2026-08-02',
          activities: 4,
          plannedActivities: 5,
          completedActivities: 4,
          durationMinutes: 240,
          distanceMeters: 35000,
          adherencePct: 80,
          days: [
            {
              date: '2026-08-03',
              activities: 1,
              plannedActivities: 1,
              completedActivities: 1,
              durationMinutes: 45,
              distanceMeters: 8500,
              sportDisciplineIds: ['running'],
            },
          ],
        },
        trainingLoad: null,
        activeSeason: null,
        objectives: [],
        coach: null,
        devices: [],
        feed: [],
        messages: [],
        achievements: [],
        challenges: [],
      };

      const mapped = mapBackendHomeDashboardDtoToResponse(mockBackendDto);

      expect(mapped.userName).toBe('Pedro González');
      expect(mapped.initials).toBe('PG');
      expect(mapped.greeting.streakDays).toBe(3);
      expect(mapped.stats).toHaveLength(4);
      expect(mapped.todaySession?.title).toBe('Z2 Run');
    });
  });
});

