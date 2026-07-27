'use client';

import { Award, Flame, FlameKindling, TrendingUp, Trophy, Users } from 'lucide-react';

export function SessionDetailPerformanceTab() {
  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailPerformanceTab">
      {/* Top 30 Days Comparison Capsule Bar */}
      <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs flex-wrap gap-2">
        <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          VS. TUS ÚLTIMOS 30 DÍAS
        </span>

        <div className="flex items-center gap-3 flex-wrap text-xs font-bold text-[color:var(--color-text-strong)]">
          <span className="rounded-full bg-[color:var(--color-surface-muted)] px-3 py-1">
            Potencia media <b className="text-emerald-600">↗ +6 %</b>
          </span>
          <span className="rounded-full bg-[color:var(--color-surface-muted)] px-3 py-1">
            FC media <b className="text-emerald-600">↘ -3 ppm</b>
          </span>
          <span className="rounded-full bg-[color:var(--color-surface-muted)] px-3 py-1">
            Vel. media <b className="text-emerald-600">↗ +0,8 km/h</b>
          </span>
          <span className="rounded-full bg-[color:var(--color-surface-muted)] px-3 py-1">
            Carga TSS <b className="text-emerald-600">↗ +12</b>
          </span>
          <span className="rounded-full bg-[color:var(--color-accent)] px-3 py-1 text-[color:var(--color-text-strong)] font-extrabold flex items-center gap-1">
            <Users size={12} /> Top 18 % de la comunidad en este circuito
          </span>
        </div>
      </div>

      {/* Hero Dark Container (Figma Sleek Dark Mode Node 18682:59381 1:1) */}
      <div className="flex flex-col gap-6 rounded-3xl bg-slate-950 p-6 sm:p-8 text-white shadow-xl">
        {/* Top Header Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center border-b border-slate-800 pb-6">
          <div className="flex flex-col items-center">
            <span className="text-4xs font-black tracking-widest text-slate-400 uppercase">FTP ESTIMADO</span>
            <span className="text-2xl font-black text-emerald-400">245 <span className="text-xs font-normal">W</span></span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-4xs font-black tracking-widest text-slate-400 uppercase">POTENCIA RELATIVA</span>
            <span className="text-2xl font-black text-white">3,4 <span className="text-xs font-normal">W/kg</span></span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-4xs font-black tracking-widest text-slate-400 uppercase">CARGA · TSS</span>
            <span className="text-2xl font-black text-white">158</span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-4xs font-black tracking-widest text-slate-400 uppercase">INTENSIDAD · IF</span>
            <span className="text-2xl font-black text-white">0,77</span>
          </div>

          <div className="flex flex-col items-center col-span-2 sm:col-span-1">
            <span className="text-4xs font-black tracking-widest text-slate-400 uppercase">DESACOPLE PW:FC</span>
            <span className="text-2xl font-black text-amber-400">+4,2</span>
          </div>
        </div>

        {/* Record Badges */}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-950/40 px-4 py-1.5 text-xs font-bold text-emerald-300">
            <Trophy size={14} className="text-amber-400" /> Nuevo récord de 20 min · 262 W · +8 W vs. tu mejor marca
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-950/40 px-4 py-1.5 text-xs font-bold text-emerald-300">
            <Flame size={14} className="text-orange-400" /> Mejor 5 min del mes · 305 W
          </span>
        </div>

        {/* Power Curve Chart (Figma 1:1 with 90-day Grey Area Baseline + Active Session Emerald Area) */}
        <div className="flex flex-col gap-2 pt-2">
          <div className="flex items-center justify-between text-4xs font-extrabold text-slate-400 uppercase tracking-widest">
            <span>CURVA DE POTENCIA · MEDIA MÁXIMA</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-emerald-400"><span className="size-2 rounded-full bg-emerald-400" /> esta sesión · mejora</span>
              <span className="flex items-center gap-1 text-slate-400"><span className="size-2 rounded-full bg-slate-500" /> --- histórico 90 días</span>
            </div>
          </div>

          <div className="relative h-48 w-full bg-slate-900/60 rounded-2xl border border-slate-800 p-4">
            <svg className="h-full w-full" viewBox="0 0 800 130" fill="none" preserveAspectRatio="none">
              {/* 1. Filled Grey Polygon Area below 90-day baseline */}
              <path
                d="M 40 75 L 150 80 L 280 85 L 410 90 L 540 95 L 670 100 L 760 103 L 760 115 L 40 115 Z"
                fill="var(--color-border-strong)"
                opacity="0.15"
              />

              {/* 2. Filled Emerald Polygon Area between active line and 90-day baseline */}
              <path
                d="M 40 25 L 150 35 L 280 45 L 410 60 L 540 70 L 670 78 L 760 82 L 760 103 L 670 100 L 540 95 L 410 90 L 280 85 L 150 80 L 40 75 Z"
                fill="var(--color-accent)"
                opacity="0.2"
              />

              {/* 3. Dashed 90-day baseline stroke line */}
              <path
                d="M 40 75 L 150 80 L 280 85 L 410 90 L 540 95 L 670 100 L 760 103"
                stroke="var(--color-text-faint)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              {/* 4. Active session improvement line (Emerald) */}
              <path
                d="M 40 25 L 150 35 L 280 45 L 410 60 L 540 70 L 670 78 L 760 82"
                stroke="var(--color-accent)"
                strokeWidth="3"
              />

              {/* Data points & labels */}
              {[
                { x: 40, y: 25, baseY: 75, w: '842 W', base: '810 W', label: '1 s' },
                { x: 150, y: 35, baseY: 80, w: '718 W', base: '690 W', label: '5 s' },
                { x: 280, y: 45, baseY: 85, w: '578 W', base: '555 W', label: '15 s' },
                { x: 410, y: 60, baseY: 90, w: '431 W', base: '415 W', label: '1 min' },
                { x: 540, y: 70, baseY: 95, w: '305 W', base: '296 W', label: '5 min' },
                { x: 670, y: 78, baseY: 100, w: '262 W', base: '254 W', label: '20 min' },
                { x: 760, y: 82, baseY: 103, w: '224 W', base: '218 W', label: '60 min' },
              ].map((pt, idx) => (
                <g key={idx}>
                  {/* Baseline circle point */}
                  <circle cx={pt.x} cy={pt.baseY} r="3" fill="var(--color-text-faint)" />
                  <text x={pt.x} y={pt.baseY + 11} textAnchor="middle" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">
                    {pt.base}
                  </text>

                  {/* Active line circle point */}
                  <circle cx={pt.x} cy={pt.y} r="4" fill="var(--color-accent)" stroke="var(--color-surface-inverse)" strokeWidth="2" />
                  <text x={pt.x} y={pt.y - 8} textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="black">
                    {pt.w}
                  </text>

                  {/* X Axis Timeline Labels */}
                  <text x={pt.x} y={126} textAnchor="middle" fill="var(--color-text-faint)" fontSize="9" fontWeight="bold">
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Power Table & Bars */}
        <div className="flex flex-col gap-2 rounded-2xl bg-slate-900/40 p-4 border border-slate-800">
          <div className="grid grid-cols-4 text-4xs font-extrabold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-800">
            <span>DURACIÓN</span>
            <span>HISTÓRICO 90 DÍAS</span>
            <span>ESTA SESIÓN</span>
            <span>MEJORA</span>
          </div>

          {[
            { dur: '1 s', hist: '810 W', sess: '842 W', diff: '+32 W', pct: 95 },
            { dur: '5 s', hist: '690 W', sess: '718 W', diff: '+28 W', pct: 85 },
            { dur: '15 s', hist: '555 W', sess: '578 W', diff: '+23 W', pct: 75 },
            { dur: '1 min', hist: '415 W', sess: '431 W', diff: '+16 W', pct: 60 },
            { dur: '5 min', hist: '296 W', sess: '305 W', diff: '+9 W', pct: 48 },
            { dur: '20 min', hist: '254 W', sess: '262 W', diff: '+8 W', pct: 40 },
            { dur: '60 min', hist: '218 W', sess: '224 W', diff: '+6 W', pct: 32 },
          ].map((row, idx) => (
            <div key={idx} className="grid grid-cols-4 items-center text-xs font-bold py-1">
              <span className="text-slate-300">{row.dur}</span>
              <span className="text-slate-400">{row.hist}</span>
              <span className="text-emerald-400 font-extrabold">{row.sess}</span>
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-emerald-400" style={{ width: `${row.pct}%` }} />
                </div>
                <span className="text-emerald-400 text-3xs font-extrabold shrink-0">{row.diff}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Tiempo en Zonas de Potencia */}
        <div className="flex flex-col gap-3 pt-2">
          <span className="text-center text-4xs font-extrabold text-slate-400 uppercase tracking-widest">
            TIEMPO EN ZONAS DE POTENCIA
          </span>

          <div className="flex flex-col gap-2">
            {[
              { zone: 'Z1', title: '≤ 137 W', color: 'bg-blue-500', pct: 18, time: '0:29' },
              { zone: 'Z2', title: '138-186 W', color: 'bg-emerald-400', pct: 34, time: '0:54' },
              { zone: 'Z3', title: '187-223 W', color: 'bg-amber-400', pct: 27, time: '0:43' },
              { zone: 'Z4', title: '224-261 W', color: 'bg-orange-500', pct: 15, time: '0:24' },
              { zone: 'Z5', title: '> 261 W', color: 'bg-red-500', pct: 6, time: '0:10' },
            ].map((z) => (
              <div key={z.zone} className="flex items-center gap-3 text-xs font-bold">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-md ${z.color} text-3xs font-black text-black`}>
                  {z.zone}
                </span>
                <span className="w-20 text-3xs text-slate-400 shrink-0">{z.title}</span>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className={`h-full ${z.color}`} style={{ width: `${z.pct}%` }} />
                </div>
                <span className="w-10 text-right text-xs text-white shrink-0">{z.time}</span>
                <span className="w-10 text-right text-3xs text-slate-400 shrink-0">{z.pct} %</span>
              </div>
            ))}
          </div>
        </div>

        <span className="text-center text-4xs font-semibold text-slate-500 pt-2">
          FTP estimado con tus mejores 20 min · datos sobre 2:40:13 de actividad · sincronizado con Garmin Edge 530
        </span>
      </div>
    </div>
  );
}
