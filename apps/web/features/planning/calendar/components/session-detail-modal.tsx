'use client';

import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Activity,
  Download,
  Flame,
  Layers,
  List,
  Route,
  Send,
  Settings,
  Share2,
  Sparkles,
  Users,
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
  const { data: session } = useSessionDetail(sessionId);

  if (!open) return null;

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[94vh] w-[min(1140px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Scrollable Container */}
          <div className="flex flex-col gap-6 overflow-y-auto p-6 lg:p-8">
            {/* 1. Header (Figma 18648:25171 1:1) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {/* Yellow/Orange Circle Badge */}
                <div
                  className="flex size-12 items-center justify-center rounded-full text-white shadow-2xs shrink-0"
                  style={{ backgroundColor: 'var(--color-sport-cycling)' }}
                >
                  <svg width="24" height="24" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="5.83333" cy="21" r="3.5" />
                    <circle cx="22.1667" cy="21" r="3.5" />
                    <path d="M14 22.1667V17.5L10.5 14L16.3333 9.33333L18.6667 12.8333H22.1667" />
                    <circle cx="17.5082" cy="5.83333" r="2.33333" />
                  </svg>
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
                    <span>Sáb 26 Oct 2024 · 08:44</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons (Share, Download, Close) */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title="Compartir"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition hover:bg-[color:var(--color-surface-muted)] focus:outline-none"
                >
                  <Share2 size={16} />
                </button>
                <button
                  type="button"
                  title="Descargar FIT/GPX"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition hover:bg-[color:var(--color-surface-muted)] focus:outline-none"
                >
                  <Download size={16} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Cerrar"
                  className="flex size-10 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs transition hover:bg-[color:var(--color-surface-muted)] focus:outline-none"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* 2. Subheader Pill Tabs Bar (8 Pestañas) */}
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
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as ActivityDetailTab)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap focus:outline-none',
                      active
                        ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)] shadow-2xs border border-[color:var(--color-primary)]'
                        : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    <IconCmp size={14} className={active ? 'text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-text-faint)]'} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 3. Top Metrics Row (5 KPIs) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 pt-1">
              <div className="flex flex-col gap-0.5">
                <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  DISTANCIA
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">67,97</span>
                  <span className="text-xs font-bold text-[color:var(--color-text-muted)]">km</span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  TIEMPO
                </span>
                <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">2:40:13</span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  VEL. MEDIA
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">25,5</span>
                  <span className="text-xs font-bold text-[color:var(--color-text-muted)]">km/h</span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  POTENCIA
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">167</span>
                  <span className="text-xs font-bold text-[color:var(--color-text-muted)]">W</span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-3xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                  FC MEDIA
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">148</span>
                  <span className="text-xs font-bold text-[color:var(--color-text-muted)]">ppm</span>
                </div>
              </div>
            </div>

            {/* 4. Map Section Card */}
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
                  stroke="var(--color-sport-cycling)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <circle cx="365" cy="162" r="5" fill="var(--color-text-strong)" />
                <circle cx="378" cy="168" r="4" fill="var(--color-sport-cycling)" />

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

            {/* 5. Elevation Profile Card */}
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
                  <circle cx="477" cy="20" r="3" fill="var(--color-sport-cycling)" stroke="var(--color-surface)" strokeWidth="1.5" />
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

            {/* 6. Bottom 2-Column Section */}
            <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start">
              {/* Left Box: Description & Comments */}
              <div className="flex flex-col gap-4 w-full">
                <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <p className="text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                    Salida larga por la bahía con 3×15’ en tempo. Cadencia estable y buen control del viento en el tramo de costa. Las piernas acusaron la última vuelta — el viento de cara no ayudó.
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                      16,1°C
                    </span>
                    <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                      RPE 7
                    </span>
                    <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)]">
                      Sensación buena
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
                  <span className="text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
                    COMENTARIOS · 2
                  </span>

                  <div className="flex items-start gap-2.5">
                    <div className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] text-3xs font-black shrink-0">
                      S
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Sergi · Entrenador</span>
                        <span className="text-3xs font-medium text-[color:var(--color-text-faint)]">hace 2 h</span>
                      </div>
                      <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-3 text-xs font-medium text-[color:var(--color-text-strong)] leading-normal">
                        Gran trabajo en los intervalos. ¿Cómo notaste las piernas en la última vuelta?
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end self-end max-w-[85%] mt-1">
                    <div className="rounded-2xl rounded-tr-xs bg-[color:var(--color-text-strong)] p-3 text-xs font-medium text-[color:var(--color-surface-inverse)] leading-normal shadow-xs">
                      ¡Gracias! El viento en la costa costó un poco, pero buenas sensaciones.
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4">
                    <input
                      type="text"
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Escribe una respuesta…"
                      className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
                    />
                    <button
                      type="button"
                      className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-surface-inverse)] shadow-xs hover:opacity-90 transition focus:outline-none shrink-0"
                    >
                      <Send size={13} className="ml-0.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Box: Laps Table */}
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

                    {/* Multi-color Zone Progress Bar */}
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
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
