'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { ChevronDown, ChevronUp, GripVertical, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface SessionDetailSesionesTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
}

export function SessionDetailSesionesTab({ sportName = 'cycling', sportColor }: SessionDetailSesionesTabProps) {
  const [expandedCardId, setExpandedCardId] = useState<string | null>('sess-card-3');

  const toggleExpand = (id: string) => {
    setExpandedCardId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSesionesTab">
      {/* Top Sport Pill Selector */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black shadow-2xs border border-[color:var(--color-accent-strong)]"
          style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-text-strong)' }}
        >
          <SportGlyph name={sportName} size={16} />
          <span className="capitalize">{sportName === 'cycling' ? 'Ciclismo' : sportName}</span>
          <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-muted)]">
            22
          </span>
        </div>
      </div>

      {/* Quick Add from Library Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center justify-between text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · CICLISMO</span>
          <Button
            eventId="planning.calendar.session_detail.create_session"
            variant="ghost"
            size="sm"
            className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition normal-case font-bold p-0 h-auto"
          >
            Ver las 22 de tu biblioteca &gt;
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Quick Card 1 */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3">
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.2 text-4xs font-black text-[color:var(--color-text-strong)] flex items-center gap-0.5">
                    <Sparkles size={9} /> SIKU
                  </span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">60 min · Z4 · 72 TSS</span>
              </div>
            </div>

            <Button
              eventId="planning.calendar.session_detail.create_session"
              variant="ghost"
              size="sm"
              className="flex size-7 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
            >
              <Plus size={14} />
            </Button>
          </div>

          {/* Quick Card 2 (With USAR SESION Lime Button) */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3">
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">3 x 5 min</span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">40 min · Z2 · 95-105 rpm</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                eventId="planning.calendar.session_detail.create_session"
                variant="ghost"
                size="sm"
                className="flex size-7 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
              >
                <Plus size={14} />
              </Button>
              <Button
                eventId="planning.calendar.session_detail.use_session"
                variant="primary"
                size="sm"
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-4xs border-0 shadow-2xs hover:opacity-90 px-3 py-1.5 uppercase"
              >
                USAR SESIÓN
              </Button>
            </div>
          </div>

          {/* Quick Card 3 */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3">
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.2 text-4xs font-bold text-[color:var(--color-text-faint)]">
                    Manual
                  </span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">45 min · Z3-Z4 · 52 TSS</span>
              </div>
            </div>

            <Button
              eventId="planning.calendar.session_detail.create_session"
              variant="ghost"
              size="sm"
              className="flex size-7 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
            >
              <Plus size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Full Session Cards List (Figma 1:1 Node 18667:21585) */}
      <div className="flex flex-col gap-4">
        {/* Card 1: Ciclismo · Tempo 3×15 min */}
        <div className="flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
            <div
              className="flex size-11 items-center justify-center rounded-2xl text-white shadow-2xs shrink-0"
              style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
            >
              <SportGlyph name={sportName} size={22} />
            </div>

            <div className="flex flex-col gap-1 w-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-[color:var(--color-text-strong)]">
                    Ciclismo · Tempo 3×15 min
                  </span>
                  <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-4xs font-black text-[color:var(--color-text-strong)] uppercase">
                    ASIGNADA HOY · SERGI
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex flex-col items-end">
                    <span className="text-base font-black text-[color:var(--color-text-strong)]">60 min</span>
                    <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase">58 TSS</span>
                  </div>
                  <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                </div>
              </div>

              {/* KPI Metrics Columns with Dividers */}
              <div className="flex items-center gap-3 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap pt-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">24 km</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">60:00</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">POTENCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">200–215 W</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">FC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">135-150</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">58</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">3×15 min</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DESC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">5 min</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">RPE</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">6</span>
                </div>
              </div>

              {/* Zone Bar */}
              <div className="flex items-center gap-3 pt-2">
                <div className="h-2 w-72 overflow-hidden rounded-full bg-amber-500" />
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-4xs font-black text-amber-800 uppercase">
                  Z3
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Ciclismo · Cadencia alta Z2 (With Lime USAR SESION button) */}
        <div className="flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
            <div
              className="flex size-11 items-center justify-center rounded-2xl text-white shadow-2xs shrink-0"
              style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
            >
              <SportGlyph name={sportName} size={22} />
            </div>

            <div className="flex flex-col gap-1 w-full">
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-[color:var(--color-text-strong)]">
                  Ciclismo · Cadencia alta Z2
                </span>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <span className="text-base font-black text-[color:var(--color-text-strong)]">25 min</span>
                    <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase">28 TSS</span>
                  </div>
                  <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                  <Button
                    eventId="planning.calendar.session_detail.use_session"
                    variant="primary"
                    size="sm"
                    className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-4xs border-0 shadow-2xs hover:opacity-90 px-4 py-2 uppercase"
                  >
                    USAR SESIÓN
                  </Button>
                </div>
              </div>

              {/* KPI Metrics Columns with Dividers */}
              <div className="flex items-center gap-3 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap pt-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">12 km</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">25:00</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">CADENCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">95-105 rpm</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">FC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">125-135</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">9</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">3×8 min</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DESC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">2 min</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">RPE</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">4</span>
                </div>
              </div>

              {/* Zone Bar */}
              <div className="flex items-center gap-3 pt-2">
                <div className="h-2 w-64 overflow-hidden rounded-full bg-orange-500" />
                <span className="rounded-md bg-orange-100 px-1.5 py-0.5 text-4xs font-black text-orange-800 uppercase">
                  Z2
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Expanded Multi-Zone Breakdown (Figma 1:1 Node 18667:21585) */}
        <div className="flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
            <div
              className="flex size-11 items-center justify-center rounded-2xl text-white shadow-2xs shrink-0"
              style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
            >
              <SportGlyph name={sportName} size={22} />
            </div>

            <div className="flex flex-col gap-1 w-full">
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-[color:var(--color-text-strong)]">
                  Ciclismo · Progresivo Z2→Z3
                </span>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end">
                    <span className="text-base font-black text-[color:var(--color-text-strong)]">19 min</span>
                    <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase">19 TSS</span>
                  </div>
                  <Button
                    eventId="planning.calendar.session_detail.change_tab"
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleExpand('sess-card-3')}
                    className="p-0 h-auto"
                  >
                    {expandedCardId === 'sess-card-3' ? (
                      <ChevronUp size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                    ) : (
                      <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                    )}
                  </Button>
                </div>
              </div>

              {/* KPI Metrics Columns with Dividers */}
              <div className="flex items-center gap-3 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap pt-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">10 km</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">19:00</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">POTENCIA</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">185-210 W</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">FC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">140-165</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">19</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">2×5 km</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DESC</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">—</span>
                </div>
                <div className="flex flex-col gap-0.5 pl-3">
                  <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">RPE</span>
                  <span className="font-extrabold text-[color:var(--color-text-strong)]">6</span>
                </div>
              </div>

              {/* Multi-colored Zone Bar */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex h-2 w-64 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-emerald-400" style={{ width: '50%' }} />
                  <div className="h-full bg-amber-500" style={{ width: '50%' }} />
                </div>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-4xs font-black text-slate-700 uppercase">
                  Progresivo Z2→Z3
                </span>
              </div>
            </div>
          </div>

          {/* Sub-table Expanded Breakdown (Figma 1:1 Node 18667:21585) */}
          {expandedCardId === 'sess-card-3' && (
            <div className="mt-2 flex flex-col gap-2 rounded-2xl bg-[color:var(--color-surface-muted)]/60 p-4 border border-[color:var(--color-border-soft)]">
              <div className="grid grid-cols-[50px_90px_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr] items-center text-3xs font-extrabold text-[color:var(--color-text-muted)] gap-2 pb-1 border-b border-[color:var(--color-border-soft)]">
                <span />
                <span>BLOQUE</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">POTENCIA</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">FC</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">DESC</span>
                <span className="text-4xs uppercase text-[color:var(--color-text-faint)]">RPE</span>
              </div>

              {/* Row 1: Z2 */}
              <div className="grid grid-cols-[50px_90px_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr] items-center text-xs font-bold text-[color:var(--color-text-strong)] gap-2 py-1">
                <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white text-center w-8">Z2</span>
                <span className="text-3xs font-extrabold text-[color:var(--color-text-muted)]">1 × 5 km</span>
                <span>5,0 km</span>
                <span>10:00</span>
                <span>175 W</span>
                <span>140-150</span>
                <span>12</span>
                <span>—</span>
                <span>—</span>
                <span>5</span>
              </div>

              {/* Row 2: Z3 */}
              <div className="grid grid-cols-[50px_90px_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr] items-center text-xs font-bold text-[color:var(--color-text-strong)] gap-2 py-1">
                <span className="rounded-md bg-amber-500 px-2 py-0.5 text-3xs font-black text-white text-center w-8">Z3</span>
                <span className="text-3xs font-extrabold text-[color:var(--color-text-muted)]">1 × 5 km</span>
                <span>5,0 km</span>
                <span>9:00</span>
                <span>205 W</span>
                <span>155-165</span>
                <span>19</span>
                <span>—</span>
                <span>—</span>
                <span>7</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
