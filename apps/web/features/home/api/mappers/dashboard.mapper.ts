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
        sport: act.sportDisciplineId || 'swimming',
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
        sport: a.sportDisciplineId || undefined,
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

  let week = null;
  if (dto.week && dto.week.days) {
    const days = dto.week.days.map((d) => {
      const date = d.date ? new Date(d.date) : new Date();
      return {
        label: new Intl.DateTimeFormat('es-ES', { weekday: 'narrow' }).format(date).toUpperCase(),
        num: date.getDate(),
        today: date.toDateString() === referenceDate.toDateString(),
        done: (d.completedActivities || 0) > 0,
        sportIcon: 'session',
      };
    });
    week = {
      days,
      nextLabel: 'Próxima',
      nextTitle: 'Sesión',
      volume: dto.week.days.map((d) => Math.min(100, d.durationMinutes || 0)),
      sessions: `${dto.week.completedActivities || 0} / ${dto.week.plannedActivities || 0}`,
      time: `${Math.floor((dto.week.durationMinutes || 0) / 60)}h ${(dto.week.durationMinutes || 0) % 60}m`,
      load: '-',
      planPct: dto.week.adherencePct || 0,
      trend: null,
    };
  }

  const devices = (dto.devices || []).map((d) => ({
    id: d.provider || 'unknown',
    icon: d.provider?.toLowerCase().includes('garmin') ? 'watch' : 'share-2',
    name: d.provider || 'Dispositivo',
    detail: d.lastSyncAtUtc ? 'Sincronizado' : 'Conectado',
    connected: !!d.connected,
  }));

  const objectives = (dto.objectives || []).map((o, i) => ({
    id: o.objectiveId || `obj-${i}`,
    label: o.name || 'Objetivo',
    pct: 0,
    caption: o.date ? new Date(o.date).toLocaleDateString('es-ES') : '',
    detail: o.location || '',
  }));

  const feed = ((dto.feed as any[]) || []).map((f: any, i: number) => ({
    id: f?.id || `feed-${i}`,
    author: f?.author || 'Atleta',
    initials: f?.initials || 'AT',
    meta: f?.meta || '',
    title: f?.title || 'Actividad',
    metrics: f?.metrics || [],
    series: f?.series || [50, 50, 50],
    likes: f?.likes || 0,
    comments: f?.comments || 0,
    color: f?.color || 'var(--color-primary)',
  }));

  const messages = ((dto.messages as any[]) || []).map((m: any, i: number) => ({
    id: m?.id || `msg-${i}`,
    from: m?.from || 'Coach',
    initials: m?.initials || 'CO',
    tag: m?.tag || '',
    preview: m?.preview || '',
    time: m?.time || '',
    unread: !!m?.unread,
    attachment: m?.attachment,
  }));

  let trainingLoad = null;
  if (dto.trainingLoad) {
    const tl = dto.trainingLoad as any;
    trainingLoad = {
      rangeLabel: tl.rangeLabel || 'Últimos 30 días',
      neuromuscular: tl.neuromuscular || [],
      cardiovascular: tl.cardiovascular || [],
      metabolic: tl.metabolic || [],
      forma: tl.forma || '0',
      fatiga: tl.fatiga || '0',
      estado: tl.estado || '0',
      estadoTag: tl.estadoTag || '',
      ratio: tl.ratio,
      ratioTag: tl.ratioTag,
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
    trainingLoad,
    feed,
    week,
    messages,
    objectives,
    challenge: null,
    achievements: [],
    devices,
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
