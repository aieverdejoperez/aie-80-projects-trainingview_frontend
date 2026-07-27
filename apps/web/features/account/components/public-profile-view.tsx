'use client';

// figma-frame: R021 (nodos Figma API 18975:55126, 18648:25171, 18308:12948)
// public-profile-view.tsx — Perfil de Atleta Pro maquetado 1:1 con la estructura exacta de Figma.

import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Icon,
  SportGlyph,
  type SportGlyphName,
} from '@/shared/ui';
import { useState } from 'react';
import type { PublicProfileViewProps } from './public-profile-view-props';

type ActiveTab = 'resumen' | 'sesiones' | 'social' | 'performance' | 'material';

interface WeekDayItem {
  d: string;
  n: string;
  glyph?: SportGlyphName;
  active?: boolean;
  hasCard?: boolean;
  tss?: string;
  faint?: boolean;
}

const FIGMA_WEEK_DAYS: WeekDayItem[] = [
  { d: 'L', n: '13', glyph: 'strength', hasCard: true, tss: '58 TSS' },
  { d: 'M', n: '14', glyph: 'swimming', hasCard: true, tss: '65 TSS' },
  { d: 'X', n: '15', faint: true },
  { d: 'J', n: '16', glyph: 'cycling', hasCard: true, tss: '120 TSS' },
  { d: 'V', n: '17', glyph: 'swimming', active: true, hasCard: true, tss: '85 TSS' },
  { d: 'S', n: '18', glyph: 'running', hasCard: true, tss: '92 TSS' },
  { d: 'D', n: '19', faint: true },
];

interface RecentActivity {
  id: string;
  title: string;
  sport: SportGlyphName;
  sportLabel: string;
  date: string;
  distance?: string;
  duration: string;
  metricLabel: string;
  metricValue: string;
  hrAvg?: string;
  kudosCount: number;
  commentsCount: number;
}

const RECENT_ACTIVITIES: RecentActivity[] = [
  {
    id: 'act-1',
    title: 'Tirada Larga Z2 · Control de Pulso & Cadencia',
    sport: 'running',
    sportLabel: 'Running',
    date: 'Ayer · 08:30',
    distance: '18,5 km',
    duration: '1h 35m',
    metricLabel: 'Ritmo medio',
    metricValue: '5:08 min/km',
    hrAvg: '144 ppm',
    kudosCount: 18,
    commentsCount: 3,
  },
  {
    id: 'act-2',
    title: 'Series de Potencia Z4 · Tramo Coll de Soller',
    sport: 'cycling',
    sportLabel: 'Ciclismo',
    date: 'Hace 3 días · 10:15',
    distance: '52,0 km',
    duration: '1h 48m',
    metricLabel: 'Potencia media',
    metricValue: '225 W',
    hrAvg: '158 ppm',
    kudosCount: 24,
    commentsCount: 5,
  },
  {
    id: 'act-3',
    title: 'Técnica de Crol & Intervalos 100m Z3',
    sport: 'swimming',
    sportLabel: 'Natación',
    date: 'Hace 5 días · 07:00',
    distance: '2.500 m',
    duration: '48m',
    metricLabel: 'Ritmo medio',
    metricValue: '1:55 /100m',
    kudosCount: 12,
    commentsCount: 1,
  },
];

export function PublicProfileView({
  profile,
  loading,
  error,
  pendingFollow,
  onToggleFollow,
}: PublicProfileViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).public_profile;
  const [activeTab, setActiveTab] = useState<ActiveTab>('resumen');

  if (loading) {
    return (
      <div className="w-full">
        <div className="h-[240px] animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="w-full rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-sm text-[color:var(--color-text-muted)]">
        {t.load_error}
      </div>
    );
  }

  const initials = (profile.display_name || profile.handle).slice(0, 2).toUpperCase();
  const location = [profile.city, profile.country].filter(Boolean).join(', ');

  return (
    <div
      data-page-id="PAGE-R021-public-profile"
      data-figma-frame="R021"
      className="mx-auto flex w-full max-w-[1184px] flex-col gap-6 px-4 py-2 sm:px-6"
    >
      {/* ========================================================================= */}
      {/* 1. HERO HEADER DE IDENTIDAD (FIGMA 18648:25171 & 18975:55126)             */}
      {/* ========================================================================= */}
      <Card className="overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        {/* Cover banner de marca */}
        <div className="relative h-36 w-full bg-[image:linear-gradient(135deg,var(--color-primary-deep),var(--color-surface-inset)_55%,color-mix(in_oklch,var(--color-primary)_25%,transparent))]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,var(--color-primary-soft),transparent_65%)] opacity-30" />
          <div className="absolute right-4 top-4 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)]/40 bg-[var(--color-surface)]/90 px-3 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
              Atleta Verificado
            </span>
          </div>
        </div>

        <CardBody className="relative px-6 pb-5 pt-0 sm:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            {/* Avatar & Identidad */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="relative -mt-14 h-24 w-24 shrink-0 rounded-[var(--radius-xl)] border-4 border-[var(--color-surface)] bg-[var(--color-surface)] shadow-[var(--shadow-md)] sm:h-28 sm:w-28">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name}
                    className="h-full w-full rounded-[var(--radius-lg)] object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-[var(--radius-lg)] bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] font-[family-name:var(--font-display)] text-3xl font-black text-white">
                    {initials}
                  </span>
                )}
                <span
                  className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-primary)]"
                  title="En activo"
                />
              </div>

              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-[family-name:var(--font-display)] text-2xl font-black tracking-tight text-[color:var(--color-text-strong)] sm:text-3xl">
                    {profile.display_name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[color:var(--color-text-muted)]">
                  <span className="font-mono font-semibold text-[color:var(--color-text-strong)]">
                    @{profile.handle}
                  </span>
                  {location && (
                    <span className="flex items-center gap-1">
                      <Icon name="map-pin" size={13} className="text-[var(--color-text-faint)]" />
                      {location}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[var(--color-text-faint)]">
                    <Icon name="calendar" size={13} />
                    Miembro desde 2026
                  </span>
                </div>
              </div>
            </div>

            {/* Acciones principales */}
            <div className="flex items-center gap-2">
              {!profile.is_self && (
                <Button
                  eventId="profile.public.follow"
                  eventProps={{
                    action: profile.is_following ? 'unfollow' : 'follow',
                  }}
                  variant={profile.is_following ? 'secondary' : 'primary'}
                  size="md"
                  loading={pendingFollow}
                  onClick={onToggleFollow}
                  className="rounded-full px-6 font-semibold"
                >
                  {profile.is_following ? (
                    <>
                      <Icon name="check" size={16} />
                      {t.following}
                    </>
                  ) : (
                    <>
                      <Icon name="plus" size={16} />
                      {t.follow}
                    </>
                  )}
                </Button>
              )}

              <Button
                eventId="profile.public.follow"
                eventProps={{ action: 'share' }}
                variant="secondary"
                size="md"
                className="rounded-full border-[var(--color-border)] px-3 text-[color:var(--color-text-strong)] hover:bg-[var(--color-surface-muted)]"
              >
                <Icon name="share-2" size={16} />
              </Button>
            </div>
          </div>

          {/* Sub-navegación Canónica de Pestañas (Figma 18648:25171) */}
          <div className="mt-6 flex items-center gap-1 border-t border-[var(--color-border-soft)] pt-3 overflow-x-auto scrollbar-none">
            {[
              { id: 'resumen', label: 'Resumen' },
              { id: 'sesiones', label: 'Sesiones' },
              { id: 'social', label: 'Social' },
              { id: 'performance', label: 'Performance' },
              { id: 'material', label: 'Material' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* ========================================================================= */}
      {/* 2. KPIS Y RESUMEN ESTADÍSTICO (FIGMA 18975:55152 & 18308:12948)           */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Sesiones Semana */}
        <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
          <CardBody className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                SESIONES ESTA SEMANA
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-strong)]">
                ▲ +1
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-3xl font-black text-[color:var(--color-text-strong)]">
                4/6
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">completadas</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
              <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: '67%' }} />
            </div>
            <span className="text-2xs font-medium text-[var(--color-text-faint)]">
              Objetivo semanal · 67%
            </span>
          </CardBody>
        </Card>

        {/* KPI 2: Carga TSS */}
        <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
          <CardBody className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                CARGA (TSS)
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-strong)]">
                ▲ +8%
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-3xl font-black text-[color:var(--color-text-strong)]">
                420
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">Uds</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
              <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: '93%' }} />
            </div>
            <span className="text-2xs font-medium text-[var(--color-text-faint)]">
              Objetivo 450 · 93% (Zona óptima)
            </span>
          </CardBody>
        </Card>

        {/* KPI 3: Tiempo Total */}
        <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
          <CardBody className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                TIEMPO TOTAL
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-strong)]">
                ▲ +45m
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-3xl font-black text-[color:var(--color-text-strong)]">
                8h 32m
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">acumuladas</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
              <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: '85%' }} />
            </div>
            <span className="text-2xs font-medium text-[var(--color-text-faint)]">
              Meta 10h · 85%
            </span>
          </CardBody>
        </Card>

        {/* KPI 4: Racha Actual */}
        <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
          <CardBody className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                RACHA ACTUAL
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-strong)]">
                ▲ +1
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-3xl font-black text-[color:var(--color-text-strong)]">
                23
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">días consecutivos</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
              <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: '68%' }} />
            </div>
            <span className="text-2xs font-medium text-[var(--color-text-faint)]">
              Récord 34 días · 68%
            </span>
          </CardBody>
        </Card>
      </div>

      {/* ========================================================================= */}
      {/* 3. FILA SEMANAL CANÓNICA FIGMA (19032-15585 / 18308-12948)                 */}
      {/* ========================================================================= */}
      <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
        <CardHeader className="flex flex-row items-center justify-between pb-2 pt-5 px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
              <Icon name="calendar" size={18} />
            </span>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
                Planificador Semanal · FASE DE CARGA (Semana 3 de 4)
              </h2>
              <p className="text-xs text-[var(--color-text-faint)]">
                420 / 450 Uds · Al ritmo actual completas la semana el sábado
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
            Semana 32
          </span>
        </CardHeader>
        <CardBody className="px-6 pb-6 pt-2">
          <div className="flex items-stretch gap-2">
            {FIGMA_WEEK_DAYS.map((day) => {
              const isCard = day.hasCard;
              const isActive = day.active;

              return (
                <div
                  key={`${day.d}-${day.n}`}
                  className={`flex min-w-0 flex-1 flex-col items-center justify-between gap-2.5 py-4 transition-all ${
                    isActive
                      ? 'rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] px-1 shadow-[var(--shadow-xs)]'
                      : isCard
                        ? 'rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-1'
                        : 'px-1'
                  }`}
                >
                  {/* Icon Header */}
                  <div className="flex h-6 w-6 items-center justify-center">
                    {day.glyph ? (
                      <SportGlyph
                        name={day.glyph}
                        size={20}
                        className={
                          isActive
                            ? 'text-[color:var(--color-text-strong)]'
                            : day.faint || !isCard
                              ? 'text-[color:var(--color-text-faint)]'
                              : 'text-[color:var(--color-text-strong)]'
                        }
                      />
                    ) : null}
                  </div>

                  {/* Day Letter */}
                  <span
                    className={`font-[family-name:var(--font-body)] text-xs font-bold ${
                      isActive
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text-faint)]'
                    }`}
                  >
                    {day.d}
                  </span>

                  {/* Day Number */}
                  {isActive ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)] font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-on-primary)] shadow-[var(--shadow-sm)]">
                      {day.n}
                    </span>
                  ) : (
                    <span
                      className={`flex h-8 w-8 items-center justify-center font-[family-name:var(--font-display)] text-base ${
                        day.faint
                          ? 'font-medium text-[color:var(--color-text-faint)]'
                          : 'font-extrabold text-[color:var(--color-text-strong)]'
                      }`}
                    >
                      {day.n}
                    </span>
                  )}

                  {/* TSS Load Badge */}
                  {day.tss ? (
                    <span className="text-2xs font-semibold text-[var(--color-text-muted)]">
                      {day.tss}
                    </span>
                  ) : (
                    <span className="text-2xs opacity-0">-</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* ========================================================================= */}
      {/* 4. TEMPORADA ACTUAL Y OBJETIVO DE COMPETICIÓN (FIGMA 19002:17468)          */}
      {/* ========================================================================= */}
      <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
        <CardHeader className="flex flex-row items-center justify-between pb-2 pt-5 px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
              <Icon name="trophy" size={18} />
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
              Temporada Actual · Maratón de Valencia 2026
            </h2>
          </div>
          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
            52 semanas tot.
          </span>
        </CardHeader>
        <CardBody className="px-6 pb-6 pt-2">
          <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-soft)] bg-[var(--color-surface-muted)]/50 p-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-black text-[color:var(--color-text-strong)]">
                  Maratón de Valencia · 42,195 km
                </h3>
                <span className="text-xs text-[var(--color-text-muted)]">
                  Domingo 29 nov 2026 · Valencia, España
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                  Objetivo:
                </span>
                <span className="rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-black text-[color:var(--color-text-strong)]">
                  Sub 2:45
                </span>
              </div>
            </div>

            {/* Macro Phase Progress Bar */}
            <div className="flex flex-col gap-1.5 pt-2">
              <div className="flex items-center justify-between text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                <span>Base</span>
                <span className="text-[color:var(--color-text-strong)]">Construcción (HOY · Sem 8 de 16)</span>
                <span>Pico</span>
                <span>Taper</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-inset)]">
                <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: '50%' }} />
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ========================================================================= */}
      {/* 5. ACTIVIDAD RECIENTE (18682:59009) & INSIGNIAS / RED                     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Feed de Actividades (2 cols) */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
              Actividades Recientes
            </h2>
            <span className="text-xs font-semibold text-[var(--color-text-muted)]">
              {profile.workouts_count} entrenamientos registrados
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {RECENT_ACTIVITIES.map((act) => (
              <Card
                key={act.id}
                className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)] transition-all hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-sm)]"
              >
                <CardBody className="flex flex-col gap-3.5 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)] border border-[var(--color-border)]/40">
                        <SportGlyph name={act.sport} size={22} />
                      </span>
                      <div className="flex flex-col">
                        <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[color:var(--color-text-strong)]">
                          {act.title}
                        </h3>
                        <span className="text-2xs text-[var(--color-text-faint)]">
                          {act.sportLabel} · {act.date}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Strip de métricas de la actividad (18682:59051) */}
                  <div className="grid grid-cols-3 gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]/60 p-3 text-center border border-[var(--color-border-soft)]">
                    {act.distance && (
                      <div className="flex flex-col">
                        <span className="text-2xs text-[var(--color-text-faint)]">DISTANCIA</span>
                        <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[color:var(--color-text-strong)]">
                          {act.distance}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-2xs text-[var(--color-text-faint)]">TIEMPO</span>
                      <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[color:var(--color-text-strong)]">
                        {act.duration}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-2xs text-[var(--color-text-faint)]">
                        {act.metricLabel.toUpperCase()}
                      </span>
                      <span className="font-[family-name:var(--font-display)] text-sm font-bold text-[color:var(--color-text-strong)]">
                        {act.metricValue}
                      </span>
                    </div>
                  </div>

                  {/* Interacción de Comunidad */}
                  <div className="flex items-center justify-between border-t border-[var(--color-border-soft)] pt-3 text-xs text-[var(--color-text-muted)]">
                    <div className="flex items-center gap-5">
                      <span className="flex items-center gap-1.5 font-medium hover:text-[color:var(--color-text-strong)] cursor-pointer">
                        <Icon name="heart" size={15} className="text-[var(--color-text-faint)]" />
                        {act.kudosCount} kudos
                      </span>
                      <span className="flex items-center gap-1.5 font-medium hover:text-[color:var(--color-text-strong)] cursor-pointer">
                        <Icon
                          name="message-square"
                          size={15}
                          className="text-[var(--color-text-faint)]"
                        />
                        {act.commentsCount} comentarios
                      </span>
                    </div>
                    <span className="text-2xs font-semibold text-[var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] cursor-pointer">
                      Ver análisis detallado →
                    </span>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>

        {/* Columna Derecha — Medallas & Red */}
        <div className="flex flex-col gap-5">
          {/* Medallero */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
                Insignias & Medallas
              </h2>
              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                {profile.badges.length} activas
              </span>
            </div>

            <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
              <CardBody className="flex flex-col gap-3 p-5">
                <ul className="flex flex-col gap-2.5">
                  {profile.badges.map((badge) => (
                    <li
                      key={badge.code}
                      className="flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-border-soft)] bg-[var(--color-surface-muted)]/50 p-3 transition-colors hover:border-[var(--color-primary)]/40"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-xl shadow-[var(--shadow-xs)]">
                        {badge.icon === 'rocket' ? '🚀' : '🏆'}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                          {badge.label}
                        </span>
                        <span className="text-2xs text-[var(--color-text-faint)]">
                          Logro verificado de comunidad
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </div>

          {/* Red de Atletas */}
          <div className="flex flex-col gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
              Red Atleta
            </h2>
            <Card className="border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xs)]">
              <CardBody className="grid grid-cols-2 gap-3 p-5 text-center">
                <div className="flex flex-col rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]/60 p-3.5 border border-[var(--color-border-soft)]">
                  <span className="font-[family-name:var(--font-display)] text-2xl font-black text-[color:var(--color-text-strong)]">
                    {profile.followers_count.toLocaleString('es-ES')}
                  </span>
                  <span className="text-2xs text-[var(--color-text-faint)]">Seguidores</span>
                </div>
                <div className="flex flex-col rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]/60 p-3.5 border border-[var(--color-border-soft)]">
                  <span className="font-[family-name:var(--font-display)] text-2xl font-black text-[color:var(--color-text-strong)]">
                    {profile.following_count.toLocaleString('es-ES')}
                  </span>
                  <span className="text-2xs text-[var(--color-text-faint)]">Siguiendo</span>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
