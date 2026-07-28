'use client';

import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { SessionDetailDto } from '../../api/contracts/session-detail-contract';

interface SessionDetailGraficaTabProps {
  session?: SessionDetailDto | null;
  sportColor?: string;
}

export function SessionDetailGraficaTab({ session, sportColor }: SessionDetailGraficaTabProps) {
  const [activeStreams, setActiveStreams] = useState({
    speed: true,
    hr: true,
    power: true,
    cadence: false,
    altitude: false,
  });

  const toggleStream = (key: keyof typeof activeStreams) => {
    setActiveStreams((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const avgSpeed = session?.metrics.avgSpeedKmh || 25.5;
  const maxSpeed = session?.metrics.maxSpeedKmh || 39.3;
  const avgHr = session?.metrics.avgHrBpm || 148;
  const maxHr = session?.metrics.maxHrBpm || 166;
  const avgPower = session?.metrics.avgPowerWatts || 167;
  const maxPower = session?.metrics.maxPowerWatts || 842;
  const avgCadence = session?.metrics.avgCadenceRpm || 89;

  const sukuText =
    session?.sikuInsight ||
    'SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.';

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailGraficaTab">
      {/* Telemetry Chart Main Box (1:1 Figma Node 18685:5014) */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        {/* Top Streams Toggle Pills Row */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            STREAMS DE TELEMETRÍA DE ACTIVIDAD
          </span>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => toggleStream('speed')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-3xs font-extrabold border transition ${
                activeStreams.speed
                  ? 'border-[color:var(--color-primary)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-blue-500" /> Velocidad
            </button>
            <button
              type="button"
              onClick={() => toggleStream('hr')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-3xs font-extrabold border transition ${
                activeStreams.hr
                  ? 'border-[color:var(--color-danger)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-red-500" /> FC
            </button>
            <button
              type="button"
              onClick={() => toggleStream('power')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-3xs font-extrabold border transition ${
                activeStreams.power
                  ? 'border-[color:var(--color-warning)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-amber-500" /> Potencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('cadence')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-3xs font-extrabold border transition ${
                activeStreams.cadence
                  ? 'border-[color:var(--color-accent-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-emerald-500" /> Cadencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('altitude')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-3xs font-extrabold border transition ${
                activeStreams.altitude
                  ? 'border-[color:var(--color-border-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-purple-500" /> Altitud
            </button>
          </div>
        </div>

        {/* Synchronized Telemetry SVG Graphs Stack with V3 Selection Band (Figma 1:1 Node 18685:5014) */}
        <div className="relative flex flex-col gap-4 pt-2">
          {/* Stream 1: Velocidad */}
          {activeStreams.speed && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-[color:var(--color-text-strong)]">
                  <span className="size-2 rounded-full bg-blue-500" /> Velocidad
                </span>
                <span className="text-[color:var(--color-text-faint)]">
                  media {avgSpeed} · máx {maxSpeed} km/h
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-muted)]/30 rounded-xl border border-[color:var(--color-border-soft)] p-1 overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {/* Lap Markers */}
                  <text
                    x="140"
                    y="14"
                    fill="var(--color-text-faint)"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    V1
                  </text>
                  <text
                    x="360"
                    y="14"
                    fill="var(--color-text-faint)"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    V2
                  </text>
                  <text
                    x="477"
                    y="14"
                    fill="var(--color-text-faint)"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    V3
                  </text>
                  <text
                    x="680"
                    y="14"
                    fill="var(--color-text-faint)"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    V4
                  </text>

                  {/* V3 Selection Band (Soft Shaded Overlay Box) */}
                  <rect
                    x="420"
                    y="0"
                    width="150"
                    height="70"
                    fill="var(--color-surface-muted)"
                    opacity="0.6"
                  />
                  <line
                    x1="420"
                    y1="0"
                    x2="420"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="570"
                    y1="0"
                    x2="570"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Graph Line & Soft Blue Area */}
                  <path
                    d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30 L 800 70 L 0 70 Z"
                    fill="var(--color-border-soft)"
                    opacity="0.4"
                  />
                  <path
                    d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30"
                    stroke="var(--color-primary)"
                    strokeWidth="2.5"
                  />

                  {/* Vertical Cursor Line & Dot */}
                  <line
                    x1="477"
                    y1="0"
                    x2="477"
                    y2="70"
                    stroke="var(--color-text-faint)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="477"
                    cy="35"
                    r="3.5"
                    fill="var(--color-primary)"
                    stroke="var(--color-surface)"
                    strokeWidth="2"
                  />
                </svg>

                {/* Floating Tooltip Pill (1:1 Figma Spec Node 18685:5014) */}
                <div className="absolute top-1 left-[58%] -translate-x-1/2 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 shadow-md text-3xs font-extrabold text-[color:var(--color-text-strong)] z-20">
                  <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.5 text-4xs font-black text-[color:var(--color-text-strong)] uppercase">
                    V3 · seleccionada
                  </span>
                  <span>38:05 · 26,8 km/h · 182 W · 152 ppm · vuelta más rápida</span>
                </div>
              </div>
            </div>
          )}

          {/* Stream 2: Frecuencia cardíaca */}
          {activeStreams.hr && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-[color:var(--color-text-strong)]">
                  <span className="size-2 rounded-full bg-red-500" /> Frecuencia cardíaca
                </span>
                <span className="text-[color:var(--color-text-faint)]">
                  media {avgHr} · máx {maxHr} ppm
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-muted)]/30 rounded-xl border border-[color:var(--color-border-soft)] p-1 overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {/* V3 Selection Band */}
                  <rect
                    x="420"
                    y="0"
                    width="150"
                    height="70"
                    fill="var(--color-surface-muted)"
                    opacity="0.6"
                  />
                  <line
                    x1="420"
                    y1="0"
                    x2="420"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="570"
                    y1="0"
                    x2="570"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  <path
                    d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45 L 800 70 L 0 70 Z"
                    fill="var(--color-border-soft)"
                    opacity="0.4"
                  />
                  <path
                    d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45"
                    stroke="var(--color-danger)"
                    strokeWidth="2.5"
                  />

                  {/* Vertical Cursor Line & Dot */}
                  <line
                    x1="477"
                    y1="0"
                    x2="477"
                    y2="70"
                    stroke="var(--color-text-faint)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="477"
                    cy="27"
                    r="3.5"
                    fill="var(--color-danger)"
                    stroke="var(--color-surface)"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Stream 3: Potencia */}
          {activeStreams.power && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-[color:var(--color-text-strong)]">
                  <span className="size-2 rounded-full bg-amber-500" /> Potencia
                </span>
                <span className="text-[color:var(--color-text-faint)]">
                  media {avgPower} · máx {maxPower} W · suavizado 30 s
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-muted)]/30 rounded-xl border border-[color:var(--color-border-soft)] p-1 overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {/* V3 Selection Band */}
                  <rect
                    x="420"
                    y="0"
                    width="150"
                    height="70"
                    fill="var(--color-surface-muted)"
                    opacity="0.6"
                  />
                  <line
                    x1="420"
                    y1="0"
                    x2="420"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="570"
                    y1="0"
                    x2="570"
                    y2="70"
                    stroke="var(--color-border-strong)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  <path
                    d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25 L 800 70 L 0 70 Z"
                    fill="var(--color-border-soft)"
                    opacity="0.4"
                  />
                  <path
                    d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25"
                    stroke="var(--color-warning)"
                    strokeWidth="2.5"
                  />

                  {/* Vertical Cursor Line & Dot */}
                  <line
                    x1="477"
                    y1="0"
                    x2="477"
                    y2="70"
                    stroke="var(--color-text-faint)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="477"
                    cy="32"
                    r="3.5"
                    fill="var(--color-warning)"
                    stroke="var(--color-surface)"
                    strokeWidth="2"
                  />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Comparador de Vueltas Section (0-17 km) (Figma 1:1 Node 18685:5014) */}
        <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between text-3xs font-extrabold flex-wrap gap-2">
            <span className="text-[color:var(--color-text-faint)] uppercase tracking-wider">
              COMPARADOR DE VUELTAS · POTENCIA (0-17 KM)
            </span>
            <div className="flex items-center gap-3 text-[color:var(--color-text-muted)] flex-wrap">
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-slate-300" /> V1
              </span>
              <span className="flex items-center gap-1">
                <span className="size-2 rounded-full bg-slate-400" /> V2
              </span>
              <span className="flex items-center gap-1 font-black text-[color:var(--color-text-strong)]">
                <span className="size-2.5 rounded-full bg-[color:var(--color-text-strong)]" /> V3 ·
                PR
              </span>
              <span className="flex items-center gap-1 font-bold text-[color:var(--color-text-strong)]">
                <span className="size-2.5 rounded-full bg-[color:var(--color-warning)]" /> V4 · -12
                %
              </span>
            </div>
          </div>

          <div className="h-24 w-full bg-[color:var(--color-surface-muted)]/30 rounded-xl border border-[color:var(--color-border-soft)] p-2 relative">
            <svg
              className="h-full w-full"
              viewBox="0 0 800 60"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M 0 40 Q 200 25 400 35 T 800 30"
                stroke="var(--color-border-strong)"
                strokeWidth="2"
              />
              <path
                d="M 0 35 Q 200 30 400 25 T 800 40"
                stroke="var(--color-text-faint)"
                strokeWidth="2"
              />
              <path
                d="M 0 25 Q 200 15 400 20 T 800 25"
                stroke="var(--color-text-strong)"
                strokeWidth="3"
              />
              <path
                d="M 0 45 Q 200 40 400 48 T 800 50"
                stroke="var(--color-warning)"
                strokeWidth="2.5"
              />
            </svg>

            <div className="flex justify-between px-6 pt-1 text-4xs font-bold text-[color:var(--color-text-faint)]">
              <span>0</span>
              <span>10</span>
              <span>20</span>
              <span>30</span>
              <span>40</span>
              <span>50</span>
              <span>{session?.metrics.distanceKm || 60} km</span>
            </div>
          </div>
        </div>

        {/* Siku AI Insight Banner (Figma 1:1 Spec Node 18685:5014) */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/60 p-4 shadow-2xs">
          <div className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-accent)] px-2.5 py-1 text-3xs font-black text-[color:var(--color-text-strong)] uppercase tracking-wider shrink-0 shadow-2xs">
            <Sparkles size={12} className="text-[color:var(--color-text-strong)]" />
            <span>SIKU</span>
          </div>
          <span className="text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
            {sukuText.startsWith('SIKU: ') ? sukuText.replace('SIKU: ', '') : sukuText}
          </span>
        </div>
      </div>

      {/* Bottom Peak Metrics Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
            <span className="size-2 rounded-full bg-blue-500" /> VEL. MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">
            {maxSpeed} km/h
          </span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
            en km 13,4 · bajada
          </span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
            <span className="size-2 rounded-full bg-red-500" /> FC MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">
            {maxHr} ppm
          </span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
            en km 43,1 · 3ª subida
          </span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
            <span className="size-2 rounded-full bg-amber-500" /> POTENCIA MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">
            {maxPower} W
          </span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
            pico de 1 s · ver curva
          </span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
            <span className="size-2 rounded-full bg-[color:var(--color-text-strong)] uppercase">
              <span className="size-2 rounded-full bg-[color:var(--color-text-muted)]" /> CADENCIA
              MEDIA
            </span>
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">
            {avgCadence} rpm
          </span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
            estable toda la salida
          </span>
        </div>
      </div>
    </div>
  );
}
