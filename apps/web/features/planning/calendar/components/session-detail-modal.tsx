'use client';

import {
  Alert,
  Button,
  KpiStrip,
  Spinner,
  SportGlyph,
  type SportGlyphName,
  TabBar,
  tabPanelProps,
} from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { useSportPresentationResolver } from '../lib/sport-presentation';
import { SessionDetailGraficaTab } from './session-detail-tabs/session-detail-grafica-tab';
import { SessionDetailMaterialTab } from './session-detail-tabs/session-detail-material-tab';
import { SessionDetailPerformanceTab } from './session-detail-tabs/session-detail-performance-tab';
import { SessionDetailResumenTab } from './session-detail-tabs/session-detail-resumen-tab';
import { SessionDetailSesionesTab } from './session-detail-tabs/session-detail-sesiones-tab';
import { SessionDetailSikuTab } from './session-detail-tabs/session-detail-siku-tab';
import { SessionDetailSocialTab } from './session-detail-tabs/session-detail-social-tab';
import { SessionDetailTrayectoTab } from './session-detail-tabs/session-detail-trayecto-tab';
import { useSessionDetail } from './session-detail-ui-mock';
import type { SessionDetailDto } from './session-detail-ui-types';

type ActivityDetailTab =
  | 'resumen'
  | 'siku'
  | 'sesiones'
  | 'social'
  | 'trayecto'
  | 'grafica'
  | 'performance'
  | 'material';

interface SessionDetailModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export function SessionDetailModal({ open, onClose, sessionId }: SessionDetailModalProps) {
  const [activeTab, setActiveTab] = useState<ActivityDetailTab>('resumen');
  const { data: session, isLoading, isError } = useSessionDetail(sessionId);
  const resolveSport = useSportPresentationResolver();

  if (!open) return null;

  const fallbackSession: SessionDetailDto = {
    sessionId: sessionId || '',
    title: 'Sesión de entrenamiento',
    category: 'General',
    sport: 'cycling',
    dateFormatted: '',
    scheduledAtUtc: '',
    durationMinutes: 0,
    durationFormatted: '0m',
    intensityLevel: 0,
    intensityLabel: '',
    status: 'scheduled',
    description: null,
    zones: [],
    metrics: {},
  };

  const currentSession = session || fallbackSession;
  const sportPresentation = resolveSport(currentSession.sport);
  const sportName: SportGlyphName = (sportPresentation.sport || 'cycling') as SportGlyphName;
  const sportColor = sportPresentation.sportColor || 'var(--color-text-strong)';

  const getMetricsForSport = () => {
    switch (sportName) {
      case 'running':
      case 'trail':
        return [
          {
            label: 'DISTANCIA',
            val: currentSession.metrics?.distanceKm
              ? `${currentSession.metrics.distanceKm} km`
              : '12,5 km',
          },
          { label: 'TIEMPO', val: currentSession.durationFormatted || '52:40' },
          { label: 'RITMO MEDIO', val: '4:12 min/km' },
          {
            label: 'DESNIVEL',
            val: currentSession.metrics?.elevationGainM
              ? `${currentSession.metrics.elevationGainM} m`
              : '185 m',
          },
          {
            label: 'FC MEDIA',
            val: currentSession.metrics?.avgHrBpm
              ? `${currentSession.metrics.avgHrBpm} ppm`
              : '158 ppm',
          },
        ];
      case 'swimming':
        return [
          { label: 'DISTANCIA', val: '2.500 m' },
          { label: 'TIEMPO', val: currentSession.durationFormatted || '45:00' },
          { label: 'RITMO MEDIO', val: '1:24 /100m' },
          { label: 'SWOLF', val: '32' },
          {
            label: 'FC MEDIA',
            val: currentSession.metrics?.avgHrBpm
              ? `${currentSession.metrics.avgHrBpm} ppm`
              : '142 ppm',
          },
        ];
      case 'strength':
        return [
          { label: 'EJERCICIOS', val: '8' },
          { label: 'TIEMPO', val: currentSession.durationFormatted || '1h 15m' },
          { label: 'SERIES TOTALES', val: '24' },
          { label: 'VOLUMEN TOTAL', val: '4.250 kg' },
          { label: 'RPE MEDIO', val: '8 / 10' },
        ];
      default:
        return [
          {
            label: 'DISTANCIA',
            val: currentSession.metrics?.distanceKm
              ? `${currentSession.metrics.distanceKm} km`
              : '67,97 km',
          },
          { label: 'TIEMPO', val: currentSession.durationFormatted || '2:40:13' },
          {
            label: 'VEL. MEDIA',
            val: currentSession.metrics?.avgSpeedKmh
              ? `${currentSession.metrics.avgSpeedKmh} km/h`
              : '25,5 km/h',
          },
          {
            label: 'POTENCIA',
            val: currentSession.metrics?.avgPowerWatts
              ? `${currentSession.metrics.avgPowerWatts} W`
              : '167 W',
          },
          {
            label: 'FC MEDIA',
            val: currentSession.metrics?.avgHrBpm
              ? `${currentSession.metrics.avgHrBpm} ppm`
              : '148 ppm',
          },
        ];
    }
  };

  const currentMetrics = getMetricsForSport();

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        {/* Backdrop sutil semi-transparente y desenfocado para ver el mes detrás */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[94vh] h-[94vh] w-[min(1140px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* FIXED / STICKY HEADER SECTION (Does not scroll with tab content) */}
          <div className="shrink-0 z-20 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-6 pt-4 pb-2 lg:px-8 flex flex-col gap-2.5">
            {/* Row 1: Title, Author, Date & Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex size-10 items-center justify-center rounded-full text-[color:var(--color-on-zone)] shadow-2xs shrink-0 transition-colors"
                  style={{ backgroundColor: sportColor }}
                >
                  <SportGlyph name={sportName} size={20} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <Dialog.Title className="text-lg sm:text-xl font-black text-[color:var(--color-text-strong)] tracking-tight leading-tight">
                    {currentSession.title || 'Palma de Mallorca Cycling'}
                  </Dialog.Title>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                    <span className="flex size-5 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-3xs font-black text-[color:var(--color-surface-inverse)] shrink-0">
                      MV
                    </span>
                    <span className="text-[color:var(--color-text-strong)] font-bold">
                      Martí Verdejo Amengual
                    </span>
                    <span>·</span>
                    <span>{currentSession.dateFormatted || 'Sáb 26 Oct 2024 · 08:44'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  eventId="planning.calendar.session_detail.share_activity"
                  variant="ghost"
                  size="sm"
                  title="Compartir"
                  className="flex size-8.5 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <Share2 size={14} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.close"
                  variant="ghost"
                  size="sm"
                  title="Descargar FIT/GPX"
                  className="flex size-8.5 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <Download size={14} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.close"
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  title="Cerrar"
                  className="flex size-8.5 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <X size={16} />
                </Button>
              </div>
            </div>

            {/* Row 2: pestañas del detalle */}
            <TabBar
              id="session-detail"
              ariaLabel="Secciones de la actividad"
              eventId="planning.session.tab.select"
              value={activeTab}
              onChange={(key) => setActiveTab(key as ActivityDetailTab)}
              tabs={[
                { key: 'resumen', label: 'Resumen' },
                { key: 'siku', label: 'Siku' },
                { key: 'sesiones', label: 'Sesiones' },
                { key: 'social', label: 'Social' },
                { key: 'trayecto', label: 'Trayecto' },
                { key: 'grafica', label: 'Gráfica' },
                { key: 'performance', label: 'Performance' },
                { key: 'material', label: 'Material' },
              ]}
            />

            {/* Row 3: métricas */}
            <KpiStrip
              ariaLabel="Métricas de la actividad"
              items={currentMetrics.map((m) => ({
                key: m.label,
                label: m.label,
                value: m.val,
              }))}
            />
          </div>

          {/* SCROLLABLE TAB CONTENT BODY */}
          <div
            {...tabPanelProps('session-detail', activeTab)}
            className="flex-1 overflow-y-auto p-4 pt-3.5 lg:p-6 lg:pt-4 flex flex-col gap-4"
          >
            {isLoading && (
              <div className="flex items-center justify-center py-4 gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                <Spinner size="sm" />
                <span>Cargando datos de la sesión…</span>
              </div>
            )}
            {isError && (
              <Alert tone="warn">
                No se pudieron obtener todos los datos de esta sesión desde el servidor. Mostrando
                la información disponible.
              </Alert>
            )}
            {activeTab === 'resumen' && (
              <SessionDetailResumenTab
                session={currentSession}
                sportName={sportName}
                sportColor={sportColor}
              />
            )}
            {activeTab === 'siku' && (
              <SessionDetailSikuTab
                sportName={sportName}
                sportColor={sportColor}
                sessionId={currentSession.sessionId}
              />
            )}
            {activeTab === 'sesiones' && (
              <SessionDetailSesionesTab sportName={sportName} sportColor={sportColor} />
            )}
            {activeTab === 'social' && <SessionDetailSocialTab />}
            {activeTab === 'trayecto' && <SessionDetailTrayectoTab sportColor={sportColor} />}
            {activeTab === 'grafica' && (
              <SessionDetailGraficaTab session={currentSession} sportColor={sportColor} />
            )}
            {activeTab === 'performance' && <SessionDetailPerformanceTab />}
            {activeTab === 'material' && <SessionDetailMaterialTab />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
