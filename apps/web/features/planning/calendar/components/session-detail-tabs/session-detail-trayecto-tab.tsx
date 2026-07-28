'use client';

import { Button } from '@/shared/ui';
import {
  ChevronRight,
  Edit3,
  Medal,
  Plus,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useState } from 'react';

interface SessionDetailTrayectoTabProps {
  sportColor: string;
}

export function SessionDetailTrayectoTab({ sportColor }: SessionDetailTrayectoTabProps) {
  const [activeFilter, setActiveFilter] = useState<'siku' | 'comunidad' | 'manual'>('siku');

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailTrayectoTab">
      {/* Interactive Map */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs">
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-md">
          <span>67,97 km · 4 vueltas · 552 m+ · circuito Palma-Binissalem</span>
        </div>
        <div className="absolute top-14 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] shadow-xs">
          <span>Viento 14 km/h NE · 16,1 °C</span>
        </div>
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
          <Button
            eventId="planning.calendar.session_detail.complete"
            variant="primary"
            size="sm"
            className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-4 py-2 text-xs font-extrabold border-0 shadow-sm"
          >
            Usar como ruta
          </Button>
          <Button
            eventId="planning.calendar.session_detail.complete"
            variant="ghost"
            size="sm"
            className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs"
          >
            Rutas similares
          </Button>
          <Button
            eventId="planning.calendar.session_detail.complete"
            variant="ghost"
            size="sm"
            className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs"
          >
            GPX
          </Button>
        </div>
        <svg className="h-full w-full" viewBox="0 0 900 300" fill="none" preserveAspectRatio="none">
          <path
            d="M 200 200 L 400 120 L 650 100 L 500 220 Z"
            stroke={sportColor}
            strokeWidth="6"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Elevation Profile Chart */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center justify-between text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
          <span>PERFIL DE ELEVACIÓN</span>
          <span>DESNIVEL 552 m · ALT. MÁX 128 m</span>
        </div>

        <div className="relative h-28 w-full pt-2">
          <svg
            className="h-full w-full"
            viewBox="0 0 800 90"
            fill="none"
            preserveAspectRatio="none"
          >
            <line
              x1="0"
              y1="10"
              x2="800"
              y2="10"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="45"
              x2="800"
              y2="45"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="75"
              x2="800"
              y2="75"
              stroke="var(--color-border-soft)"
              strokeWidth="1"
            />

            <text x="10" y="14" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              150 m
            </text>
            <text x="10" y="49" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              75 m
            </text>
            <text x="10" y="79" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
              0 m
            </text>

            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75 L 760 75 L 30 75 Z"
              fill="var(--color-surface-muted)"
            />
            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75"
              stroke="var(--color-text-muted)"
              strokeWidth="1.5"
            />

            <line
              x1="477"
              y1="20"
              x2="477"
              y2="75"
              stroke="var(--color-border)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle
              cx="477"
              cy="20"
              r="3"
              style={{ fill: sportColor }}
              stroke="var(--color-surface)"
              strokeWidth="1.5"
            />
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

      {/* Figma 1:1 Section: Rutas Alternativas + Tus Segmentos (Node 18716:5041) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Rutas Alternativas Panel */}
        <div className="flex flex-col gap-5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]">
                <Sparkles size={14} />
              </div>
              <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
                RUTAS ALTERNATIVAS
              </span>
            </div>

            {/* Pill Capsule Selector: Siku | Comunidad · 34 | Manual */}
            <div className="inline-flex items-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1 text-3xs font-bold">
              <button
                type="button"
                onClick={() => setActiveFilter('siku')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                  activeFilter === 'siku'
                    ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black shadow-2xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
              >
                <Sparkles size={12} /> SIKU
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('comunidad')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                  activeFilter === 'comunidad'
                    ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black shadow-2xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
              >
                <Users size={12} /> Comunidad · 34
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('manual')}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                  activeFilter === 'manual'
                    ? 'bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black shadow-2xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]'
                }`}
              >
                <Edit3 size={12} /> Manual
              </button>
            </div>
          </div>

          {/* Alternative Routes Cards List */}
          <div className="flex flex-col gap-3">
            {[
              {
                title: 'Palma – Sóller por la costa',
                desc: '68 km · 610 m+ · ~2:45',
                badge: 'similar 92 %',
                badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200',
              },
              {
                title: 'Es Pla, llana y rápida',
                desc: '61 km · 240 m+ · ~2:10',
                badge: 'más llana · -312 m',
                badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200',
              },
              {
                title: 'Vuelta a la Serra de Tramuntana',
                desc: '82 km · 1.450 m+ · ~3:30',
                badge: 'reto · +898 m',
                badgeStyle: 'bg-amber-50 text-amber-800 border-amber-200',
              },
            ].map((route, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 pt-1 group cursor-pointer hover:bg-[color:var(--color-surface-muted)]/50 rounded-xl px-2 transition"
              >
                <div className="flex items-center gap-3">
                  {/* Route Map Preview Thumbnail */}
                  <div className="flex h-12 w-16 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)] p-1 shrink-0 overflow-hidden">
                    <svg className="h-full w-full" viewBox="0 0 60 40" fill="none">
                      <path
                        d="M 5 35 Q 20 10 35 25 T 55 5"
                        stroke="var(--color-primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="5" cy="35" r="2.5" fill="var(--color-text-strong)" />
                    </svg>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-[color:var(--color-text-strong)] group-hover:text-[color:var(--color-primary)] transition">
                      {route.title}
                    </span>
                    <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                      {route.desc}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-3xs font-extrabold ${route.badgeStyle}`}
                  >
                    {route.badge}
                  </span>
                  <ChevronRight
                    size={16}
                    className="text-[color:var(--color-text-faint)] group-hover:text-[color:var(--color-text-strong)]"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Community Footer Row */}
          <div className="flex items-center justify-between border-t border-[color:var(--color-border-soft)] pt-4">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2 overflow-hidden">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-purple-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                  L
                </span>
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                  M
                </span>
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-blue-600 text-3xs font-black text-white ring-2 ring-[color:var(--color-surface)]">
                  S
                </span>
              </div>
              <span className="text-3xs font-semibold text-[color:var(--color-text-muted)]">
                Laura, Marc y 32 más han publicado rutas por esta zona
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                eventId="planning.calendar.session_detail.complete"
                variant="ghost"
                size="sm"
                className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface)] h-auto"
              >
                <RefreshCw size={12} /> Generar otra
              </Button>
              <Button
                eventId="planning.calendar.session_detail.complete"
                variant="ghost"
                size="sm"
                className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                <Plus size={12} /> Crear ruta
              </Button>
            </div>
          </div>
        </div>

        {/* Right Panel: Tus Segmentos · 2 Logros */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            TUS SEGMENTOS · 2 LOGROS
          </span>

          <div className="flex flex-col gap-3.5">
            {/* Segment 1 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0 shadow-2xs">
                  <Trophy size={16} />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                    Subida a Binissalem
                  </span>
                  <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                    6,6 km · 2,1 %
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)] uppercase shadow-2xs">
                  PR
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  14:22
                </span>
              </div>
            </div>

            {/* Segment 2 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0 shadow-2xs">
                  <Zap size={16} />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                    Sprint Badia de Palma
                  </span>
                  <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                    0,8 km · 402 W
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)] uppercase shadow-2xs">
                  PR
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  1:18
                </span>
              </div>
            </div>

            {/* Segment 3 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] shrink-0 border border-[color:var(--color-border-soft)]">
                  <Medal size={16} />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                    Repecho de Santa Eugènia
                  </span>
                  <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                    1,8 km · 5,2 %
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-muted)] uppercase border border-[color:var(--color-border-soft)]">
                  2º
                </span>
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">
                  4:05
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 text-center border-t border-[color:var(--color-border-soft)]">
            <button
              type="button"
              className="text-xs font-extrabold text-[color:var(--color-text-strong)] hover:underline inline-flex items-center gap-1"
            >
              Ver los 12 segmentos <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
