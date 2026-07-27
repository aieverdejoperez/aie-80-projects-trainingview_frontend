'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react';
import { useState } from 'react';

interface SessionDetailSesionesTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
}

export function SessionDetailSesionesTab({
  sportName = 'cycling',
  sportColor = 'var(--color-sport-cycling)',
}: SessionDetailSesionesTabProps) {
  const [expandedCard3, setExpandedCard3] = useState(true);

  const getSportLabel = (sport: SportGlyphName) => {
    switch (sport) {
      case 'running':
      case 'trail':
        return 'Carrera';
      case 'swimming':
        return 'Natación';
      case 'strength':
        return 'Fuerza';
      case 'cycling':
      default:
        return 'Ciclismo';
    }
  };

  const sportLabel = getSportLabel(sportName);

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSesionesTab">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-accent)] px-3.5 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-2xs">
          <SportGlyph name={sportName} size={16} />
          <span>{sportLabel} · 22 en biblioteca</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
          <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · {sportLabel.toUpperCase()}</span>
          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] p-0 hover:underline h-auto">
            Ver las 22 de tu biblioteca &gt;
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
                <SportGlyph name={sportName} size={20} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-slate-100 px-1 py-0.5 text-3xs font-extrabold text-slate-500">SIKU</span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">60 min · Z4 · 72 TSS</span>
              </div>
            </div>
            <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
              <Plus size={16} />
            </Button>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
                <SportGlyph name={sportName} size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">3 x 5 min tempo</span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">40 min · Z2 · estable</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
                <Plus size={16} />
              </Button>
              <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-3 py-1.5 text-3xs font-extrabold shadow-xs hover:opacity-90 transition border-0 h-auto">
                Usar
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
                <SportGlyph name={sportName} size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Recuperación activa</span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">30 min · Z1 suave</span>
              </div>
            </div>
            <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
              <Plus size={16} />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 pt-2">
        <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
          SESIONES DE LA ACTIVIDAD (3 BLOQUES)
        </span>

        {/* Bloque 1 */}
        <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-4">
            <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
            <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
              <SportGlyph name={sportName} size={20} />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Calentamiento progresivo</span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-3xs font-extrabold text-emerald-800">Z1→Z2</span>
              </div>
              <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                15:00 · 8,2 km · 125 W medio · ritmo progresivo
              </span>
            </div>
          </div>
          <span className="text-xs font-black text-[color:var(--color-text-strong)]">15 min</span>
        </div>

        {/* Bloque 2 */}
        <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-4">
            <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
            <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
              <SportGlyph name={sportName} size={20} />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">3 × 15 min Tempo</span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-3xs font-extrabold text-amber-800">Z3 / Umbral</span>
              </div>
              <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                45:00 · 24,5 km · 210 W medio · recuperación 5 min entre bloques
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-black text-[color:var(--color-text-strong)]">45 min</span>
            <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] px-4 py-2 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition border-0">
              Usar bloque
            </Button>
          </div>
        </div>

        {/* Bloque 3 Expandible */}
        <div className="flex flex-col rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <div className="flex size-10 items-center justify-center rounded-xl text-white shrink-0" style={{ backgroundColor: sportColor }}>
                <SportGlyph name={sportName} size={20} />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Vuelta a la calma + descalentamiento</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-3xs font-extrabold text-slate-700">Z1</span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                  15:00 · 6,1 km · rodaje suave final
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black text-[color:var(--color-text-strong)]">15 min</span>
              <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" onClick={() => setExpandedCard3(!expandedCard3)} className="p-0">
                {expandedCard3 ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </Button>
            </div>
          </div>

          {expandedCard3 && (
            <div className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-4 flex flex-col gap-2 text-xs font-semibold text-[color:var(--color-text-strong)]">
              <div className="flex items-center justify-between">
                <span>Cadencia sugerida: 85 - 95 rpm</span>
                <span>Hidratación: 1 bidón agua + electrolitos</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Sensación esperada: RPE 3 / 10</span>
                <span>Objetivo: Soltar piernas y bajar pulso progresivamente</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
