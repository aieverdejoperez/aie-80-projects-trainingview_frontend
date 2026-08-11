'use client';

import { cn } from '@/lib/utils/cn';
import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Activity,
  Download,
  Flame,
  Layers,
  List,
  Route,
  Settings,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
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
  const { data: session } = useSessionDetail(sessionId);

  if (!session) return null;

  if (!open) return null;

  const resolveSport = useSportPresentationResolver();
  const sportPresentation = resolveSport(session?.sport);
  const sportName: SportGlyphName = (sportPresentation.sport || 'cycling') as SportGlyphName;
  const sportColor = sportPresentation.sportColor || 'var(--color-text-strong)';

  const getMetricsForSport = () => {
    switch (sportName) {
      case 'running':
      case 'trail':
        return [
          {
            label: 'DISTANCIA',
            val: session?.metrics.distanceKm ? `${session.metrics.distanceKm} km` : '12,5 km',
          },
          { label: 'TIEMPO', val: session?.durationFormatted || '52:40' },
          { label: 'RITMO MEDIO', val: '4:12 min/km' },
          {
            label: 'DESNIVEL',
            val: session?.metrics.elevationGainM ? `${session.metrics.elevationGainM} m` : '185 m',
          },
          {
            label: 'FC MEDIA',
            val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '158 ppm',
          },
        ];
      case 'swimming':
        return [
          { label: 'DISTANCIA', val: '2.500 m' },
          { label: 'TIEMPO', val: session?.durationFormatted || '45:00' },
          { label: 'RITMO MEDIO', val: '1:24 /100m' },
          { label: 'SWOLF', val: '32' },
          {
            label: 'FC MEDIA',
            val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '142 ppm',
          },
        ];
      case 'strength':
        return [
          { label: 'EJERCICIOS', val: '8' },
          { label: 'TIEMPO', val: session?.durationFormatted || '1h 15m' },
          { label: 'SERIES TOTALES', val: '24' },
          { label: 'VOLUMEN TOTAL', val: '4.250 kg' },
          { label: 'RPE MEDIO', val: '8 / 10' },
        ];
      default:
        return [
          {
            label: 'DISTANCIA',
            val: session?.metrics.distanceKm ? `${session.metrics.distanceKm} km` : '67,97 km',
          },
          { label: 'TIEMPO', val: session?.durationFormatted || '2:40:13' },
          {
            label: 'VEL. MEDIA',
            val: session?.metrics.avgSpeedKmh ? `${session.metrics.avgSpeedKmh} km/h` : '25,5 km/h',
          },
          {
            label: 'POTENCIA',
            val: session?.metrics.avgPowerWatts ? `${session.metrics.avgPowerWatts} W` : '167 W',
          },
          {
            label: 'FC MEDIA',
            val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '148 ppm',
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
                    {session?.title || 'Palma de Mallorca Cycling'}
                  </Dialog.Title>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                    <span className="flex size-5 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-3xs font-black text-[color:var(--color-surface-inverse)] shrink-0">
                      MV
                    </span>
                    <span className="text-[color:var(--color-text-strong)] font-bold">
                      Martí Verdejo Amengual
                    </span>
                    <span>·</span>
                    <span>{session?.dateFormatted || 'Sáb 26 Oct 2024 · 08:44'}</span>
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

            {/* Row 2: Subheader Pill Tabs Bar (Sleek Figma Capsules 1:1, Tightened Spacing) */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {[
                { id: 'resumen', label: 'Resumen', icon: List },
                { id: 'siku', label: 'Siku', icon: Sparkles },
                { id: 'sesiones', label: 'Sesiones', icon: Layers },
                { id: 'social', label: 'Social', icon: Users },
                { id: 'trayecto', label: 'Trayecto', icon: Route },
                { id: 'grafica', label: 'Gráfica', icon: Activity },
                { id: 'performance', label: 'Performance', icon: Flame },
                { id: 'material', label: 'Material', icon: Settings },
              ].map((tab) => {
                const active = activeTab === tab.id;
                const IconCmp = tab.icon;
                return (
                  <Button
                    key={tab.id}
                    eventId="planning.calendar.session_detail.change_tab"
                    variant="ghost"
                    size="sm"
                    role="tab"
                    // `aria-selected` no era sólo accesibilidad pendiente: es la marca que
                    // usa el primitivo `Button` para NO aplicar hover sobre un control ya
                    // seleccionado (ver shared/ui/primitives/button.tsx).
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id as ActivityDetailTab)}
                    className={cn(
                      // `transition-colors`, no `transition-all`: el peso de letra cambiaba
                      // entre estados y animar el ancho hacía saltar la fila.
                      'flex !h-7 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold transition-colors whitespace-nowrap focus:outline-none border select-none shrink-0',
                      active
                        ? // Borde: `--color-accent-strong` NO existe en los tokens; el lima
                          // oscuro real es `--color-primary-deep`. Y sin regla `hover:`.
                          'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] shadow-2xs border-[color:var(--color-primary-deep)]'
                        : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    <IconCmp
                      size={13}
                      className={
                        active
                          ? 'text-[color:var(--color-text-strong)]'
                          : 'text-[color:var(--color-text-faint)]'
                      }
                    />
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            {/* Row 3: Dynamic Top Metrics Row (5 KPIs, Tight Symmetrical Spacing 1:1 Figma) */}
            <div className="flex items-center justify-between gap-4 pt-2 pb-1 border-t border-[color:var(--color-border-soft)]/60">
              {currentMetrics.map((m) => (
                <div
                  key={m.label}
                  className="flex flex-col items-center justify-center text-center gap-0.5"
                >
                  <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                    {m.label}
                  </span>
                  <span className="text-lg font-black text-[color:var(--color-text-strong)] tracking-tight">
                    {m.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SCROLLABLE TAB CONTENT BODY (Compact top padding) */}
          <div className="flex-1 overflow-y-auto p-4 pt-3.5 lg:p-6 lg:pt-4">
            {activeTab === 'resumen' && (
              <SessionDetailResumenTab
                session={session}
                sportName={sportName}
                sportColor={sportColor}
              />
            )}
            {activeTab === 'siku' && (
              <SessionDetailSikuTab
                sportName={sportName}
                sportColor={sportColor}
                sessionId={session.sessionId}
              />
            )}
            {activeTab === 'sesiones' && (
              <SessionDetailSesionesTab sportName={sportName} sportColor={sportColor} />
            )}
            {activeTab === 'social' && <SessionDetailSocialTab />}
            {activeTab === 'trayecto' && <SessionDetailTrayectoTab sportColor={sportColor} />}
            {activeTab === 'grafica' && (
              <SessionDetailGraficaTab session={session} sportColor={sportColor} />
            )}
            {activeTab === 'performance' && <SessionDetailPerformanceTab />}
            {activeTab === 'material' && <SessionDetailMaterialTab />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
