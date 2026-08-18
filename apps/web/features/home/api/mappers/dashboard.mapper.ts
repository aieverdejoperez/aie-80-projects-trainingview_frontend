import type { GetApiV1HomeDashboardResponse } from '@/lib/api/generated/app-api/home/home.zod';
import type { z } from 'zod';
import type { HomeDashboardResponse } from '../contracts/dashboard.contract';

type DtoType = z.infer<typeof GetApiV1HomeDashboardResponse>;

export function mapHomeDashboard(dto: DtoType): HomeDashboardResponse {
  const user = dto.user;
  const userName = user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Atleta';
  const initials = user?.initials || 'AT';

  // Formatear la fecha para el greeting ("Sábado 18 de abril")
  const referenceDate = dto.referenceDate ? new Date(dto.referenceDate) : new Date();
  const formatter = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  let dateLabel = formatter.format(referenceDate);
  // Capitalizar primer caracter (p.ej. "Sábado")
  dateLabel = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

  // Semana de la temporada, si aplica
  if (dto.activeSeason?.name) {
    dateLabel += ` · ${dto.activeSeason.name}`;
  }

  const streakDays = dto.streak?.currentDays || 0;

  // Stats
  const stats = [];
  if (dto.period) {
    const period = dto.period;
    const rawPct = period.adherencePct ?? 0;
    const adherencePct = Math.min(100, Math.max(0, Math.round(rawPct > 1 ? rawPct : rawPct * 100)));
    stats.push({
      key: 'sessions_period',
      label: 'Sesiones completadas',
      icon: 'calendar',
      value: `${period.completedActivities || 0}/${period.plannedActivities || 0}`,
      delta: null,
      deltaTone: 'neutral' as const,
      progressPct: adherencePct,
      caption: `Cumplimiento · ${adherencePct}%`,
    });

    stats.push({
      key: 'duration_period',
      label: 'Tiempo entrenado',
      icon: 'clock',
      value: period.durationMinutes
        ? `${Math.floor(period.durationMinutes / 60)}h ${period.durationMinutes % 60}m`
        : '0h 0m',
      delta: null,
      deltaTone: 'neutral' as const,
      progressPct: 0,
      caption: 'Periodo actual',
    });
  }

  stats.push({
    key: 'streak',
    label: 'Racha actual',
    icon: 'flame',
    value: streakDays.toString(),
    delta: null,
    deltaTone: 'neutral' as const,
    progressPct: 0,
    caption: dto.streak?.bestDays ? `Récord ${dto.streak.bestDays} días` : 'Sigue así',
    unit: 'días',
  });

  // Mapeo de todaySession y todaySchedule
  let todaySession = null;
  const todaySchedule = [];
  if (dto.todayActivities && dto.todayActivities.length > 0) {
    const act = dto.todayActivities[0];
    if (act) {
      todaySession = {
        sport: act.title || 'Actividad',
        sportColor: 'var(--color-primary-base)',
        sportIcon: 'session',
        title: act.title || 'Sesión programada',
        planLabel: act.plan?.description || '',
        coachInitials: null,
        timeLabel: act.startAtUtc
          ? `HOY · ${new Date(act.startAtUtc).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
          : 'HOY',
        metrics: [
          {
            label: 'Duración',
            value: act.durationMinutes ? `${act.durationMinutes} min` : '—',
          },
          ...(act.plan?.distanceKm
            ? [{ label: 'Distancia', value: `${act.plan.distanceKm} km` }]
            : []),
        ],
        structure: act.plan?.zones?.map((z) => Math.min(100, Math.max(0, z.minutes || 0))) || [],
        structureLabel: 'Estructura de sesión',
      };
    }

    for (let i = 0; i < dto.todayActivities.length; i++) {
      const a = dto.todayActivities[i];
      if (!a) continue;

      const startDate = a.startAtUtc ? new Date(a.startAtUtc) : null;
      let timeLabel = 'HOY';
      if (startDate && a.durationMinutes) {
        const end = new Date(startDate.getTime() + a.durationMinutes * 60000);
        timeLabel = `${startDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
      } else if (startDate) {
        timeLabel = startDate.toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      todaySchedule.push({
        id: a.activityId || `act-${i}`,
        title: a.title || 'Sesión programada',
        timeLabel,
        color: 'var(--color-primary)',
      });
    }
  }

  // Mapeo de season
  let season = null;
  if (dto.activeSeason) {
    const s = dto.activeSeason;
    const daysLeft = s.endDateExclusive
      ? Math.max(
          0,
          Math.ceil(
            (new Date(s.endDateExclusive).getTime() - referenceDate.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : 0;
    season = {
      id: s.seasonId || 'season-1',
      name: s.name || 'Temporada',
      goalLabel: null,
      dateLabel: s.endDateExclusive ? `Faltan ${daysLeft} días` : '',
      daysLeft: daysLeft,
      phases: [{ label: 'Fase actual', weight: 100 }],
      phaseIndex: 0,
      weekLabel: 'Semana activa',
      weekCounter: '',
      progressLabel: 'Progreso',
      progressPct: 0,
      readiness: null,
    };
  }

  return {
    userName,
    initials,
    greeting: {
      title: `Hola, ${user?.firstName || 'Atleta'}`,
      dateLabel,
      streakDays,
      streakLabel: 'RACHA ACTUAL',
    },
    siku: null,
    stats,
    todaySession,
    todaySchedule,
    referenceDate: dto.referenceDate ?? undefined,
    season,
    trainingLoad: null,
    feed: [],
    week: null,
    messages: [],
    objectives: [],
    challenge: null,
    achievements: [],
    devices: [],
    performance: null,
    coachAthletes: null,
    business: null,
    nextEvent: null,
    community: null,
    nextSession: null,
    coach: null,
    recentActivity: [],
    groupHighlight: null,
    challenges: [],
  };
}
