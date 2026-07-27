'use client';

import { Activity, Gauge, Heart, Mountain, Sparkles, Zap } from 'lucide-react';
import { useState } from 'react';

export function SessionDetailGraficaTab() {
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

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailGraficaTab">
      {/* Telemetry Chart Main Box */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        {/* Top Streams Toggle Pills Row */}
        <div className="flex items-center justify-between">
          <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            STREAMS DE TELEMETRÍA
          </span>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => toggleStream('speed')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-3xs font-extrabold border transition ${
                activeStreams.speed
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-blue-500" /> Velocidad
            </button>
            <button
              type="button"
              onClick={() => toggleStream('hr')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-3xs font-extrabold border transition ${
                activeStreams.hr
                  ? 'border-red-500 bg-red-50 text-red-700'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-red-500" /> FC
            </button>
            <button
              type="button"
              onClick={() => toggleStream('power')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-3xs font-extrabold border transition ${
                activeStreams.power
                  ? 'border-amber-500 bg-amber-50 text-amber-700'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
              }`}
            >
              <span className="size-2 rounded-full bg-amber-500" /> Potencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('cadence')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-3xs font-extrabold border transition ${
                activeStreams.cadence
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
              }`}
            >
              Cadencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('altitude')}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-3xs font-extrabold border transition ${
                activeStreams.altitude
                  ? 'border-purple-500 bg-purple-50 text-purple-700'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
              }`}
            >
              Altitud
            </button>
          </div>
        </div>

        {/* Synchronized Telemetry SVG Graphs Stack */}
        <div className="flex flex-col gap-4 pt-2">
          {/* Stream 1: Velocidad */}
          {activeStreams.speed && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-blue-600"><span className="size-2 rounded-full bg-blue-500" /> Velocidad</span>
                <span className="text-[color:var(--color-text-faint)]">media 25,5 · máx 39,3 km/h</span>
              </div>
              <div className="relative h-20 w-full bg-[color:var(--color-surface-muted)]/50 rounded-xl border border-[color:var(--color-border-soft)] p-1">
                <svg className="h-full w-full" viewBox="0 0 800 60" fill="none" preserveAspectRatio="none">
                  <path d="M 0 40 Q 100 20 200 35 T 400 15 T 600 45 T 800 25 L 800 60 L 0 60 Z" fill="var(--color-border-soft)" opacity="0.5" />
                  <path d="M 0 40 Q 100 20 200 35 T 400 15 T 600 45 T 800 25" stroke="var(--color-border)" strokeWidth="2" />
                  <line x1="477" y1="0" x2="477" y2="60" stroke="var(--color-text-faint)" strokeWidth="1" strokeDasharray="2 2" />
                  <circle cx="477" cy="30" r="3" fill="var(--color-text-strong)" stroke="var(--color-surface)" strokeWidth="1.5" />
                </svg>

                {/* Floating Tooltip Pill */}
                <div className="absolute top-1 left-[58%] -translate-x-1/2 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 shadow-md text-3xs font-extrabold text-[color:var(--color-text-strong)] z-10">
                  <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.5 text-4xs font-black text-[color:var(--color-text-strong)] uppercase">V3 · seleccionada</span>
                  <span>38:05 · 26,8 km/h · 182 W · 152 ppm · vuelta más rápida</span>
                </div>
              </div>
            </div>
          )}

          {/* Stream 2: Frecuencia cardíaca */}
          {activeStreams.hr && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-red-600"><span className="size-2 rounded-full bg-red-500" /> Frecuencia cardíaca</span>
                <span className="text-[color:var(--color-text-faint)]">media 148 · máx 166 ppm</span>
              </div>
              <div className="relative h-20 w-full bg-[color:var(--color-surface-muted)]/50 rounded-xl border border-[color:var(--color-border-soft)] p-1">
                <svg className="h-full w-full" viewBox="0 0 800 60" fill="none" preserveAspectRatio="none">
                  <path d="M 0 45 Q 100 30 200 40 T 400 20 T 600 35 T 800 40 L 800 60 L 0 60 Z" fill="var(--color-border-soft)" opacity="0.5" />
                  <path d="M 0 45 Q 100 30 200 40 T 400 20 T 600 35 T 800 40" stroke="var(--color-border)" strokeWidth="2" />
                  <line x1="477" y1="0" x2="477" y2="60" stroke="var(--color-text-faint)" strokeWidth="1" strokeDasharray="2 2" />
                  <circle cx="477" cy="22" r="3" fill="var(--color-text-strong)" stroke="var(--color-surface)" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
          )}

          {/* Stream 3: Potencia */}
          {activeStreams.power && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-3xs font-extrabold">
                <span className="flex items-center gap-1.5 text-amber-600"><span className="size-2 rounded-full bg-amber-500" /> Potencia</span>
                <span className="text-[color:var(--color-text-faint)]">media 167 · máx 267 W · suavizado 30 s</span>
              </div>
              <div className="relative h-20 w-full bg-[color:var(--color-surface-muted)]/50 rounded-xl border border-[color:var(--color-border-soft)] p-1">
                <svg className="h-full w-full" viewBox="0 0 800 60" fill="none" preserveAspectRatio="none">
                  <path d="M 0 35 L 50 25 L 100 40 L 150 20 L 200 30 L 250 25 L 300 45 L 350 20 L 400 15 L 450 30 L 500 25 L 550 40 L 600 20 L 650 35 L 700 25 L 750 30 L 800 20 L 800 60 L 0 60 Z" fill="var(--color-border-soft)" opacity="0.5" />
                  <path d="M 0 35 L 50 25 L 100 40 L 150 20 L 200 30 L 250 25 L 300 45 L 350 20 L 400 15 L 450 30 L 500 25 L 550 40 L 600 20 L 650 35 L 700 25 L 750 30 L 800 20" stroke="var(--color-border)" strokeWidth="2" />
                  <line x1="477" y1="0" x2="477" y2="60" stroke="var(--color-text-faint)" strokeWidth="1" strokeDasharray="2 2" />
                  <circle cx="477" cy="28" r="3" fill="var(--color-text-strong)" stroke="var(--color-surface)" strokeWidth="1.5" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Comparador de Vueltas Section */}
        <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between text-3xs font-extrabold">
            <span className="text-[color:var(--color-text-faint)] uppercase tracking-wider">
              COMPARADOR DE VUELTAS · POTENCIA (0-17 KM)
            </span>
            <div className="flex items-center gap-3 text-[color:var(--color-text-muted)]">
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-slate-400" /> V1</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-slate-500" /> V2</span>
              <span className="flex items-center gap-1 font-black text-[color:var(--color-text-strong)]"><span className="size-2 rounded-full bg-[color:var(--color-text-strong)]" /> V3 · PR</span>
              <span className="flex items-center gap-1 text-orange-600 font-bold"><span className="size-2 rounded-full bg-orange-500" /> V4 · -12 %</span>
            </div>
          </div>

          <div className="h-20 w-full bg-[color:var(--color-surface-muted)]/50 rounded-xl border border-[color:var(--color-border-soft)] p-2">
            <svg className="h-full w-full" viewBox="0 0 800 50" fill="none" preserveAspectRatio="none">
              <path d="M 0 35 Q 200 20 400 30 T 800 25" stroke="var(--color-border)" strokeWidth="2" />
              <path d="M 0 30 Q 200 25 400 20 T 800 35" stroke="var(--color-text-faint)" strokeWidth="2" />
              <path d="M 0 20 Q 200 10 400 15 T 800 20" stroke="var(--color-text-strong)" strokeWidth="3" />
              <path d="M 0 40 Q 200 35 400 42 T 800 45" stroke="var(--color-primary)" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* Siku AI Insight Banner */}
        <div className="flex items-center gap-3 rounded-2xl bg-[color:var(--color-accent)] p-4 text-xs font-bold text-[color:var(--color-text-strong)] border border-[color:var(--color-accent-strong)]">
          <div className="flex size-7 items-center justify-center rounded-xl bg-[color:var(--color-text-strong)] text-[color:var(--color-surface-inverse)] shrink-0">
            <Sparkles size={14} />
          </div>
          <span>
            SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.
          </span>
        </div>
      </div>

      {/* Bottom Peak Metrics Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-blue-600 uppercase">
            <span className="size-2 rounded-full bg-blue-500" /> VEL. MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">39,3 km/h</span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">en km 13,4 · bajada</span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-red-600 uppercase">
            <span className="size-2 rounded-full bg-red-500" /> FC MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">166 ppm</span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">en km 43,1 · 3ª subida</span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-amber-600 uppercase">
            <span className="size-2 rounded-full bg-amber-500" /> POTENCIA MÁXIMA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">842 W</span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">pico de 1 s · ver curva</span>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-3xs font-extrabold text-slate-800 uppercase">
            <span className="size-2 rounded-full bg-slate-800" /> CADENCIA MEDIA
          </div>
          <span className="text-xl font-black text-[color:var(--color-text-strong)]">89 rpm</span>
          <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">estable toda la salida</span>
        </div>
      </div>
    </div>
  );
}
