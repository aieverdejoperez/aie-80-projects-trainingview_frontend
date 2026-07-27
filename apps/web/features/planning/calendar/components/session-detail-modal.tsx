'use client';

import { cn } from '@/lib/utils/cn';
import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Activity,
  Award,
  Bike,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Download,
  Flame,
  GripVertical,
  Heart,
  Layers,
  List,
  MapPin,
  MessageSquare,
  Mic,
  Pencil,
  Plus,
  Route,
  Send,
  Settings,
  Share2,
  Sparkles,
  Sun,
  ThumbsUp,
  UserPlus,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useSessionDetail } from '../api/use-session-detail';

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
  const [commentInput, setCommentInput] = useState('');
  const [sikuInput, setSikuInput] = useState('');
  const [liked, setLiked] = useState(false);
  const [expandedCard3, setExpandedCard3] = useState(true);
  const { data: session } = useSessionDetail(sessionId);

  if (!open) return null;

  const sportName: SportGlyphName = (session?.sport || 'cycling') as SportGlyphName;
  const sportColor = `var(--color-sport-${sportName})`;

  const getMetricsForSport = () => {
    switch (sportName) {
      case 'running':
      case 'trail':
        return [
          { label: 'DISTANCIA', val: session?.metrics.distanceKm ? `${session.metrics.distanceKm} km` : '12,5 km' },
          { label: 'TIEMPO', val: session?.durationFormatted || '52:40' },
          { label: 'RITMO MEDIO', val: '4:12 min/km' },
          { label: 'DESNIVEL', val: session?.metrics.elevationGainM ? `${session.metrics.elevationGainM} m` : '185 m' },
          { label: 'FC MEDIA', val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '158 ppm' },
        ];
      case 'swimming':
        return [
          { label: 'DISTANCIA', val: '2.500 m' },
          { label: 'TIEMPO', val: session?.durationFormatted || '45:00' },
          { label: 'RITMO MEDIO', val: '1:24 /100m' },
          { label: 'SWOLF', val: '32' },
          { label: 'FC MEDIA', val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '142 ppm' },
        ];
      case 'strength':
        return [
          { label: 'EJERCICIOS', val: '8' },
          { label: 'TIEMPO', val: session?.durationFormatted || '1h 15m' },
          { label: 'SERIES TOTALES', val: '24' },
          { label: 'VOLUMEN TOTAL', val: '4.250 kg' },
          { label: 'RPE MEDIO', val: '8 / 10' },
        ];
      case 'cycling':
      default:
        return [
          { label: 'DISTANCIA', val: session?.metrics.distanceKm ? `${session.metrics.distanceKm} km` : '67,97 km' },
          { label: 'TIEMPO', val: session?.durationFormatted || '2:40:13' },
          { label: 'VEL. MEDIA', val: session?.metrics.avgSpeedKmh ? `${session.metrics.avgSpeedKmh} km/h` : '25,5 km/h' },
          { label: 'POTENCIA', val: session?.metrics.avgPowerWatts ? `${session.metrics.avgPowerWatts} W` : '167 W' },
          { label: 'FC MEDIA', val: session?.metrics.avgHrBpm ? `${session.metrics.avgHrBpm} ppm` : '148 ppm' },
        ];
    }
  };

  const currentMetrics = getMetricsForSport();

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[94vh] w-[min(1140px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          <div className="flex flex-col gap-6 overflow-y-auto p-6 lg:p-8">
            {/* 1. Header (Figma 18648:25171 1:1) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex size-12 items-center justify-center rounded-full text-white shadow-2xs shrink-0 transition-colors"
                  style={{ backgroundColor: sportColor }}
                >
                  <SportGlyph name={sportName} size={24} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <Dialog.Title className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight leading-tight">
                    {session?.title === 'Fuerza · core' ? 'Palma de Mallorca Cycling' : session?.title || 'Palma de Mallorca Cycling'}
                  </Dialog.Title>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                    <span className="flex size-5 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-3xs font-black text-[color:var(--color-surface-inverse)] shrink-0">
                      MV
                    </span>
                    <span className="text-[color:var(--color-text-strong)] font-bold">Martí Verdejo Amengual</span>
                    <span>·</span>
                    <span>{session?.dateFormatted || 'Sáb 26 Oct 2024 · 08:44'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  eventId="planning.calendar.session_detail.close"
                  variant="ghost"
                  size="sm"
                  title="Compartir"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <Share2 size={16} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.close"
                  variant="ghost"
                  size="sm"
                  title="Descargar FIT/GPX"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <Download size={16} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.close"
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  title="Cerrar"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] p-0 shadow-2xs transition hover:bg-[color:var(--color-surface-muted)]"
                >
                  <X size={18} />
                </Button>
              </div>
            </div>

            {/* 2. Subheader Pill Tabs Bar (8 Pestañas Interactivas 1:1 Figma) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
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
                    onClick={() => setActiveTab(tab.id as ActivityDetailTab)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap focus:outline-none h-auto',
                      active
                        ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-2xs border border-[color:var(--color-accent-strong)]'
                        : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    <IconCmp size={14} className={active ? 'text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-text-faint)]'} />
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            {/* 3. Dynamic Top Metrics Row (5 KPIs) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 pt-1">
              {currentMetrics.map((m) => (
                <div key={m.label} className="flex flex-col gap-0.5">
                  <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                    {m.label}
                  </span>
                  <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
                    {m.val}
                  </span>
                </div>
              ))}
            </div>

            {/* TAB 1: RESUMEN (Figma 1:1) */}
            {activeTab === 'resumen' && (
              <>
                <div className="relative h-[250px] w-full overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs">
                  <svg className="h-full w-full" viewBox="0 0 900 250" fill="none" preserveAspectRatio="none">
                    <path d="M0 160 C 200 170, 300 220, 380 250 L 0 250 Z" fill="var(--color-surface-muted)" />
                    <text x="260" y="215" fill="var(--color-text-faint)" fontSize="10" fontWeight="bold">Badia de Palma</text>

                    <ellipse cx="560" cy="80" rx="90" ry="30" fill="var(--color-surface-muted)" opacity="0.8" />
                    <ellipse cx="620" cy="140" rx="40" ry="20" fill="var(--color-surface-muted)" opacity="0.8" />

                    <line x1="280" y1="120" x2="680" y2="120" stroke="var(--color-border-soft)" strokeWidth="2" />
                    <line x1="480" y1="40" x2="520" y2="220" stroke="var(--color-border-soft)" strokeWidth="2" />
                    <line x1="580" y1="40" x2="640" y2="200" stroke="var(--color-border-soft)" strokeWidth="2" />

                    <circle cx="342" cy="120" r="2.5" fill="var(--color-text-muted)" />
                    <text x="348" y="123" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">Palma</text>

                    <circle cx="454" cy="110" r="2.5" fill="var(--color-text-muted)" />
                    <text x="460" y="110" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">Marratxí</text>

                    <circle cx="528" cy="66" r="2.5" fill="var(--color-text-muted)" />
                    <text x="534" y="68" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">Santa Maria</text>

                    <circle cx="612" cy="55" r="2.5" fill="var(--color-text-muted)" />
                    <text x="618" y="57" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">Binissalem</text>

                    <circle cx="530" cy="162" r="2.5" fill="var(--color-text-muted)" />
                    <text x="536" y="165" fill="var(--color-text-muted)" fontSize="10" fontWeight="bold">Santa Eugènia</text>

                    <path
                      d="M 365 162 L 400 135 L 480 115 L 575 70 L 635 70 L 500 155 L 378 168 Z"
                      stroke={sportColor}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    <circle cx="365" cy="162" r="5" fill="var(--color-text-strong)" />
                    <circle cx="378" cy="168" r="4" style={{ fill: sportColor }} />

                    <g transform="translate(476, 110)">
                      <circle cx="0" cy="0" r="9" fill="var(--color-surface)" stroke="var(--color-text-strong)" strokeWidth="1.5" />
                      <text x="0" y="3" textAnchor="middle" fill="var(--color-text-strong)" fontSize="8" fontWeight="900">20</text>
                    </g>

                    <g transform="translate(635, 87)">
                      <circle cx="0" cy="0" r="9" fill="var(--color-surface)" stroke="var(--color-text-strong)" strokeWidth="1.5" />
                      <text x="0" y="3" textAnchor="middle" fill="var(--color-text-strong)" fontSize="8" fontWeight="900">40</text>
                    </g>

                    <g transform="translate(498, 150)">
                      <circle cx="0" cy="0" r="9" fill="var(--color-surface)" stroke="var(--color-text-strong)" strokeWidth="1.5" />
                      <text x="0" y="3" textAnchor="middle" fill="var(--color-text-strong)" fontSize="8" fontWeight="900">55</text>
                    </g>
                  </svg>

                  <div className="absolute bottom-3 right-4 flex items-center gap-1.5 text-3xs font-bold text-[color:var(--color-text-muted)]">
                    <div className="h-0.5 w-6 bg-[color:var(--color-text-muted)]" />
                    <span>5 km</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <div className="flex items-center justify-between text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
                    <span>PERFIL DE ELEVACIÓN</span>
                    <span>DESNIVEL 552 m · ALT. MÁX 128 m</span>
                  </div>

                  <div className="relative h-28 w-full pt-2">
                    <svg className="h-full w-full" viewBox="0 0 800 90" fill="none" preserveAspectRatio="none">
                      <line x1="0" y1="10" x2="800" y2="10" stroke="var(--color-border-soft)" strokeWidth="1" />
                      <line x1="0" y1="45" x2="800" y2="45" stroke="var(--color-border-soft)" strokeWidth="1" />
                      <line x1="0" y1="75" x2="800" y2="75" stroke="var(--color-border-soft)" strokeWidth="1" />

                      <text x="10" y="14" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">150 m</text>
                      <text x="10" y="49" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">75 m</text>
                      <text x="10" y="79" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">0 m</text>

                      <path
                        d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75 L 760 75 L 30 75 Z"
                        fill="var(--color-surface-muted)"
                      />
                      <path
                        d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75"
                        stroke="var(--color-text-muted)"
                        strokeWidth="1.5"
                      />

                      <line x1="477" y1="20" x2="477" y2="75" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="2 2" />
                      <circle cx="477" cy="20" r="3" style={{ fill: sportColor }} stroke="var(--color-surface)" strokeWidth="1.5" />
                    </svg>

                    <div className="absolute top-1 left-[58%] -translate-x-1/2 bg-[color:var(--color-surface)] px-2 py-0.5 rounded-full border border-[color:var(--color-border)] shadow-2xs text-3xs font-extrabold text-[color:var(--color-text-strong)]">
                      km 40,5 · 95 m
                    </div>

                    <div className="flex justify-between px-6 pt-1 text-3xs font-bold text-[color:var(--color-text-faint)]">
                      <span>0</span>
                      <span>10</span>
                      <span>20</span>
                      <span>30</span>
                      <span>40</span>
                      <span>50</span>
                      <span>60 km</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
                  <div className="flex flex-col gap-4 w-full">
                    <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                      <span className="text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
                        DESCRIPCIÓN DE LA ACTIVIDAD
                      </span>
                      <p className="text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                        {session?.description ||
                          'Salida larga por la bahía de Palma con 3×15’ en tempo. Cadencia estable en torno a 88–92 rpm y buen control del viento en el tramo de costa (rachas de 12 km/h). Última vuelta con subida de ritmo progresiva hasta cerrar en Z4. Hidratación correcta, una barrita a mitad de ruta. Sensaciones de piernas muy buenas pese al volumen acumulado de la semana.'}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          16,1°C
                        </span>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          Viento 12 km/h
                        </span>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          RPE 7
                        </span>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          Sensación buena
                        </span>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          1.840 kcal
                        </span>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                          Bici · Carretera
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                      <span className="text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
                        NOTA DEL ENTRENADOR
                      </span>

                      <div className="flex items-start gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] text-3xs font-black shrink-0">
                          S
                        </div>
                        <div className="flex flex-col gap-1 w-full">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Sergi Costa · Entrenador</span>
                            <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">hace 2 h</span>
                          </div>
                          <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3 text-xs font-medium text-[color:var(--color-text-strong)] leading-normal">
                            Gran trabajo en los intervalos. Mantén la cadencia por encima de 90 en el tramo llano — se nota cuando el viento aprieta.
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end self-end max-w-[85%] mt-1">
                        <span className="text-3xs font-medium text-[color:var(--color-text-faint)] mb-1">Martí Verdejo · hace 1 h</span>
                        <div className="rounded-2xl rounded-tr-xs bg-[color:var(--color-text-strong)] p-3 text-xs font-medium text-[color:var(--color-surface-inverse)] leading-normal shadow-xs">
                          Sensaciones muy buenas. Las piernas respondieron en la última vuelta, aunque el tramo de costa con viento costó.
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5 mt-1">
                        <div className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] text-3xs font-black shrink-0">
                          S
                        </div>
                        <div className="flex flex-col gap-1 w-full">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Sergi Costa · Entrenador</span>
                            <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">hace 40 min</span>
                          </div>
                          <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3 text-xs font-medium text-[color:var(--color-text-strong)] leading-normal">
                            Perfecto. El viernes repetimos con 20’ extra en Z3 y cambio de desarrollo en la subida.
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4">
                        <input
                          type="text"
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          placeholder="Escribe un comentario…"
                          className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
                        />
                        <Button
                          eventId="planning.calendar.session_detail.complete"
                          variant="ghost"
                          size="sm"
                          className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-surface-inverse)] p-0 shadow-xs hover:opacity-90 transition shrink-0"
                        >
                          <Send size={13} className="ml-0.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs overflow-hidden">
                    <div className="grid grid-cols-[90px_1fr_1fr_1fr_1fr_1.8fr] gap-2 pb-3 text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)] border-b border-[color:var(--color-border-soft)]">
                      <span>VUELTA</span>
                      <span>TIEMPO</span>
                      <span>DISTANCIA</span>
                      <span>VEL. MEDIA</span>
                      <span>POTENCIA</span>
                      <span>ZONAS · Z1–Z5</span>
                    </div>

                    {[
                      { lap: 1, name: 'Vuelta 1', time: '41:30', dist: '17,0 km', speed: '24,6 km/h', power: '165 W', zones: [15, 45, 25, 10, 5] },
                      { lap: 2, name: 'Vuelta 2', time: '39:10', dist: '17,0 km', speed: '26,0 km/h', power: '172 W', zones: [10, 55, 20, 10, 5] },
                      { lap: 3, name: 'Vuelta 3', time: '38:05', dist: '17,0 km', speed: '26,8 km/h', power: '182 W', zones: [5, 30, 35, 25, 5] },
                      { lap: 4, name: 'Vuelta 4', time: '41:28', dist: '16,9 km', speed: '24,5 km/h', power: '149 W', zones: [20, 40, 25, 10, 5] },
                    ].map((row) => (
                      <div key={row.lap} className="grid grid-cols-[90px_1fr_1fr_1fr_1fr_1.8fr] gap-2 items-center py-3.5 border-b last:border-b-0 border-[color:var(--color-border-soft)]">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] font-black text-xs shrink-0 shadow-2xs">
                            {row.lap}
                          </span>
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{row.name}</span>
                        </div>

                        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{row.time}</span>
                        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{row.dist}</span>

                        <div className="flex items-baseline gap-1">
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{row.speed.split(' ')[0]}</span>
                          <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">km/h</span>
                        </div>

                        <div className="flex items-baseline gap-1">
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{row.power.split(' ')[0]}</span>
                          <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">W</span>
                        </div>

                        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[color:var(--color-surface-muted)] shadow-2xs">
                          <div style={{ width: `${row.zones[0]}%`, backgroundColor: 'var(--color-zone-1)' }} className="h-full" />
                          <div style={{ width: `${row.zones[1]}%`, backgroundColor: 'var(--color-zone-2)' }} className="h-full" />
                          <div style={{ width: `${row.zones[2]}%`, backgroundColor: 'var(--color-zone-3)' }} className="h-full" />
                          <div style={{ width: `${row.zones[3]}%`, backgroundColor: 'var(--color-zone-4)' }} className="h-full" />
                          <div style={{ width: `${row.zones[4]}%`, backgroundColor: 'var(--color-zone-5)' }} className="h-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: SIKU AI (1:1 Figma Screenshot) */}
            {activeTab === 'siku' && (
              <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 items-start">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]">
                          <Sparkles size={16} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-[color:var(--color-text-strong)]">SIKU</span>
                          <span className="text-3xs font-bold text-emerald-600 flex items-center gap-1">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Copiloto de entrenamiento
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-[color:var(--color-text-faint)] font-bold">...</span>
                    </div>

                    <div className="flex flex-col gap-3.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                      <div className="flex items-start gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0">
                          <Sparkles size={14} />
                        </div>
                        <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3.5 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                          He analizado tu salida de hoy: V3 top (38:05 · PR en Binissalem) y fatiga muscular en la V4. Mañana pedalea suave — ¿o prefieres que prepare ya la de umbral?
                        </div>
                      </div>

                      <div className="flex flex-col items-end self-end max-w-[85%]">
                        <div className="rounded-2xl rounded-tr-xs bg-[color:var(--color-surface-inverse)] p-3 text-xs font-semibold text-[color:var(--color-text-inverse)] leading-normal shadow-xs">
                          Ciclismo · 60 min · foco en umbral Z4
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0">
                          <Sparkles size={14} />
                        </div>
                        <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3.5 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                          Hecho, He montado 3 bloques: calentamiento, 4×8’ en Z4 y vuelta a la calma. 60 min · 72 TSS. La tienes a la derecha ¿ajusto algo?
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap pt-2">
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                          Más intensa
                        </Button>
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                          Más cadencia
                        </Button>
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                          Acortar a 45 min
                        </Button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4">
                        <input
                          type="text"
                          value={sikuInput}
                          onChange={(e) => setSikuInput(e.target.value)}
                          placeholder="Escribe a SIKU..."
                          className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-0">
                            <Mic size={14} />
                          </Button>
                          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition">
                            <Send size={13} className="ml-0.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                        <span className="rounded-md bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                            <span>2.0 km</span>
                            <span>·</span>
                            <span>25:00</span>
                            <span>·</span>
                            <span>1:38/100m</span>
                          </div>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                            FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                          </span>
                        </div>
                      </div>
                      <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                        <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                            <span>2.0 km</span>
                            <span>·</span>
                            <span>25:00</span>
                            <span>·</span>
                            <span>1:38/100m</span>
                          </div>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                            FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                          </span>
                        </div>
                      </div>
                      <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
                    </div>

                    <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                          <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                              <span>2.0 km</span>
                              <span>·</span>
                              <span>25:00</span>
                              <span>·</span>
                              <span>1:38/100m</span>
                            </div>
                            <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                              FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                            </span>
                          </div>
                        </div>
                        <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
                      </div>

                      <div className="mt-1 flex flex-col gap-2 rounded-xl bg-[color:var(--color-surface-muted)]/50 p-4 text-xs font-semibold text-[color:var(--color-text-strong)]">
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">SERIES</span>
                          <span>5 × 400 m · ritmo 1:38/100m · recuperación 30 s</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">INTERVALOS</span>
                          <span>400 m trabajo / 30 s descanso · Z3 ×6</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">REPETICIONES</span>
                          <span>×5 · material Pull/Tabla · descanso 15 s</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">EJERCICIO</span>
                          <span>400 m · Crol · 100 PB · 1:38/100m · Z3</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-3xs font-black text-slate-800">×3</span>
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Series de 100m</span>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">Z2→Z3→Z4 progresivo</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">1.2 km · 19:00</span>
                          <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                            <span>Aeróbico</span>
                          </div>
                          <span>4×100m</span>
                          <span>400 m</span>
                          <span>6:40</span>
                          <span>1'40/100m</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">FC 140-150 · desc 30 s · RPE 5</span>
                          <span className="font-extrabold text-emerald-600">12%</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
                            <span>Umbral</span>
                          </div>
                          <span>4×100m</span>
                          <span>400 m</span>
                          <span>6:20</span>
                          <span>1'35/100m</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">FC 155-165 · desc 35 s · RPE 7</span>
                          <span className="font-extrabold text-amber-600">19%</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-orange-500 px-2 py-0.5 text-3xs font-black text-white">Z4</span>
                            <span>VO2max</span>
                          </div>
                          <span>4×100m</span>
                          <span>400 m</span>
                          <span>6:00</span>
                          <span>1'30/100m</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">FC 168-176 · desc 40 s · RPE 8</span>
                          <span className="font-extrabold text-orange-600">19%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <div className="flex items-center gap-4">
                    <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                    <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                      <SportGlyph name="cycling" size={20} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Umbral 4x8 min — generada por SIKU
                      </span>
                      <div className="flex items-center gap-4 text-xs font-semibold text-[color:var(--color-text-muted)]">
                        <span>DISTANCIA <b>30 km</b></span>
                        <span>DURACIÓN <b>60:00</b></span>
                        <span>POTENCIA <b>235-250 W</b></span>
                        <span>FC <b>155-165</b></span>
                        <span>%TSS <b>9</b></span>
                        <span>SERIES <b>4×8 min</b></span>
                        <span>DESC <b>4 min</b></span>
                        <span>RPE <b>7</b></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                      <span className="text-base font-black text-[color:var(--color-text-strong)]">60 min</span>
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">72 TSS</span>
                    </div>
                    <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition font-extrabold border-0">
                      Guardar en biblioteca
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)] rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2">
                    Programar · sáb 8:00 (salida grupal)
                  </span>
                  <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="md" className="rounded-full bg-slate-600 px-6">
                    Continuar
                  </Button>
                </div>
              </div>
            )}

            {/* TAB 3: SESIONES (1:1 Figma Screenshot) */}
            {activeTab === 'sesiones' && (
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-accent)] px-3.5 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-2xs">
                    <SportGlyph name="cycling" size={16} />
                    <span>Ciclismo 22</span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
                    <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · CICLISMO</span>
                    <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] p-0 hover:underline h-auto">
                      Ver las 22 de tu biblioteca &gt;
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                            <span className="rounded bg-slate-100 px-1 py-0.5 text-3xs font-extrabold text-slate-500">SIKU</span>
                          </div>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">60 min · Z4 · 72 TSS</span>
                        </div>
                      </div>
                      <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
                        <Plus size={16} />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">3 x 5 min</span>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">40 min · Z2 · 95-105 rpm</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
                          <Plus size={16} />
                        </Button>
                        <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-3 py-1.5 text-3xs font-extrabold shadow-xs hover:opacity-90 transition border-0 h-auto">
                          USAR SESION
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                            <span className="rounded bg-slate-100 px-1 py-0.5 text-3xs font-extrabold text-slate-500">Manual</span>
                          </div>
                          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">45 min · Z3-Z4 · 52 TSS</span>
                        </div>
                      </div>
                      <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
                        <Plus size={16} />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-2">
                            <h4 className="text-lg font-black text-[color:var(--color-text-strong)]">Ciclismo · Tempo 3×15 min</h4>
                            <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)]">
                              ASIGNADA HOY · SERGI
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-end">
                          <span className="text-base font-black text-[color:var(--color-text-strong)]">60 min</span>
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">58 TSS</span>
                        </div>
                        <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
                      <span>DISTANCIA <b>24 km</b></span>
                      <span>DURACIÓN <b>60:00</b></span>
                      <span>POTENCIA <b>200–215 W</b></span>
                      <span>FC <b>135-150</b></span>
                      <span>%TSS <b>58</b></span>
                      <span>SERIES <b>3×15 min</b></span>
                      <span>DESC <b>5 min</b></span>
                      <span>RPE <b>6</b></span>
                    </div>

                    <div className="relative h-2 w-full rounded-full overflow-hidden bg-[color:var(--color-surface-muted)]">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: '70%' }} />
                      <span className="absolute right-2 top-0 text-3xs font-black text-amber-600">Z3</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                        <h4 className="text-lg font-black text-[color:var(--color-text-strong)]">Ciclismo · Cadencia alta Z2</h4>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex flex-col items-end">
                          <span className="text-base font-black text-[color:var(--color-text-strong)]">25 min</span>
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">28 TSS</span>
                        </div>
                        <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                        <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] px-4 py-2 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition border-0">
                          USAR SESION
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
                      <span>DISTANCIA <b>12 km</b></span>
                      <span>DURACIÓN <b>25:00</b></span>
                      <span>CADENCIA <b>95-105 rpm</b></span>
                      <span>FC <b>125-135</b></span>
                      <span>%TSS <b>9</b></span>
                      <span>SERIES <b>3×8 min</b></span>
                      <span>DESC <b>2 min</b></span>
                      <span>RPE <b>4</b></span>
                    </div>

                    <div className="relative h-2 w-full rounded-full overflow-hidden bg-[color:var(--color-surface-muted)]">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: '85%' }} />
                      <span className="absolute right-2 top-0 text-3xs font-black text-emerald-600">Z2</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3.5">
                        <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                        <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                          <SportGlyph name="cycling" size={20} />
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-end">
                          <span className="text-base font-black text-[color:var(--color-text-strong)]">19 min</span>
                          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">19 TSS</span>
                        </div>
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" onClick={() => setExpandedCard3(!expandedCard3)} className="p-0">
                          {expandedCard3 ? (
                            <ChevronUp size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                          ) : (
                            <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
                      <span>DISTANCIA <b>10 km</b></span>
                      <span>DURACIÓN <b>19:00</b></span>
                      <span>POTENCIA <b>185-210 W</b></span>
                      <span>FC <b>140-165</b></span>
                      <span>%TSS <b>19</b></span>
                      <span>SERIES <b>2×5 km</b></span>
                      <span>DESC <b>—</b></span>
                      <span>RPE <b>6</b></span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 rounded-full overflow-hidden flex bg-[color:var(--color-surface-muted)] shadow-2xs">
                        <div className="h-full bg-emerald-500" style={{ width: '40%' }} />
                        <div className="h-full bg-amber-500" style={{ width: '60%' }} />
                      </div>
                      <span className="text-3xs font-extrabold text-slate-500">Progresivo Z2-&gt;Z3</span>
                    </div>

                    {expandedCard3 && (
                      <div className="mt-2 flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
                        <div className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-3 text-xs font-semibold text-[color:var(--color-text-strong)]">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                            <span>1 × 5 km</span>
                          </div>
                          <span>DISTANCIA <b>5,0 km</b></span>
                          <span>DURACIÓN <b>10:00</b></span>
                          <span>POTENCIA <b>175 W</b></span>
                          <span>FC <b>140-150</b></span>
                          <span>%TSS <b>12</b></span>
                          <span>DESC <b>—</b></span>
                          <span>RPE <b>5</b></span>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-3 text-xs font-semibold text-[color:var(--color-text-strong)]">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
                            <span>1 × 5 km</span>
                          </div>
                          <span>DISTANCIA <b>5,0 km</b></span>
                          <span>DURACIÓN <b>9:00</b></span>
                          <span>POTENCIA <b>205 W</b></span>
                          <span>FC <b>155-165</b></span>
                          <span>%TSS <b>19</b></span>
                          <span>DESC <b>—</b></span>
                          <span>RPE <b>7</b></span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SOCIAL (Figma 1:1 Screenshot 2) */}
            {activeTab === 'social' && (
              <div className="flex flex-col gap-6">
                {/* Top Multi-color Zone Bar */}
                <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <div className="h-3 w-full rounded-full overflow-hidden flex shadow-2xs">
                    <div style={{ width: '12%', backgroundColor: 'var(--color-zone-1)' }} className="h-full" />
                    <div style={{ width: '34%', backgroundColor: 'var(--color-zone-2)' }} className="h-full" />
                    <div style={{ width: '28%', backgroundColor: 'var(--color-zone-3)' }} className="h-full" />
                    <div style={{ width: '19%', backgroundColor: 'var(--color-zone-4)' }} className="h-full" />
                    <div style={{ width: '7%', backgroundColor: 'var(--color-zone-5)' }} className="h-full" />
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
                    <div className="flex items-center gap-4 flex-wrap">
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-1)]" /> Z1 Recuperación <b>12%</b> 19:14</span>
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-2)]" /> Z2 Fondo <b>34%</b> 54:26</span>
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-3)]" /> Z3 Tempo <b>28%</b> 44:52</span>
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-4)]" /> Z4 Umbral <b>19%</b> 30:25</span>
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-5)]" /> Z5 VO2 máx <b>7%</b> 11:16</span>
                    </div>
                    <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:underline p-0 h-auto">
                      Ver análisis completo
                    </Button>
                  </div>
                </div>

                {/* Circuit Feed Card */}
                <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
                  <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-6 items-center">
                    <div className="relative h-28 w-full rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]">
                      <svg className="h-full w-full" viewBox="0 0 180 110" fill="none">
                        <path d="M 30 70 C 50 30, 130 20, 150 60 C 160 80, 80 90, 30 70 Z" stroke="var(--color-sport-cycling)" strokeWidth="4" fill="none" />
                      </svg>
                      <span className="absolute bottom-2 left-2 rounded-md bg-[color:var(--color-surface)] px-2 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border)]">
                        3,6 vueltas
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-extrabold text-[color:var(--color-text-strong)]">Laura Pons completó este circuito</h4>
                        <span className="text-xs text-[color:var(--color-text-muted)]">61,2 km · 2:28:40 · 486 m+ · ayer 9:15 · <b>1 PR</b></span>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                        <div className="flex -space-x-1.5">
                          <span className="flex size-5 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">S</span>
                          <span className="flex size-5 items-center justify-center rounded-full bg-indigo-600 text-white text-3xs font-black">L</span>
                          <span className="flex size-5 items-center justify-center rounded-full bg-purple-600 text-white text-3xs font-black">M</span>
                          <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white text-3xs font-black">A</span>
                        </div>
                        <span>12 me gusta · dale ánimos por su primer PR aquí</span>
                      </div>

                      <div className="flex flex-col gap-1.5 pt-1 text-xs font-medium text-[color:var(--color-text-strong)]">
                        <div className="flex items-center justify-between">
                          <span><b>Sergi</b> ¡Bestial ese PR en el repecho! 💪</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">hace 2 h</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span><b>Martí</b> La semana que viene te llevo yo la rueda 😃</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">hace 1 h</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold px-5 border-0">
                        <ThumbsUp size={14} className="mr-1.5" /> Me gusta
                      </Button>
                      <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] px-5">
                        <Share2 size={14} className="mr-1.5" /> Compartir
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Photos Section */}
                <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
                    <span>FOTOS DE LA SALIDA · 12</span>
                    <span>Las fotos se comparten con quien tenga acceso a la actividad</span>
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]" />
                    <div className="h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]" />
                    <div className="relative h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)] flex items-center justify-center">
                      <span className="text-xs font-black text-[color:var(--color-text-strong)]">+9</span>
                    </div>
                    <div className="h-24 rounded-2xl border-2 border-dashed border-[color:var(--color-border)] flex flex-col items-center justify-center gap-1 text-xs font-bold text-[color:var(--color-text-muted)] cursor-pointer hover:bg-[color:var(--color-surface-muted)] transition">
                      <Camera size={18} />
                      <span>Añadir foto</span>
                    </div>
                  </div>
                </div>

                {/* Bottom 2 Columns: Leaderboard & Route Companions */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
                  <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
                    <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
                      <span>VUELTA MÁS RÁPIDA · CIRCUITO PALMA-BINISSALEM</span>
                      <span className="text-[color:var(--color-text-muted)]">17,0 km por vuelta · 138 m+ por vuelta · 4 pasadas hoy</span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {[
                        { pos: 1, name: 'Martí Verdejo', sub: 'Vuelta 3 · esta actividad', time: '38:05', badge: 'PR', active: true },
                        { pos: 2, name: 'Sergi Costa', sub: 'hace 3 días', time: '38:40', badge: '+0:35' },
                        { pos: 3, name: 'Laura Pons', sub: 'hace 1 semana', time: '39:12', badge: '+1:07' },
                        { pos: 4, name: 'Marc Ferrer', sub: 'hace 2 semanas', time: '40:01', badge: '+1:56' },
                      ].map((row) => (
                        <div key={row.pos} className={cn('flex items-center justify-between rounded-xl p-3 text-xs font-bold', row.active ? 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-text-strong)]')}>
                          <div className="flex items-center gap-3">
                            <span className="w-4 text-center font-extrabold text-[color:var(--color-text-faint)]">{row.pos}</span>
                            <span className="flex size-7 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">{row.name.charAt(0)}</span>
                            <div className="flex flex-col">
                              <span>{row.name}</span>
                              <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">{row.sub}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold">{row.time}</span>
                            <span className="text-3xs font-bold text-[color:var(--color-text-faint)]">{row.badge}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] p-0 hover:underline h-auto self-center">
                      Ver clasificación completa · 128 ciclistas &gt;
                    </Button>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">COMPAÑEROS DE RUTA</span>
                      <p className="text-xs font-semibold text-[color:var(--color-text-muted)]">Comparte el circuito o invita a tu grupo a rodarlo contigo la próxima vez.</p>
                      <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                        <div className="flex -space-x-1.5">
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">S</span>
                          <span className="flex size-6 items-center justify-center rounded-full bg-indigo-600 text-white text-3xs font-black">L</span>
                          <span className="flex size-6 items-center justify-center rounded-full bg-purple-600 text-white text-3xs font-black">M</span>
                          <span className="flex size-6 items-center justify-center rounded-full bg-slate-200 text-slate-700 text-3xs font-black">+5</span>
                        </div>
                        <span>8 compañeros han completado esta ruta</span>
                      </div>
                      <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold border-0">
                        <UserPlus size={14} className="mr-1.5" /> Invitar a la ruta
                      </Button>
                      <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
                        Copiar enlace de la ruta
                      </Button>
                    </div>

                    <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                      <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">PRÓXIMA SALIDA GRUPAL</span>
                      <div className="flex items-center justify-between text-xs font-bold text-[color:var(--color-text-strong)] pt-1">
                        <div className="flex flex-col">
                          <span>Sábado · 8:00 · Palma centro</span>
                          <span className="text-3xs text-[color:var(--color-text-faint)]">3 confirmados · mismo circuito</span>
                        </div>
                        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
                          Unirme
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: TRAYECTO (Figma 1:1 Screenshot 3) */}
            {activeTab === 'trayecto' && (
              <div className="flex flex-col gap-6">
                <div className="relative h-[300px] w-full overflow-hidden rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs">
                  <div className="absolute top-4 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-md">
                    <span>67,97 km · 4 vueltas · 552 m+ · circuito Palma-Binissalem</span>
                  </div>
                  <div className="absolute top-14 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] shadow-xs">
                    <span>Viento 14 km/h NE · 16,1 °C</span>
                  </div>
                  <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
                    <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-4 py-2 text-xs font-extrabold border-0 shadow-sm">
                      Usar como ruta
                    </Button>
                    <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs">
                      Rutas similares
                    </Button>
                    <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs">
                      GPX
                    </Button>
                  </div>
                  <svg className="h-full w-full" viewBox="0 0 900 300" fill="none" preserveAspectRatio="none">
                    <path d="M 200 200 L 400 120 L 650 100 L 500 220 Z" stroke={sportColor} strokeWidth="6" strokeLinecap="round" />
                  </svg>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <div className="flex items-center justify-between text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
                    <span>PERFIL DE ELEVACIÓN</span>
                    <span>DESNIVEL 552 m · ALT. MÁX 128 m</span>
                  </div>
                  <div className="relative h-28 w-full pt-2">
                    <svg className="h-full w-full" viewBox="0 0 800 90" fill="none" preserveAspectRatio="none">
                      <path d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 L 760 75 Z" fill="var(--color-surface-muted)" />
                    </svg>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
                  <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
                    <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
                      <span>RUTAS ALTERNATIVAS</span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)]">SIKU</span>
                        <span>Comunidad · 34</span>
                        <span>Manual</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      {[
                        { title: 'Palma - Sóller por la costa', dist: '68 km · 610 m+ · ~2:45', badge: 'similar 92%' },
                        { title: 'Es Pla, llana y rápida', dist: '61 km · 240 m+ · ~2:10', badge: 'más llana · -312 m' },
                        { title: 'Vuelta a la Serra de Tramuntana', dist: '82 km · 1.450 m+ · ~3:30', badge: 'reto · +898 m' },
                      ].map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-4 text-xs font-bold text-[color:var(--color-text-strong)]">
                          <div className="flex flex-col">
                            <span>{item.title}</span>
                            <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">{item.dist}</span>
                          </div>
                          <span className="rounded-full bg-[color:var(--color-surface)] border border-[color:var(--color-border)] px-3 py-1 text-3xs font-extrabold">{item.badge}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
                    <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">TUS SEGMENTOS · 2 LOGROS</span>
                    <div className="flex flex-col gap-3 text-xs font-bold text-[color:var(--color-text-strong)]">
                      <div className="flex items-center justify-between">
                        <span>🏆 Subida a Binissalem (6,6 km · 2,1%)</span>
                        <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-3xs font-black">PR 14:22</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>⚡ Sprint Badia de Palma (0,8 km · 402 W)</span>
                        <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-3xs font-black">PR 1:18</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>🥈 Repecho de Santa Eugènia (1,8 km · 5,2%)</span>
                        <span className="rounded bg-slate-100 text-slate-700 px-1.5 py-0.5 text-3xs font-black">2º 4:05</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: GRÁFICA (Figma 1:1 Screenshot 4) */}
            {activeTab === 'grafica' && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[color:var(--color-text-strong)]">STREAMS DE ACTIVIDAD</h4>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-1 text-xs font-bold">● Velocidad</span>
                      <span className="rounded-full bg-rose-100 text-rose-800 px-3 py-1 text-xs font-bold">● FC</span>
                      <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">● Potencia</span>
                      <span className="rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">Cadencia</span>
                      <span className="rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">Altitud</span>
                    </div>
                  </div>

                  <div className="h-48 w-full flex items-end justify-between gap-1 pt-6 px-2 bg-[color:var(--color-surface-muted)] rounded-xl">
                    {[40, 55, 60, 80, 75, 90, 85, 65, 70, 95, 88, 92, 78, 60, 50].map((h, idx) => (
                      <div key={idx} className="flex-1 bg-[color:var(--color-primary)] rounded-t-xs" style={{ height: `${h}%` }} />
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[color:var(--color-accent)]/20 p-4 border border-[color:var(--color-accent)] text-xs font-bold text-[color:var(--color-text-strong)] flex items-center gap-2">
                    <Sparkles size={16} />
                    <span>SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.</span>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">VEL. MÁXIMA</span>
                    <span className="text-2xl font-black text-[color:var(--color-text-strong)]">39,3 km/h</span>
                    <span className="text-3xs text-[color:var(--color-text-faint)]">en km 13,4 - bajada</span>
                  </div>
                  <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">FC MÁXIMA</span>
                    <span className="text-2xl font-black text-[color:var(--color-text-strong)]">166 ppm</span>
                    <span className="text-3xs text-[color:var(--color-text-faint)]">en km 43,1 - 3ª subida</span>
                  </div>
                  <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">POTENCIA MÁXIMA</span>
                    <span className="text-2xl font-black text-[color:var(--color-text-strong)]">842 W</span>
                    <span className="text-3xs text-[color:var(--color-text-faint)]">pico de 1 s - ver curva</span>
                  </div>
                  <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">CADENCIA MEDIA</span>
                    <span className="text-2xl font-black text-[color:var(--color-text-strong)]">89 rpm</span>
                    <span className="text-3xs text-[color:var(--color-text-faint)]">estable toda la salida</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 7: PERFORMANCE (Figma 1:1 Screenshot 1) */}
            {activeTab === 'performance' && (
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs text-xs font-bold text-[color:var(--color-text-strong)]">
                  <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">VS. TUS ÚLTIMOS 30 DÍAS</span>
                  <span className="text-emerald-600">Potencia media ↗ +6 %</span>
                  <span className="text-sky-600">FC media ↘ -3 ppm</span>
                  <span className="text-emerald-600">Vel. media ↗ +0,8 km/h</span>
                  <span className="text-emerald-600">Carga TSS ↗ +12</span>
                  <span className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)]">
                    👤 Top 18 % de la comunidad en este circuito
                  </span>
                </div>

                <div className="flex flex-col gap-6 rounded-3xl bg-[color:var(--color-surface-inverse)] p-6 text-[color:var(--color-text-inverse)] shadow-lg">
                  <div className="grid grid-cols-5 gap-4 border-b border-slate-800 pb-6 text-center">
                    <div className="flex flex-col">
                      <span className="text-3xs font-extrabold text-slate-400 uppercase">FTP ESTIMADO</span>
                      <span className="text-2xl font-black text-[color:var(--color-accent)]">245 W</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-3xs font-extrabold text-slate-400 uppercase">POTENCIA RELATIVA</span>
                      <span className="text-2xl font-black text-white">3,4 W/kg</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-3xs font-extrabold text-slate-400 uppercase">CARGA · TSS</span>
                      <span className="text-2xl font-black text-white">158</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-3xs font-extrabold text-slate-400 uppercase">INTENSIDAD · IF</span>
                      <span className="text-2xl font-black text-white">0,77</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-3xs font-extrabold text-slate-400 uppercase">DESACOPLE PW:FC</span>
                      <span className="text-2xl font-black text-[color:var(--color-accent)]">+4,2</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-4">
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      🏆 Nuevo récord de 20 min · 262 W · +8 W vs. tu mejor marca
                    </span>
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      🔥 Mejor 5 min del mes · 305 W
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center justify-between text-3xs font-extrabold text-slate-400 uppercase">
                      <span>CURVA DE POTENCIA · MEDIA MÁXIMA</span>
                      <div className="flex items-center gap-4">
                        <span className="text-emerald-400 flex items-center gap-1">● esta sesión · mejora</span>
                        <span className="text-slate-400">--- histórico 90 días</span>
                      </div>
                    </div>

                    <div className="relative h-40 w-full pt-4">
                      <svg className="h-full w-full" viewBox="0 0 800 120" fill="none" preserveAspectRatio="none">
                        <path d="M 40 20 L 160 35 L 280 50 L 400 65 L 520 75 L 640 85 L 760 90" stroke="var(--color-accent)" strokeWidth="3" fill="none" />
                        <path d="M 40 30 L 160 45 L 280 60 L 400 75 L 520 85 L 640 95 L 760 100" stroke="var(--color-border-soft)" strokeWidth="2" strokeDasharray="4 4" fill="none" />
                      </svg>
                    </div>

                    <div className="flex flex-col gap-2 pt-4 border-t border-slate-800">
                      {[
                        { dur: '1 s', hist: '810 W', curr: '842 W', diff: '+32 W', pct: 95 },
                        { dur: '5 s', hist: '690 W', curr: '718 W', diff: '+28 W', pct: 85 },
                        { dur: '15 s', hist: '555 W', curr: '578 W', diff: '+23 W', pct: 75 },
                        { dur: '1 min', hist: '415 W', curr: '431 W', diff: '+16 W', pct: 65 },
                        { dur: '5 min', hist: '296 W', curr: '305 W', diff: '+9 W', pct: 50 },
                        { dur: '20 min', hist: '254 W', curr: '262 W', diff: '+8 W', pct: 40 },
                        { dur: '60 min', hist: '218 W', curr: '224 W', diff: '+6 W', pct: 30 },
                      ].map((row) => (
                        <div key={row.dur} className="grid grid-cols-[80px_120px_100px_1fr] items-center gap-4 text-xs font-semibold">
                          <span className="text-slate-400">{row.dur}</span>
                          <span className="text-slate-500">{row.hist}</span>
                          <span className="font-bold text-emerald-400">{row.curr}</span>
                          <div className="flex items-center gap-3">
                            <div className="h-2 flex-1 rounded-full bg-slate-800 overflow-hidden">
                              <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${row.pct}%` }} />
                            </div>
                            <span className="text-3xs font-extrabold text-emerald-400">{row.diff}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 8: MATERIAL (Figma 1:1 Screenshot 5) */}
            {activeTab === 'material' && (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">NUTRICIÓN E HIDRATACIÓN</span>
                    {[
                      { name: 'Bidón 750 ml · agua', sub: 'hidratación base', qty: '×1', checked: true },
                      { name: 'Bidón 750 ml · electrolitos', sub: 'sales para 2:40 de salida', qty: '×1', checked: true },
                      { name: 'Gel energético · 40 g CH', sub: '1 cada 45 min', qty: '×3', SIKU: true, checked: true },
                      { name: 'Barrita energética', sub: 'en la primera mitad', qty: '×2', checked: true },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 size={16} className="text-emerald-500" />
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.name}</span>
                              {item.SIKU && <span className="rounded bg-[color:var(--color-accent)] px-1 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)]">SIKU</span>}
                            </div>
                            <span className="text-3xs text-[color:var(--color-text-faint)]">{item.sub}</span>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.qty}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">MECÁNICA Y RECAMBIOS</span>
                    {[
                      { name: 'Cámara de recambio 700×28', sub: 'obligatorio en salidas de más de 2 h', qty: '×2', checked: true },
                      { name: 'Inflador CO2 + bomba mini', sub: 'salida grupal', qty: '×1', checked: true },
                      { name: 'Multiherramienta con tronchacadenas', sub: 'recomendación', qty: '×1', SIKU: true, checked: true },
                      { name: 'Desmontables', sub: 'repuesto', qty: '×2', checked: false },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3">
                        <div className="flex items-center gap-3">
                          {item.checked ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Circle size={16} className="text-slate-300" />}
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.name}</span>
                              {item.SIKU && <span className="rounded bg-[color:var(--color-accent)] px-1 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)]">SIKU</span>}
                            </div>
                            <span className="text-3xs text-[color:var(--color-text-faint)]">{item.sub}</span>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-2">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">INDICACIÓN DE LA SESIÓN</span>
                    <p className="text-xs font-semibold text-[color:var(--color-text-strong)] italic">
                      "Llevad dos bidones y el cortavientos: a la vuelta hay viento de cara y en Binissalem refresca."
                    </p>
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">— Sergi · en la sesión Tempo 3x15</span>
                  </div>

                  <div className="rounded-2xl border border-[color:var(--color-accent)] bg-[color:var(--color-accent)]/10 p-5 flex flex-col gap-2">
                    <span className="text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">CÁLCULO DE SIKU</span>
                    <p className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                      ✦ 2:40 a 167 W ≈ 1.790 kcal. Objetivo 60 g de carbohidratos/hora -&gt; 3 geles + 2 barritas + electrolitos lo cubren.
                    </p>
                  </div>

                  <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="md" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold border-0">
                    ✓ Marcar todo preparado
                  </Button>
                  <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
                    + Añadir material extra
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
