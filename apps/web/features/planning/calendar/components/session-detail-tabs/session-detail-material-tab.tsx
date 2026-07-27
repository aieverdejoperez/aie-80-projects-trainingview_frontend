'use client';

import { Button } from '@/shared/ui';
import { CheckCircle2, Circle } from 'lucide-react';

export function SessionDetailMaterialTab() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6" data-component-id="CMP-SessionDetailMaterialTab">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">NUTRICIÓN E HIDRATACIÓN</span>
          {[
            { name: 'Bidón 750 ml · agua', sub: 'hidratación base', qty: '×1', checked: true },
            { name: 'Bidón 750 ml · electrolitos', sub: 'sales para 2:40 de salida', qty: '×1', checked: true },
            { name: 'Gel energético · 40 g CH', sub: '1 cada 45 min', qty: '×3', SIKU: true, checked: true },
            { name: 'Barrita energética', sub: 'en la primera mitad', qty: '×2', checked: true },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={16} className="text-emerald-500" />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.name}</span>
                    {item.SIKU && <span className="rounded bg-[color:var(--color-accent)] px-1 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)]">SIKU</span>}
                  </div>
                  <span className="text-3xs text-[color:var(--color-text-faint)]">{item.sub}</span>
                </div>
              </div>
              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.qty}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">MECÁNICA Y RECAMBIOS</span>
          {[
            { name: 'Cámara de recambio 700×28', sub: 'obligatorio en salidas de más de 2 h', qty: '×2', checked: true },
            { name: 'Inflador CO2 + bomba mini', sub: 'salida grupal', qty: '×1', checked: true },
            { name: 'Multiherramienta con tronchacadenas', sub: 'recomendación', qty: '×1', SIKU: true, checked: true },
            { name: 'Desmontables', sub: 'repuesto', qty: '×2', checked: false },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3">
              <div className="flex items-center gap-3">
                {item.checked ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Circle size={16} className="text-slate-300" />}
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.name}</span>
                    {item.SIKU && <span className="rounded bg-[color:var(--color-accent)] px-1 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)]">SIKU</span>}
                  </div>
                  <span className="text-3xs text-[color:var(--color-text-faint)]">{item.sub}</span>
                </div>
              </div>
              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{item.qty}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-2">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">INDICACIÓN DE LA SESIÓN</span>
          <p className="text-xs font-semibold text-[color:var(--color-text-strong)] italic">
            "Llevad dos bidones y el cortavientos: a la vuelta hay viento de cara y en Binissalem refresca."
          </p>
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">— Sergi · en la sesión Tempo 3x15</span>
        </div>

        <div className="rounded-2xl border border-[color:var(--color-accent)] bg-[color:var(--color-accent)]/10 p-5 flex flex-col gap-2">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">CÁLCULO DE SIKU</span>
          <p className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            ✦ 2:40 a 167 W ≈ 1.790 kcal. Objetivo 60 g de carbohidratos/hora -&gt; 3 geles + 2 barritas + electrolitos lo cubren.
          </p>
        </div>

        <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="md" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold border-0">
          ✓ Marcar todo preparado
        </Button>
        <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
          + Añadir material extra
        </Button>
      </div>
    </div>
  );
}
