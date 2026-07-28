'use client';

import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { SessionDetailDto } from '../../api/contracts/session-detail-contract';

interface SessionDetailGraficaTabProps {
  session?: SessionDetailDto | null;
  sportColor?: string;
}

export function SessionDetailGraficaTab({ session }: SessionDetailGraficaTabProps) {
  const [activeStreams, setActiveStreams] = useState({
    speed: true,
    hr: true,
    power: true,
    cadence: false,
    altitude: false,
  });

  // Lap selection state: null by default (hidden tooltip), click V1-V4 to select & reveal tooltip!
  const [selectedLap, setSelectedLap] = useState<string | null>(null);

  const toggleStream = (key: keyof typeof activeStreams) => {
    setActiveStreams((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const avgSpeed = session?.metrics.avgSpeedKmh || 25.5;
  const maxSpeed = session?.metrics.maxSpeedKmh || 39.3;
  const avgHr = session?.metrics.avgHrBpm || 148;
  const maxHr = session?.metrics.maxHrBpm || 166;
  const avgPower = session?.metrics.avgPowerWatts || 167;
  const maxPower = session?.metrics.maxPowerWatts || 267;
  const avgCadence = session?.metrics.avgCadenceRpm || 89;

  const sukuText =
    session?.sikuInsight ||
    'SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.';

  const lapDetails: Record<string, { label: string; text: string }> = {
    V1: { label: 'V1 · seleccionada', text: '12:10 · 24,2 km/h · 165 W · 142 ppm · calentamiento' },
    V2: { label: 'V2 · seleccionada', text: '25:40 · 26,1 km/h · 178 W · 149 ppm · ritmo constante' },
    V3: { label: 'V3 · seleccionada', text: '38:05 · 26,8 km/h · 182 W · 152 ppm · vuelta más rápida' },
    V4: { label: 'V4 · seleccionada', text: '51:20 · 23,9 km/h · 155 W · 158 ppm · tramo final' },
  };

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailGraficaTab">
      {/* Telemetry Chart Main Card (1:1 Figma Node 18682:59255) */}
      <div className="flex flex-col gap-5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        {/* Top Streams Toggle Pills Row */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <span className="text-xs font-bold text-[color:var(--color-text-faint)] uppercase tracking-wider">
            STREAMS
          </span>

          <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
            <button
              type="button"
              onClick={() => toggleStream('speed')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.speed
                  ? 'border-[#1668B8] bg-white text-[#1668B8]'
                  : 'border-transparent bg-[#F3F3F5] text-[#858C94]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[#1668B8]" /> Velocidad
            </button>
            <button
              type="button"
              onClick={() => toggleStream('hr')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.hr
                  ? 'border-[#B4232A] bg-white text-[#1A1C1D]'
                  : 'border-transparent bg-[#F3F3F5] text-[#858C94]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[#B4232A]" /> FC
            </button>
            <button
              type="button"
              onClick={() => toggleStream('power')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.power
                  ? 'border-[#D2620C] bg-white text-[#1A1C1D]'
                  : 'border-transparent bg-[#F3F3F5] text-[#858C94]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[#D2620C]" /> Potencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('cadence')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.cadence
                  ? 'border-[#34d399] bg-white text-[#1A1C1D]'
                  : 'border-transparent bg-[#F3F3F5] text-[#858C94]'
              }`}
            >
              Cadencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('altitude')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.altitude
                  ? 'border-[#a855f7] bg-white text-[#1A1C1D]'
                  : 'border-transparent bg-[#F3F3F5] text-[#858C94]'
              }`}
            >
              Altitud
            </button>
          </div>
        </div>

        {/* Synchronized Telemetry SVG Graphs Stack */}
        <div className="relative flex flex-col gap-4 pt-1">
          {/* Stream 1: Velocidad */}
          {activeStreams.speed && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[#1A1C1D]">
                  <span className="size-2.5 rounded-full bg-[#1668B8]" />
                  <span className="font-extrabold text-sm">Velocidad</span>
                </span>
                <span className="text-[#858C94] font-normal">
                  media {avgSpeed} · máx {maxSpeed} km/h
                </span>
              </div>
              <div className="relative h-24 w-full bg-[#F4F5F8]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg className="h-full w-full" viewBox="0 0 800 70" fill="none" preserveAspectRatio="none">
                  {/* Interactive Lap Markers V1, V2, V3, V4 */}
                  <text
                    x="140"
                    y="14"
                    fill={selectedLap === 'V1' ? '#1668B8' : '#858C94'}
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={() => setSelectedLap(selectedLap === 'V1' ? null : 'V1')}
                  >
                    V1
                  </text>
                  <text
                    x="360"
                    y="14"
                    fill={selectedLap === 'V2' ? '#1668B8' : '#858C94'}
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={() => setSelectedLap(selectedLap === 'V2' ? null : 'V2')}
                  >
                    V2
                  </text>
                  <text
                    x="477"
                    y="14"
                    fill={selectedLap === 'V3' ? '#1668B8' : '#858C94'}
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={() => setSelectedLap(selectedLap === 'V3' ? null : 'V3')}
                  >
                    V3
                  </text>
                  <text
                    x="680"
                    y="14"
                    fill={selectedLap === 'V4' ? '#1668B8' : '#858C94'}
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={() => setSelectedLap(selectedLap === 'V4' ? null : 'V4')}
                  >
                    V4
                  </text>

                  {/* Active selection shaded column */}
                  {selectedLap && (
                    <>
                      <rect x="420" y="0" width="150" height="70" fill="#E8E8EC" opacity="0.4" />
                      <line x1="420" y1="0" x2="420" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="570" y1="0" x2="570" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="477" y1="0" x2="477" y2="70" stroke="#858C94" strokeWidth="1.5" />
                      <circle cx="477" cy="35" r="3.5" fill="#1668B8" stroke="#ffffff" strokeWidth="2" />
                    </>
                  )}

                  <path d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30 L 800 70 L 0 70 Z" fill="#1668B8" opacity="0.12" />
                  <path d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30" stroke="#1668B8" strokeWidth="2.5" />
                </svg>

                {/* Dynamic Floating Lap Tooltip Badge - ONLY visible when a lap is selected! */}
                {selectedLap && lapDetails[selectedLap] && (
                  <div className="absolute top-1 left-[58%] -translate-x-1/2 flex items-center gap-2.5 rounded-xl border border-[color:var(--color-border)] bg-white px-3.5 py-1.5 shadow-md text-xs font-bold text-[#1A1C1D] z-20">
                    <span className="rounded-md bg-[#d9f926] px-2 py-0.5 text-3xs font-black text-black uppercase">
                      {lapDetails[selectedLap].label}
                    </span>
                    <span>{lapDetails[selectedLap].text}</span>
                  </div>
                )}

                {selectedLap && (
                  <div className="absolute bottom-1 left-[57.5%] -translate-x-1/2 text-3xs font-bold text-[#858C94]">
                    km 40,5
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Stream 2: Frecuencia cardíaca */}
          {activeStreams.hr && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[#1A1C1D]">
                  <span className="size-2.5 rounded-full bg-[#B4232A]" />
                  <span className="font-extrabold text-sm">Frecuencia cardiaca</span>
                </span>
                <span className="text-[#858C94] font-normal">
                  media {avgHr} · máx {maxHr} ppm
                </span>
              </div>
              <div className="relative h-24 w-full bg-[#F4F5F8]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg className="h-full w-full" viewBox="0 0 800 70" fill="none" preserveAspectRatio="none">
                  {selectedLap && (
                    <>
                      <rect x="420" y="0" width="150" height="70" fill="#E8E8EC" opacity="0.4" />
                      <line x1="420" y1="0" x2="420" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="570" y1="0" x2="570" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="477" y1="0" x2="477" y2="70" stroke="#858C94" strokeWidth="1.5" />
                      <circle cx="477" cy="27" r="3.5" fill="#B4232A" stroke="#ffffff" strokeWidth="2" />
                    </>
                  )}

                  <path d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45 L 800 70 L 0 70 Z" fill="#B4232A" opacity="0.1" />
                  <path d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45" stroke="#B4232A" strokeWidth="2.5" />
                </svg>
              </div>
            </div>
          )}

          {/* Stream 3: Potencia */}
          {activeStreams.power && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[#1A1C1D]">
                  <span className="size-2.5 rounded-full bg-[#D2620C]" />
                  <span className="font-extrabold text-sm">Potencia</span>
                </span>
                <span className="text-[#858C94] font-normal">
                  media {avgPower} · máx {maxPower} W · suavizado 30 s
                </span>
              </div>
              <div className="relative h-24 w-full bg-[#F4F5F8]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg className="h-full w-full" viewBox="0 0 800 70" fill="none" preserveAspectRatio="none">
                  {selectedLap && (
                    <>
                      <rect x="420" y="0" width="150" height="70" fill="#E8E8EC" opacity="0.4" />
                      <line x1="420" y1="0" x2="420" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="570" y1="0" x2="570" y2="70" stroke="#858C94" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="477" y1="0" x2="477" y2="70" stroke="#858C94" strokeWidth="1.5" />
                      <circle cx="477" cy="32" r="3.5" fill="#D2620C" stroke="#ffffff" strokeWidth="2" />
                    </>
                  )}

                  <path d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25 L 800 70 L 0 70 Z" fill="#D2620C" opacity="0.1" />
                  <path d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25" stroke="#D2620C" strokeWidth="2.5" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Comparador de Vueltas Section (0-17 km) (Figma 1:1 Spec Node 18682:59255) */}
        <div className="flex flex-col gap-2.5 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between text-xs font-bold flex-wrap gap-2">
            <span className="text-[#858C94] uppercase tracking-wider">
              COMPARADOR DE VUELTAS · POTENCIA (0-17 KM)
            </span>
            <div className="flex items-center gap-3.5 text-xs text-[#858C94] flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedLap(selectedLap === 'V1' ? null : 'V1')}
                className={`flex items-center gap-1.5 transition ${selectedLap === 'V1' ? 'font-extrabold text-[#1668B8]' : ''}`}
              >
                <span className="size-2 rounded-full bg-[#C4C8D0]" /> V1
              </button>
              <button
                type="button"
                onClick={() => setSelectedLap(selectedLap === 'V2' ? null : 'V2')}
                className={`flex items-center gap-1.5 transition ${selectedLap === 'V2' ? 'font-extrabold text-[#1668B8]' : ''}`}
              >
                <span className="size-2 rounded-full bg-[#858C94]" /> V2
              </button>
              <button
                type="button"
                onClick={() => setSelectedLap(selectedLap === 'V3' ? null : 'V3')}
                className={`flex items-center gap-1.5 font-extrabold transition ${selectedLap === 'V3' ? 'text-[#1668B8]' : 'text-[#1A1C1D]'}`}
              >
                <span className="size-2.5 rounded-full bg-[#1A1C1D]" /> V3 · PR
              </button>
              <button
                type="button"
                onClick={() => setSelectedLap(selectedLap === 'V4' ? null : 'V4')}
                className={`flex items-center gap-1.5 font-bold text-[#D2620C] transition ${selectedLap === 'V4' ? 'font-black' : ''}`}
              >
                <span className="size-2.5 rounded-full bg-[#D2620C]" /> V4 · -12 %
              </button>
            </div>
          </div>

          <div className="h-24 w-full bg-[#F4F5F8]/50 rounded-xl border border-[color:var(--color-border-soft)] p-2 relative">
            <svg className="h-full w-full" viewBox="0 0 800 60" fill="none" preserveAspectRatio="none">
              <path d="M 0 40 Q 200 25 400 35 T 800 30" stroke="#C4C8D0" strokeWidth="2" />
              <path d="M 0 35 Q 200 30 400 25 T 800 40" stroke="#858C94" strokeWidth="2" />
              <path d="M 0 25 Q 200 15 400 20 T 800 25" stroke="#1A1C1D" strokeWidth="3" />
              <path d="M 0 45 Q 200 40 400 48 T 800 50" stroke="#D2620C" strokeWidth="2.5" />
            </svg>

            <div className="flex justify-between px-6 pt-1 text-3xs font-bold text-[#858C94]">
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

        {/* Siku AI Insight Banner (1:1 FIGMA NODE 18682:59255 EXACT SOFT LIME CARD & NEON SPARKLES) */}
        <div className="flex items-center gap-3.5 rounded-2xl bg-[#f4fce3] p-4 text-xs font-bold text-[#1A1C1D] border border-[#e4f8b0] shadow-2xs">
          <div className="flex size-9 items-center justify-center rounded-xl bg-[#d9f926] text-black shrink-0 shadow-xs">
            <Sparkles size={18} strokeWidth={2.5} className="text-black" />
          </div>
          <span className="text-[#1A1C1D] font-bold leading-relaxed">
            {sukuText}
          </span>
        </div>

        {/* 4 Bottom KPI Metric Cards (1:1 Figma Node 18682:59255 Spec) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          {/* Card 1: VEL. MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#1668B8]" />
              <span className="text-3xs font-extrabold text-[#858C94] uppercase tracking-wider">
                VEL. MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[#1A1C1D] tracking-tight">
              39,3 <span className="text-xs font-bold text-[#858C94]">km/h</span>
            </span>
            <span className="text-3xs font-semibold text-[#858C94]">
              en km 13,4 · bajada
            </span>
          </div>

          {/* Card 2: FC MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#B4232A]" />
              <span className="text-3xs font-extrabold text-[#858C94] uppercase tracking-wider">
                FC MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[#1A1C1D] tracking-tight">
              166 <span className="text-xs font-bold text-[#858C94]">ppm</span>
            </span>
            <span className="text-3xs font-semibold text-[#858C94]">
              en km 43,1 · 3ª subida
            </span>
          </div>

          {/* Card 3: POTENCIA MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#D2620C]" />
              <span className="text-3xs font-extrabold text-[#858C94] uppercase tracking-wider">
                POTENCIA MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[#1A1C1D] tracking-tight">
              842 <span className="text-xs font-bold text-[#858C94]">W</span>
            </span>
            <span className="text-3xs font-semibold text-[#858C94]">
              pico de 1 s · ver curva
            </span>
          </div>

          {/* Card 4: CADENCIA MEDIA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-white p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[#1A1C1D]" />
              <span className="text-3xs font-extrabold text-[#858C94] uppercase tracking-wider">
                CADENCIA MEDIA
              </span>
            </div>
            <span className="text-2xl font-black text-[#1A1C1D] tracking-tight">
              89 <span className="text-xs font-bold text-[#858C94]">rpm</span>
            </span>
            <span className="text-3xs font-semibold text-[#858C94]">
              estable toda la salida
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
