'use client';

import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSessionTelemetryRange } from '../session-detail-ui-mock';
import type { SessionDetailDto } from '../session-detail-ui-types';

interface SessionDetailGraficaTabProps {
  session?: SessionDetailDto | null;
  sportColor?: string;
}

export function SessionDetailGraficaTab({ session }: SessionDetailGraficaTabProps) {
  const telemetryMutation = useSessionTelemetryRange();
  const [activeStreams, setActiveStreams] = useState({
    speed: true,
    hr: true,
    power: true,
    cadence: false,
    altitude: false,
  });

  // Stage 1: Free Hover Cursor Position (0 to 100%)
  const [hoverPct, setHoverPct] = useState<number | null>(58);

  // Stage 2: Locked Selection Range (Click start -> Drag end)
  const [selectionStart, setSelectionStart] = useState<number | null>(45); // default V3 start (~45%)
  const [selectionEnd, setSelectionEnd] = useState<number | null>(70); // default V3 end (~70%)
  const [isSelecting, setIsSelecting] = useState<boolean>(false);
  const [selectedLapName, setSelectedLapName] = useState<string | null>('V3');

  const toggleStream = (key: keyof typeof activeStreams) => {
    setActiveStreams((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalDistanceKm = session?.metrics?.distanceKm || 67.97;
  const totalDurationStr = session?.durationFormatted || '2:40:13';

  // Convert "2:40:13" or "40:15" string to total seconds
  const totalDurationSeconds = useMemo(() => {
    const parts = totalDurationStr.split(':').map(Number);
    const p0 = parts[0] ?? 0;
    const p1 = parts[1] ?? 0;
    const p2 = parts[2] ?? 0;
    if (parts.length === 3) return p0 * 3600 + p1 * 60 + p2;
    if (parts.length === 2) return p0 * 60 + p1;
    return 9613;
  }, [totalDurationStr]);

  const baseAvgSpeed = session?.metrics?.avgSpeedKmh || 25.5;
  const baseMaxSpeed = session?.metrics?.maxSpeedKmh || 39.3;
  const baseAvgHr = session?.metrics?.avgHrBpm || 148;
  const baseMaxHr = session?.metrics?.maxHrBpm || 166;
  const baseAvgPower = session?.metrics?.avgPowerWatts || 167;
  const baseMaxPower = session?.metrics?.maxPowerWatts || 267;
  const baseAvgCadence = session?.metrics?.avgCadenceRpm || 89;

  const sukuText =
    session?.sikuInsight ||
    'SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.';

  // Lap boundaries (0-100%): V1 (0-25%), V2 (25-45%), V3 (45-70%), V4 (70-100%)
  const lapIntervals: Record<string, { start: number; end: number; name: string }> = {
    V1: { start: 0, end: 25, name: 'V1' },
    V2: { start: 25, end: 45, name: 'V2' },
    V3: { start: 45, end: 70, name: 'V3' },
    V4: { start: 70, end: 100, name: 'V4' },
  };

  const handleSelectLap = (lapKey: string) => {
    const lap = lapIntervals[lapKey];
    if (lap) {
      setSelectionStart(lap.start);
      setSelectionEnd(lap.end);
      setSelectedLapName(lap.name);

      telemetryMutation.mutate({
        sessionId: session?.sessionId || 'default-session',
        startPct: lap.start,
        endPct: lap.end,
        startKm: Math.round((lap.start / 100) * totalDistanceKm * 10) / 10,
        endKm: Math.round((lap.end / 100) * totalDistanceKm * 10) / 10,
      });
    }
  };

  // 1. Mouse Move: Move single hair line cursor continuously across graph
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const currentPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setHoverPct(currentPct);

    // If mouse button is held down after click, update selectionEnd (range drag)
    if (isSelecting && selectionStart !== null) {
      setSelectionEnd(currentPct);
    }
  };

  // 2. Mouse Down: Lock start point on click
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setSelectionStart(clickPct);
    setSelectionEnd(clickPct);
    setIsSelecting(true);
    setSelectedLapName('Rango');
  };

  // 3. Mouse Up: Complete selection range and call backend API
  const handleMouseUp = () => {
    setIsSelecting(false);
    if (selectionStart !== null && selectionEnd !== null) {
      const minPct = Math.min(selectionStart, selectionEnd);
      const maxPct = Math.max(selectionStart, selectionEnd);
      telemetryMutation.mutate({
        sessionId: session?.sessionId || 'default-session',
        startPct: minPct,
        endPct: maxPct,
        startKm: Math.round((minPct / 100) * totalDistanceKm * 10) / 10,
        endKm: Math.round((maxPct / 100) * totalDistanceKm * 10) / 10,
      });
    }
  };

  // Double click resets selection to free hover cursor mode
  const handleDoubleClick = () => {
    setSelectionStart(null);
    setSelectionEnd(null);
    setSelectedLapName(null);
  };

  // Compute metrics based on whether a range is selected OR hover cursor active
  const activeMetrics = useMemo(() => {
    const hasSelection =
      selectionStart !== null &&
      selectionEnd !== null &&
      Math.abs(selectionEnd - selectionStart) > 0.5;

    if (hasSelection) {
      const minPct = Math.min(selectionStart!, selectionEnd!);
      const maxPct = Math.max(selectionStart!, selectionEnd!);
      const spanPct = Math.max(1, maxPct - minPct);

      const startKm = Math.round((minPct / 100) * totalDistanceKm * 10) / 10;
      const endKm = Math.round((maxPct / 100) * totalDistanceKm * 10) / 10;

      const rangeSec = Math.round((spanPct / 100) * totalDurationSeconds);
      const m = Math.floor(rangeSec / 60);
      const s = Math.floor(rangeSec % 60);
      const durationFormatted = `${m}:${s < 10 ? '0' : ''}${s}`;

      const midPct = (minPct + maxPct) / 2;
      const speedFactor = 0.9 + Math.sin(midPct / 10) * 0.18;
      const powerFactor = 0.88 + Math.cos(midPct / 12) * 0.22;
      const hrFactor = 0.92 + (midPct / 100) * 0.15;

      return {
        isRange: true,
        label: selectedLapName ? `${selectedLapName} · seleccionada` : 'Rango · seleccionado',
        durationFormatted,
        startKm,
        endKm,
        avgSpeed: Math.round(baseAvgSpeed * speedFactor * 10) / 10,
        avgPower: Math.round(baseAvgPower * powerFactor),
        avgHr: Math.round(baseAvgHr * hrFactor),
        minPct,
        maxPct,
        spanPct,
        centerPct: minPct + spanPct / 2,
      };
    }
    // Single hover line cursor mode
    const posPct = hoverPct ?? 50;
    const pointKm = Math.round((posPct / 100) * totalDistanceKm * 10) / 10;
    const pointSec = Math.round((posPct / 100) * totalDurationSeconds);
    const m = Math.floor(pointSec / 60);
    const s = Math.floor(pointSec % 60);
    const durationFormatted = `${m}:${s < 10 ? '0' : ''}${s}`;

    const speedFactor = 0.9 + Math.sin(posPct / 10) * 0.18;
    const powerFactor = 0.88 + Math.cos(posPct / 12) * 0.22;
    const hrFactor = 0.92 + (posPct / 100) * 0.15;

    return {
      isRange: false,
      label: `km ${pointKm}`,
      durationFormatted,
      startKm: pointKm,
      endKm: pointKm,
      avgSpeed: Math.round(baseAvgSpeed * speedFactor * 10) / 10,
      avgPower: Math.round(baseAvgPower * powerFactor),
      avgHr: Math.round(baseAvgHr * hrFactor),
      minPct: posPct,
      maxPct: posPct,
      spanPct: 0,
      centerPct: posPct,
    };
  }, [
    selectionStart,
    selectionEnd,
    hoverPct,
    totalDistanceKm,
    totalDurationSeconds,
    baseAvgSpeed,
    baseAvgPower,
    baseAvgHr,
    selectedLapName,
  ]);

  return (
    <div
      className="flex flex-col gap-6 select-none"
      data-component-id="CMP-SessionDetailGraficaTab"
    >
      {/* 1. TOP SUMMARY KPIS ROW (1:1 Figma Node 18682:59255 Spec) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-2 border-b border-[color:var(--color-border-soft)]">
        <div className="flex flex-col">
          <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
            DISTANCIA
          </span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
            {totalDistanceKm}{' '}
            <span className="text-xs font-bold text-[color:var(--color-label)]">km</span>
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
            TIEMPO
          </span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
            {totalDurationStr}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
            VEL. MEDIA
          </span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
            {baseAvgSpeed}{' '}
            <span className="text-xs font-bold text-[color:var(--color-label)]">km/h</span>
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
            POTENCIA
          </span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
            {baseAvgPower}{' '}
            <span className="text-xs font-bold text-[color:var(--color-label)]">W</span>
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
            FC MEDIA
          </span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
            {baseAvgHr}{' '}
            <span className="text-xs font-bold text-[color:var(--color-label)]">ppm</span>
          </span>
        </div>
      </div>

      {/* 2. STREAMS MAIN CARD (1:1 Figma Node 18682:59255) */}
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
                  ? 'border-[color:var(--color-stream-speed)] bg-[color:var(--color-surface)] text-[color:var(--color-stream-speed)] shadow-2xs'
                  : 'border-transparent bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-speed)]" />{' '}
              Velocidad
            </button>
            <button
              type="button"
              onClick={() => toggleStream('hr')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.hr
                  ? 'border-[color:var(--color-stream-hr)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
                  : 'border-transparent bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-hr)]" /> FC
            </button>
            <button
              type="button"
              onClick={() => toggleStream('power')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.power
                  ? 'border-[color:var(--color-stream-power)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
                  : 'border-transparent bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]'
              }`}
            >
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-power)]" />{' '}
              Potencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('cadence')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.cadence
                  ? 'border-[color:var(--color-stream-cadence)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
                  : 'border-transparent bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]'
              }`}
            >
              Cadencia
            </button>
            <button
              type="button"
              onClick={() => toggleStream('altitude')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 transition border ${
                activeStreams.altitude
                  ? 'border-[color:var(--color-stream-altitude)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
                  : 'border-transparent bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]'
              }`}
            >
              Altitud
            </button>
          </div>
        </div>

        {/* Synchronized Telemetry SVG Graphs Stack with 2-Stage Interaction (Hover Cursor + Click & Drag Range) */}
        <div
          className="relative flex flex-col gap-4 pt-1 cursor-crosshair active:cursor-ew-resize"
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onDoubleClick={handleDoubleClick}
        >
          {/* Stream 1: Velocidad */}
          {activeStreams.speed && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[color:var(--color-text-strong)]">
                  <span className="size-2.5 rounded-full bg-[color:var(--color-stream-speed)]" />
                  <span className="font-extrabold text-sm">Velocidad</span>
                </span>
                <span className="text-[color:var(--color-label)] font-normal">
                  media {baseAvgSpeed} · máx {baseMaxSpeed} km/h
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-inset)]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {/* Interactive Lap Markers V1, V2, V3, V4 */}
                  <text
                    x="12%"
                    y="14"
                    fill={
                      selectedLapName === 'V1'
                        ? '[color:var(--color-stream-speed)]'
                        : '[color:var(--color-label)]'
                    }
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLap('V1');
                    }}
                  >
                    V1
                  </text>
                  <text
                    x="35%"
                    y="14"
                    fill={
                      selectedLapName === 'V2'
                        ? '[color:var(--color-stream-speed)]'
                        : '[color:var(--color-label)]'
                    }
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLap('V2');
                    }}
                  >
                    V2
                  </text>
                  <text
                    x="58%"
                    y="14"
                    fill={
                      selectedLapName === 'V3'
                        ? '[color:var(--color-stream-speed)]'
                        : '[color:var(--color-label)]'
                    }
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLap('V3');
                    }}
                  >
                    V3
                  </text>
                  <text
                    x="85%"
                    y="14"
                    fill={
                      selectedLapName === 'V4'
                        ? '[color:var(--color-stream-speed)]'
                        : '[color:var(--color-label)]'
                    }
                    fontSize="10"
                    fontWeight="bold"
                    className="cursor-pointer hover:font-black"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLap('V4');
                    }}
                  >
                    V4
                  </text>

                  {/* Render Shaded Range Selection OR Single Vertical Cursor Line */}
                  {activeMetrics.isRange ? (
                    <>
                      <rect
                        x={`${activeMetrics.minPct}%`}
                        y="0"
                        width={`${activeMetrics.spanPct}%`}
                        height="70"
                        fill="[color:var(--color-border)]"
                        opacity="0.55"
                      />
                      <line
                        x1={`${activeMetrics.minPct}%`}
                        y1="0"
                        x2={`${activeMetrics.minPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.maxPct}%`}
                        y1="0"
                        x2={`${activeMetrics.maxPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="35"
                        r="3.5"
                        fill="[color:var(--color-stream-speed)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  ) : (
                    <>
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-stream-speed)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="35"
                        r="3.5"
                        fill="[color:var(--color-stream-speed)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  )}

                  <path
                    d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30 L 800 70 L 0 70 Z"
                    fill="[color:var(--color-stream-speed)]"
                    opacity="0.12"
                  />
                  <path
                    d="M 0 45 Q 100 25 200 40 T 400 20 T 600 50 T 800 30"
                    stroke="[color:var(--color-stream-speed)]"
                    strokeWidth="2.5"
                  />
                </svg>

                {/* Dynamic Floating Tooltip Pill */}
                <div
                  className="absolute top-1 flex items-center gap-2.5 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-1.5 shadow-md text-xs font-bold text-[color:var(--color-text-strong)] z-20 pointer-events-none whitespace-nowrap transition-all"
                  style={{
                    left: `${Math.max(26, Math.min(74, activeMetrics.centerPct))}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <span className="rounded-md bg-[color:var(--color-primary-light)] px-2 py-0.5 text-3xs font-black text-[color:var(--color-on-primary)] uppercase">
                    {activeMetrics.label}
                  </span>
                  <span>
                    {activeMetrics.durationFormatted} · {activeMetrics.avgSpeed} km/h ·{' '}
                    {activeMetrics.avgPower} W · {activeMetrics.avgHr} ppm
                    {selectedLapName === 'V3' ? ' · vuelta más rápida' : ''}
                  </span>
                </div>

                <div
                  className="absolute bottom-1 text-3xs font-bold text-[color:var(--color-label)] pointer-events-none"
                  style={{ left: `${activeMetrics.centerPct}%`, transform: 'translateX(-50%)' }}
                >
                  {activeMetrics.isRange
                    ? `km ${activeMetrics.startKm} - ${activeMetrics.endKm}`
                    : `km ${activeMetrics.startKm}`}
                </div>
              </div>
            </div>
          )}

          {/* Stream 2: Frecuencia cardíaca */}
          {activeStreams.hr && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[color:var(--color-text-strong)]">
                  <span className="size-2.5 rounded-full bg-[color:var(--color-stream-hr)]" />
                  <span className="font-extrabold text-sm">Frecuencia cardiaca</span>
                </span>
                <span className="text-[color:var(--color-label)] font-normal">
                  media {baseAvgHr} · máx {baseMaxHr} ppm
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-inset)]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {activeMetrics.isRange ? (
                    <>
                      <rect
                        x={`${activeMetrics.minPct}%`}
                        y="0"
                        width={`${activeMetrics.spanPct}%`}
                        height="70"
                        fill="[color:var(--color-border)]"
                        opacity="0.55"
                      />
                      <line
                        x1={`${activeMetrics.minPct}%`}
                        y1="0"
                        x2={`${activeMetrics.minPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.maxPct}%`}
                        y1="0"
                        x2={`${activeMetrics.maxPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="27"
                        r="3.5"
                        fill="[color:var(--color-stream-hr)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  ) : (
                    <>
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-stream-hr)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="27"
                        r="3.5"
                        fill="[color:var(--color-stream-hr)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  )}

                  <path
                    d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45 L 800 70 L 0 70 Z"
                    fill="[color:var(--color-stream-hr)]"
                    opacity="0.1"
                  />
                  <path
                    d="M 0 50 Q 100 35 200 45 T 400 25 T 600 40 T 800 45"
                    stroke="[color:var(--color-stream-hr)]"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Stream 3: Potencia */}
          {activeStreams.power && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-2 text-[color:var(--color-text-strong)]">
                  <span className="size-2.5 rounded-full bg-[color:var(--color-stream-power)]" />
                  <span className="font-extrabold text-sm">Potencia</span>
                </span>
                <span className="text-[color:var(--color-label)] font-normal">
                  media {baseAvgPower} · máx {baseMaxPower} W · suavizado 30 s
                </span>
              </div>
              <div className="relative h-24 w-full bg-[color:var(--color-surface-inset)]/50 rounded-xl border border-[color:var(--color-border-soft)] overflow-hidden">
                <svg
                  className="h-full w-full"
                  viewBox="0 0 800 70"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  {activeMetrics.isRange ? (
                    <>
                      <rect
                        x={`${activeMetrics.minPct}%`}
                        y="0"
                        width={`${activeMetrics.spanPct}%`}
                        height="70"
                        fill="[color:var(--color-border)]"
                        opacity="0.55"
                      />
                      <line
                        x1={`${activeMetrics.minPct}%`}
                        y1="0"
                        x2={`${activeMetrics.minPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.maxPct}%`}
                        y1="0"
                        x2={`${activeMetrics.maxPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-label)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="32"
                        r="3.5"
                        fill="[color:var(--color-stream-power)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  ) : (
                    <>
                      <line
                        x1={`${activeMetrics.centerPct}%`}
                        y1="0"
                        x2={`${activeMetrics.centerPct}%`}
                        y2="70"
                        stroke="[color:var(--color-stream-power)]"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={`${activeMetrics.centerPct}%`}
                        cy="32"
                        r="3.5"
                        fill="[color:var(--color-stream-power)]"
                        stroke="var(--color-surface)"
                        strokeWidth="2"
                      />
                    </>
                  )}

                  <path
                    d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25 L 800 70 L 0 70 Z"
                    fill="[color:var(--color-stream-power)]"
                    opacity="0.1"
                  />
                  <path
                    d="M 0 40 L 50 30 L 100 45 L 150 25 L 200 35 L 250 30 L 300 50 L 350 25 L 400 20 L 450 35 L 500 30 L 550 45 L 600 25 L 650 40 L 700 30 L 750 35 L 800 25"
                    stroke="[color:var(--color-stream-power)]"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Comparador de Vueltas Section (0-17 km) (Figma 1:1 Spec Node 18682:59255) */}
        <div className="flex flex-col gap-2.5 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between text-xs font-bold flex-wrap gap-2">
            <span className="text-[color:var(--color-label)] uppercase tracking-wider">
              COMPARADOR DE VUELTAS · POTENCIA (0-17 KM)
            </span>
            <div className="flex items-center gap-3.5 text-xs text-[color:var(--color-label)] flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectLap('V1')}
                className={`flex items-center gap-1.5 transition cursor-pointer hover:font-bold ${selectedLapName === 'V1' ? 'font-extrabold text-[color:var(--color-stream-speed)]' : ''}`}
              >
                <span className="size-2 rounded-full bg-[color:var(--color-border)]" /> V1
              </button>
              <button
                type="button"
                onClick={() => handleSelectLap('V2')}
                className={`flex items-center gap-1.5 transition cursor-pointer hover:font-bold ${selectedLapName === 'V2' ? 'font-extrabold text-[color:var(--color-stream-speed)]' : ''}`}
              >
                <span className="size-2 rounded-full bg-[color:var(--color-label)]" /> V2
              </button>
              <button
                type="button"
                onClick={() => handleSelectLap('V3')}
                className={`flex items-center gap-1.5 font-extrabold transition cursor-pointer ${selectedLapName === 'V3' ? 'text-[color:var(--color-stream-speed)]' : 'text-[color:var(--color-text-strong)]'}`}
              >
                <span className="size-2.5 rounded-full bg-[color:var(--color-text-strong)]" /> V3 ·
                PR
              </button>
              <button
                type="button"
                onClick={() => handleSelectLap('V4')}
                className={`flex items-center gap-1.5 font-bold text-[color:var(--color-stream-power)] transition cursor-pointer ${selectedLapName === 'V4' ? 'font-black' : ''}`}
              >
                <span className="size-2.5 rounded-full bg-[color:var(--color-stream-power)]" /> V4 ·
                -12 %
              </button>
            </div>
          </div>

          <div className="h-24 w-full bg-[color:var(--color-surface-inset)]/50 rounded-xl border border-[color:var(--color-border-soft)] p-2 relative">
            <svg
              className="h-full w-full"
              viewBox="0 0 800 60"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M 0 40 Q 200 25 400 35 T 800 30"
                stroke="[color:var(--color-border)]"
                strokeWidth="2"
              />
              <path
                d="M 0 35 Q 200 30 400 25 T 800 40"
                stroke="[color:var(--color-label)]"
                strokeWidth="2"
              />
              <path
                d="M 0 25 Q 200 15 400 20 T 800 25"
                stroke="[color:var(--color-text-strong)]"
                strokeWidth="3"
              />
              <path
                d="M 0 45 Q 200 40 400 48 T 800 50"
                stroke="[color:var(--color-stream-power)]"
                strokeWidth="2.5"
              />
            </svg>

            <div className="flex justify-between px-6 pt-1 text-3xs font-bold text-[color:var(--color-label)]">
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

        {/* Siku AI Insight Banner (1:1 FIGMA NODE 18682:59255 EXACT SOFT LIME CARD & NEON SPARKLES) */}
        <div className="flex items-center gap-3.5 rounded-2xl bg-[color:var(--color-primary-soft)] p-4 text-xs font-bold text-[color:var(--color-text-strong)] border border-[color:var(--color-primary-light)] shadow-2xs">
          <div className="flex size-9 items-center justify-center rounded-xl bg-[color:var(--color-primary-light)] text-[color:var(--color-on-primary)] shrink-0 shadow-xs">
            <Sparkles
              size={18}
              strokeWidth={2.5}
              className="text-[color:var(--color-on-primary)]"
            />
          </div>
          <span className="text-[color:var(--color-text-strong)] font-bold leading-relaxed">
            {sukuText}
          </span>
        </div>

        {/* 4 Bottom KPI Metric Cards (1:1 Figma Node 18682:59255 Spec) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          {/* Card 1: VEL. MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-speed)]" />
              <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
                VEL. MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
              {baseMaxSpeed}{' '}
              <span className="text-xs font-bold text-[color:var(--color-label)]">km/h</span>
            </span>
            <span className="text-3xs font-semibold text-[color:var(--color-label)]">
              en km 13,4 · bajada
            </span>
          </div>

          {/* Card 2: FC MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-hr)]" />
              <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
                FC MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
              {baseMaxHr}{' '}
              <span className="text-xs font-bold text-[color:var(--color-label)]">ppm</span>
            </span>
            <span className="text-3xs font-semibold text-[color:var(--color-label)]">
              en km 43,1 · 3ª subida
            </span>
          </div>

          {/* Card 3: POTENCIA MÁXIMA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[color:var(--color-stream-power)]" />
              <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
                POTENCIA MÁXIMA
              </span>
            </div>
            <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
              {baseMaxPower}{' '}
              <span className="text-xs font-bold text-[color:var(--color-label)]">W</span>
            </span>
            <span className="text-3xs font-semibold text-[color:var(--color-label)]">
              pico de 1 s · ver curva
            </span>
          </div>

          {/* Card 4: CADENCIA MEDIA */}
          <div className="flex flex-col gap-1 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-[color:var(--color-text-strong)]" />
              <span className="text-3xs font-extrabold text-[color:var(--color-label)] uppercase tracking-wider">
                CADENCIA MEDIA
              </span>
            </div>
            <span className="text-2xl font-black text-[color:var(--color-text-strong)] tracking-tight">
              {baseAvgCadence}{' '}
              <span className="text-xs font-bold text-[color:var(--color-label)]">rpm</span>
            </span>
            <span className="text-3xs font-semibold text-[color:var(--color-label)]">
              estable toda la salida
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
