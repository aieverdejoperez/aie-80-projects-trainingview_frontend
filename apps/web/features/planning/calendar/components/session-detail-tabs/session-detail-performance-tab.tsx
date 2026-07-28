'use client';

import { Flame, Trophy } from 'lucide-react';

export function SessionDetailPerformanceTab() {
  return (
    <div
      className="flex flex-col gap-6 rounded-2xl border border-[#2E3033] bg-[#141617] p-6 sm:p-8 text-white shadow-2xl select-none"
      data-component-id="CMP-SessionDetailPerformanceTab"
    >
      {/* TOP KPI HEADER BAR - PARTE 1 (Figma Node 18686:5015 1:1 Spec) */}
      <div className="flex items-center justify-between border-b border-[#2E3033] pb-5 pt-1 w-full flex-nowrap overflow-x-auto scrollbar-none">
        {/* Col 1: FTP ESTIMADO */}
        <div className="flex flex-1 flex-col items-center justify-center text-center px-2 min-w-[95px]">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#9CA1A8] uppercase">
            FTP ESTIMADO
          </span>
          <span className="text-[26px] font-black text-[#CCFF00] tracking-tight leading-none mt-1">
            245 <span className="text-[13px] font-extrabold text-[#9CA1A8] ml-0.5">W</span>
          </span>
        </div>

        {/* Divider 1 */}
        <div className="h-10 w-[1px] bg-[#2E3033] shrink-0" />

        {/* Col 2: POTENCIA RELATIVA */}
        <div className="flex flex-1 flex-col items-center justify-center text-center px-2 min-w-[120px]">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#9CA1A8] uppercase">
            POTENCIA RELATIVA
          </span>
          <span className="text-[26px] font-black text-white tracking-tight leading-none mt-1">
            3,4 <span className="text-[13px] font-extrabold text-[#9CA1A8] ml-0.5">W/kg</span>
          </span>
        </div>

        {/* Divider 2 */}
        <div className="h-10 w-[1px] bg-[#2E3033] shrink-0" />

        {/* Col 3: CARGA · TSS */}
        <div className="flex flex-1 flex-col items-center justify-center text-center px-2 min-w-[85px]">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#9CA1A8] uppercase">
            CARGA · TSS
          </span>
          <span className="text-[26px] font-black text-white tracking-tight leading-none mt-1">
            158
          </span>
        </div>

        {/* Divider 3 */}
        <div className="h-10 w-[1px] bg-[#2E3033] shrink-0" />

        {/* Col 4: INTENSIDAD · IF */}
        <div className="flex flex-1 flex-col items-center justify-center text-center px-2 min-w-[100px]">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#9CA1A8] uppercase">
            INTENSIDAD · IF
          </span>
          <span className="text-[26px] font-black text-white tracking-tight leading-none mt-1">
            0,77
          </span>
        </div>

        {/* Divider 4 */}
        <div className="h-10 w-[1px] bg-[#2E3033] shrink-0" />

        {/* Col 5: DESACOPLE PW:FC */}
        <div className="flex flex-1 flex-col items-center justify-center text-center px-2 min-w-[110px]">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#9CA1A8] uppercase">
            DESACOPLE PW:FC
          </span>
          <span className="text-[26px] font-black text-[#FBBF24] tracking-tight leading-none mt-1">
            +4,2
          </span>
        </div>
      </div>

      {/* PARTE 2: Record Badges Row (Exact Figma 1:1 #CCFF00 Fill 0.12 / Stroke 0.35 + Yellow Icons) */}
      <div className="flex items-center justify-center gap-3 flex-wrap text-center">
        <span className="inline-flex items-center justify-center gap-2 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/12 px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          <Trophy size={14} className="text-[#EAB308] shrink-0" />
          Nuevo récord de 20 min · 262 W · +8 W vs. tu mejor marca
        </span>
        <span className="inline-flex items-center justify-center gap-2 rounded-full border border-[#CCFF00]/35 bg-[#CCFF00]/12 px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          <Flame size={14} className="text-[#EAB308] shrink-0" />
          Mejor 5 min del mes · 305 W
        </span>
      </div>

      {/* PARTE 3: Power Curve Chart Section */}
      <div className="flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between text-3xs font-extrabold text-[#9CA1A8] uppercase tracking-widest flex-wrap gap-2">
          <span className="text-center w-full sm:w-auto">CURVA DE POTENCIA · MEDIA MÁXIMA</span>
          <div className="flex items-center justify-center gap-4 w-full sm:w-auto">
            <span className="flex items-center gap-1.5 text-[#CCFF00] font-extrabold">
              <span className="size-2 rounded-full bg-[#CCFF00]" /> esta sesión · mejora
            </span>
            <span className="flex items-center gap-1.5 text-[#9CA1A8] font-extrabold">
              <span className="size-2 rounded-full bg-[#9CA1A8]" /> --- histórico 90 días
            </span>
          </div>
        </div>

        {/* SVG Curve Container */}
        <div className="relative h-60 w-full bg-[#181a1c] rounded-xl border border-[#2E3033] p-4">
          <svg
            className="h-full w-full"
            viewBox="0 0 800 160"
            fill="none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="limeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CCFF00" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#CCFF00" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Filled Lime Area under active line */}
            <path
              d="M 40 30 L 150 42 L 280 54 L 410 70 L 540 82 L 670 92 L 760 96 L 760 135 L 40 135 Z"
              fill="url(#limeGrad)"
            />

            {/* Dashed 90-day baseline stroke line */}
            <path
              d="M 40 85 L 150 92 L 280 98 L 410 104 L 540 110 L 670 116 L 760 120"
              stroke="#9CA1A8"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            {/* Active session improvement line (Lime #CCFF00) */}
            <path
              d="M 40 30 L 150 42 L 280 54 L 410 70 L 540 82 L 670 92 L 760 96"
              stroke="#CCFF00"
              strokeWidth="3"
            />

            {/* Data points & labels */}
            {[
              { x: 40, y: 30, baseY: 85, w: '842 W', base: '810 W', label: '1 s' },
              { x: 150, y: 42, baseY: 92, w: '718 W', base: '690 W', label: '5 s' },
              { x: 280, y: 54, baseY: 98, w: '578 W', base: '555 W', label: '15 s' },
              { x: 410, y: 70, baseY: 104, w: '431 W', base: '415 W', label: '1 min' },
              { x: 540, y: 82, baseY: 110, w: '305 W', base: '296 W', label: '5 min' },
              { x: 670, y: 92, baseY: 116, w: '262 W', base: '254 W', label: '20 min' },
              { x: 760, y: 96, baseY: 120, w: '224 W', base: '218 W', label: '60 min' },
            ].map((pt, idx) => (
              <g key={idx}>
                {/* Baseline dot & text */}
                <circle cx={pt.x} cy={pt.baseY} r="3" fill="#9CA1A8" />
                <text
                  x={pt.x}
                  y={pt.baseY + 13}
                  textAnchor="middle"
                  fill="#9CA1A8"
                  fontSize="8.5"
                  fontWeight="bold"
                >
                  {pt.base}
                </text>

                {/* Active line dot & text */}
                <circle cx={pt.x} cy={pt.y} r="4" fill="#CCFF00" stroke="#141617" strokeWidth="2" />
                <text
                  x={pt.x}
                  y={pt.y - 8}
                  textAnchor="middle"
                  fill="#CCFF00"
                  fontSize="9.5"
                  fontWeight="black"
                >
                  {pt.w}
                </text>

                {/* X Axis Timeline Labels */}
                <text
                  x={pt.x}
                  y={153}
                  textAnchor="middle"
                  fill="#9CA1A8"
                  fontSize="9"
                  fontWeight="extrabold"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* PARTE 4: Power Table (1:1 Figma Grid Layout) */}
      <div className="flex flex-col gap-2 rounded-xl bg-[#181a1c] p-5 border border-[#2E3033]">
        <div className="grid grid-cols-[110px_150px_130px_1fr] text-3xs font-extrabold text-[#9CA1A8] uppercase tracking-wider pb-2.5 border-b border-[#2E3033]">
          <span>DURACIÓN</span>
          <span>HISTÓRICO 90 DÍAS</span>
          <span className="text-[#CCFF00]">ESTA SESIÓN</span>
          <span className="text-[#CCFF00]">MEJORA</span>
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
          <div
            key={idx}
            className="grid grid-cols-[110px_150px_130px_1fr] items-center text-xs font-bold py-2 border-b border-[#2E3033]/40 last:border-b-0"
          >
            <span className="text-white font-extrabold">{row.dur}</span>
            <span className="text-[#9CA1A8]">{row.hist}</span>
            <span className="text-[#CCFF00] font-black">{row.sess}</span>
            <div className="flex items-center gap-3">
              <div className="h-2.5 w-full max-w-[280px] overflow-hidden rounded-full bg-[#1e2227]">
                <div
                  className="h-full bg-[#CCFF00] rounded-full"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <span className="text-[#CCFF00] text-xs font-black shrink-0">{row.diff}</span>
            </div>
          </div>
        ))}
      </div>

      {/* PARTE 5: Tiempo en Zonas de Potencia Section (Exact Figma 1:1) */}
      <div className="flex flex-col gap-3 pt-2">
        <span className="text-center text-3xs font-extrabold text-[#9CA1A8] uppercase tracking-widest">
          TIEMPO EN ZONAS DE POTENCIA
        </span>

        <div className="flex flex-col gap-2.5">
          {[
            { zone: 'Z1', title: '≤ 137 W', bg: 'bg-[#2563eb]', text: 'text-white', pct: 18, time: '0:29', barColor: '#2563eb' },
            { zone: 'Z2', title: '138-186 W', bg: 'bg-[#CCFF00]', text: 'text-black', pct: 34, time: '0:54', barColor: '#CCFF00' },
            { zone: 'Z3', title: '187-223 W', bg: 'bg-[#FBBF24]', text: 'text-black', pct: 27, time: '0:43', barColor: '#FBBF24' },
            { zone: 'Z4', title: '224-261 W', bg: 'bg-[#f97316]', text: 'text-black', pct: 15, time: '0:24', barColor: '#f97316' },
            { zone: 'Z5', title: '> 261 W', bg: 'bg-[#ef4444]', text: 'text-white', pct: 6, time: '0:10', barColor: '#ef4444' },
          ].map((z) => (
            <div key={z.zone} className="flex items-center gap-3 text-xs font-bold">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-md ${z.bg} ${z.text} text-3xs font-black shadow-2xs`}
              >
                {z.zone}
              </span>
              <span className="w-20 text-3xs font-bold text-[#9CA1A8] shrink-0">{z.title}</span>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#1e2227]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${z.pct}%`, backgroundColor: z.barColor }}
                />
              </div>
              <span className="w-12 text-right text-xs font-extrabold text-white shrink-0">
                {z.time}
              </span>
              <span className="w-12 text-right text-3xs font-bold text-[#9CA1A8] shrink-0">
                {z.pct} %
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Subtext (Exact 1:1 Figma) */}
      <span className="text-center text-3xs font-bold text-[#9CA1A8] pt-2">
        FTP estimado con tus mejores 20 min · datos sobre 2:40:13 de actividad · sincronizado con Garmin Edge 530
      </span>
    </div>
  );
}
