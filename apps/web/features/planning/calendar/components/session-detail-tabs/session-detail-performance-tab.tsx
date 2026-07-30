'use client';

import { getZoneColorInfo } from '@/shared/ui';
import { Flame, Trophy } from 'lucide-react';

export function SessionDetailPerformanceTab() {
  return (
    <div
      className="flex flex-col gap-6 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-on-primary)] p-6 sm:p-8 text-white shadow-2xl select-none"
      data-component-id="CMP-SessionDetailPerformanceTab"
    >
      {/* 1. TOP HEADER KPIS (Explicit Solid Inline Color Styles to prevent Tailwind JIT Purging) */}
      <div className="flex items-center justify-center gap-6 sm:gap-10 border-b border-[color:var(--color-border)] pb-6 pt-1 w-full flex-wrap">
        {/* Col 1: FTP ESTIMADO */}
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
            style={{ color: 'var(--color-label)' }}
          >
            FTP ESTIMADO
          </span>
          <span
            className="text-3xl font-black tracking-tight leading-none mt-1"
            style={{ color: 'var(--color-primary)' }}
          >
            245{' '}
            <span className="text-xs font-bold ml-0.5" style={{ color: 'var(--color-label)' }}>
              W
            </span>
          </span>
        </div>

        {/* Divider 1 */}
        <div className="hidden sm:block h-9 w-[1px] bg-[color:var(--color-border)]" />

        {/* Col 2: POTENCIA RELATIVA */}
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
            style={{ color: 'var(--color-label)' }}
          >
            POTENCIA RELATIVA
          </span>
          <span className="text-3xl font-black text-white tracking-tight leading-none mt-1">
            3,4{' '}
            <span className="text-xs font-bold ml-0.5" style={{ color: 'var(--color-label)' }}>
              W/kg
            </span>
          </span>
        </div>

        {/* Divider 2 */}
        <div className="hidden sm:block h-9 w-[1px] bg-[color:var(--color-border)]" />

        {/* Col 3: CARGA · TSS */}
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
            style={{ color: 'var(--color-label)' }}
          >
            CARGA · TSS
          </span>
          <span className="text-3xl font-black text-white tracking-tight leading-none mt-1">
            158
          </span>
        </div>

        {/* Divider 3 */}
        <div className="hidden sm:block h-9 w-[1px] bg-[color:var(--color-border)]" />

        {/* Col 4: INTENSIDAD · IF */}
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
            style={{ color: 'var(--color-label)' }}
          >
            INTENSIDAD · IF
          </span>
          <span className="text-3xl font-black text-white tracking-tight leading-none mt-1">
            0,77
          </span>
        </div>

        {/* Divider 4 */}
        <div className="hidden sm:block h-9 w-[1px] bg-[color:var(--color-border)]" />

        {/* Col 5: DESACOPLE PW:FC */}
        <div className="flex flex-col items-center justify-center text-center">
          <span
            className="text-[11px] font-extrabold tracking-[0.08em] uppercase"
            style={{ color: 'var(--color-label)' }}
          >
            DESACOPLE PW:FC
          </span>
          <span
            className="text-3xl font-black tracking-tight leading-none mt-1"
            style={{ color: 'var(--color-warn)' }}
          >
            +4,2
          </span>
        </div>
      </div>

      {/* 2. RECORD BADGES ROW (Centered green outline capsules with icons) */}
      <div className="flex items-center justify-center gap-3 flex-wrap text-center">
        <span className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-primary)]/35 bg-[color:var(--color-primary)]/12 px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          <Trophy size={14} className="text-[color:var(--color-warn)] shrink-0" />
          Nuevo récord de 20 min · 262 W · +8 W vs. tu mejor marca
        </span>
        <span className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-primary)]/35 bg-[color:var(--color-primary)]/12 px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          <Flame size={14} className="text-[color:var(--color-warn)] shrink-0" />
          Mejor 5 min del mes · 305 W
        </span>
      </div>

      {/* 3. POWER CURVE CHART (planning green stroke and gradient bounded to baseline) */}
      <div className="flex flex-col gap-3 pt-2">
        <div
          className="relative flex items-center justify-center text-[11px] font-extrabold uppercase tracking-widest"
          style={{ color: 'var(--color-label)' }}
        >
          <span className="text-center">CURVA DE POTENCIA · MEDIA MÁXIMA</span>
          <div className="absolute right-0 top-0 hidden sm:flex items-center gap-4">
            <span
              className="flex items-center gap-1.5 font-bold text-xs"
              style={{ color: 'var(--color-planning-green-macro)' }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: 'var(--color-planning-green-macro)' }}
              />{' '}
              esta sesión · mejora
            </span>
            <span
              className="flex items-center gap-1.5 font-bold text-xs"
              style={{ color: 'var(--color-label)' }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: 'var(--color-label)' }}
              />{' '}
              --- histórico 90 días
            </span>
          </div>
        </div>

        {/* Seamless SVG Chart */}
        <div className="relative h-64 w-full pt-2">
          <svg
            className="h-full w-full overflow-visible"
            viewBox="0 0 800 170"
            fill="none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-planning-green-macro)"
                  stopOpacity="0.22"
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-planning-green-macro)"
                  stopOpacity="0.02"
                />
              </linearGradient>
            </defs>

            {/* Filled Emerald Area bounded STRICTLY between active emerald line and dashed baseline line */}
            <path
              d="M 40 30 L 150 45 L 280 58 L 410 75 L 540 88 L 670 98 L 760 102 L 760 125 L 670 121 L 540 115 L 410 109 L 280 103 L 150 97 L 40 90 Z"
              fill="url(#emeraldGrad)"
            />

            {/* Dashed 90-day baseline stroke line */}
            <path
              d="M 40 90 L 150 97 L 280 103 L 410 109 L 540 115 L 670 121 L 760 125"
              stroke="var(--color-label)"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            {/* Active session improvement line */}
            <path
              d="M 40 30 L 150 45 L 280 58 L 410 75 L 540 88 L 670 98 L 760 102"
              stroke="var(--color-planning-green-macro)"
              strokeWidth="3"
            />

            {/* Data points & labels */}
            {[
              { x: 40, y: 30, baseY: 90, w: '842 W', base: '810 W', label: '1 s' },
              { x: 150, y: 45, baseY: 97, w: '718 W', base: '690 W', label: '5 s' },
              { x: 280, y: 58, baseY: 103, w: '578 W', base: '555 W', label: '15 s' },
              { x: 410, y: 75, baseY: 109, w: '431 W', base: '415 W', label: '1 min' },
              { x: 540, y: 88, baseY: 115, w: '305 W', base: '296 W', label: '5 min' },
              { x: 670, y: 98, baseY: 121, w: '262 W', base: '254 W', label: '20 min' },
              { x: 760, y: 102, baseY: 125, w: '224 W', base: '218 W', label: '60 min' },
            ].map((pt, idx) => (
              <g key={idx}>
                {/* Baseline dot & text */}
                <circle cx={pt.x} cy={pt.baseY} r="3" fill="var(--color-label)" />
                <text
                  x={pt.x}
                  y={pt.baseY + 14}
                  textAnchor="middle"
                  fill="var(--color-label)"
                  fontSize="9"
                  fontWeight="bold"
                >
                  {pt.base}
                </text>

                {/* Active line dot & text */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4"
                  fill="var(--color-planning-green-macro)"
                  stroke="var(--color-on-primary)"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y - 8}
                  textAnchor="middle"
                  fill="var(--color-planning-green-macro)"
                  fontSize="10"
                  fontWeight="black"
                >
                  {pt.w}
                </text>

                {/* X Axis Timeline Labels */}
                <text
                  x={pt.x}
                  y={162}
                  textAnchor="middle"
                  fill="var(--color-label)"
                  fontSize="9.5"
                  fontWeight="bold"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* 4. POWER TABLE CARD (With 1:1 Duration Column) */}
      <div className="flex flex-col gap-2 rounded-xl bg-[color:var(--color-text-strong)] p-5 border border-[color:var(--color-border)]">
        <div
          className="grid grid-cols-[110px_150px_130px_1fr] text-[11px] font-extrabold uppercase tracking-wider pb-3 border-b border-[color:var(--color-border)]"
          style={{ color: 'var(--color-label)' }}
        >
          <span>DURACIÓN</span>
          <span>HISTÓRICO 90 DÍAS</span>
          <span style={{ color: 'var(--color-planning-green-macro)' }}>ESTA SESIÓN</span>
          <span style={{ color: 'var(--color-planning-green-macro)' }}>MEJORA</span>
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
            className="grid grid-cols-[110px_150px_130px_1fr] items-center text-xs font-bold py-2 border-b border-[color:var(--color-border)]/40 last:border-b-0"
          >
            <span className="text-white font-black">{row.dur}</span>
            <span className="font-bold" style={{ color: 'var(--color-label)' }}>
              {row.hist}
            </span>
            <span className="font-black" style={{ color: 'var(--color-planning-green-macro)' }}>
              {row.sess}
            </span>
            <div className="flex items-center gap-3">
              <div className="h-2.5 w-full max-w-[280px] overflow-hidden rounded-full bg-[color:var(--color-text-strong)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${row.pct}%`,
                    backgroundColor: 'var(--color-planning-green-macro)',
                  }}
                />
              </div>
              <span
                className="text-xs font-black shrink-0"
                style={{ color: 'var(--color-planning-green-macro)' }}
              >
                {row.diff}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 5. TIEMPO EN ZONAS DE POTENCIA (Official Canonical App Tokens getZoneColorInfo(zone)) */}
      <div className="flex flex-col gap-3 pt-2">
        <span
          className="text-center text-[11px] font-extrabold uppercase tracking-widest"
          style={{ color: 'var(--color-label)' }}
        >
          TIEMPO EN ZONAS DE POTENCIA
        </span>

        <div className="flex flex-col gap-2.5">
          {[
            { zone: 'Z1', title: '≤ 137 W', pct: 18, time: '0:29' },
            { zone: 'Z2', title: '138-186 W', pct: 34, time: '0:54' },
            { zone: 'Z3', title: '187-223 W', pct: 27, time: '0:43' },
            { zone: 'Z4', title: '224-261 W', pct: 15, time: '0:24' },
            { zone: 'Z5', title: '> 261 W', pct: 6, time: '0:10' },
          ].map((z) => {
            const zInfo = getZoneColorInfo(z.zone);
            return (
              <div key={z.zone} className="flex items-center gap-3 text-xs font-bold">
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded text-white text-3xs font-black shadow-2xs select-none"
                  style={{ backgroundColor: zInfo.token }}
                >
                  {z.zone}
                </span>
                <span
                  className="w-20 text-3xs font-bold shrink-0"
                  style={{ color: 'var(--color-label)' }}
                >
                  {z.title}
                </span>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[color:var(--color-text-strong)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${z.pct}%`, backgroundColor: zInfo.token }}
                  />
                </div>
                <span className="w-12 text-right text-xs font-extrabold text-white shrink-0">
                  {z.time}
                </span>
                <span
                  className="w-12 text-right text-3xs font-bold shrink-0"
                  style={{ color: 'var(--color-label)' }}
                >
                  {z.pct} %
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* FOOTER SUBTEXT */}
      <span
        className="text-center text-[11px] font-semibold pt-2"
        style={{ color: 'var(--color-label)' }}
      >
        FTP estimado con tus mejores 20 min · datos sobre 2:40:13 de actividad · sincronizado con
        Garmin Edge 530
      </span>
    </div>
  );
}
