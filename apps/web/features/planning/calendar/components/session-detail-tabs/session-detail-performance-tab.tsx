'use client';

export function SessionDetailPerformanceTab() {
  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailPerformanceTab">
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
  );
}
