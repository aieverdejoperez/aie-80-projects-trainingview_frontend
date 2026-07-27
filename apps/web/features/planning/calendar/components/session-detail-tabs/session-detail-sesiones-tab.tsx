'use client';

import { Button, SportGlyph } from '@/shared/ui';
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react';
import { useState } from 'react';

export function SessionDetailSesionesTab() {
  const [expandedCard3, setExpandedCard3] = useState(true);

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSesionesTab">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-accent)] px-3.5 py-1.5 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-2xs">
          <SportGlyph name="cycling" size={16} />
          <span>Ciclismo 22</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
          <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · CICLISMO</span>
          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] p-0 hover:underline h-auto">
            Ver las 22 de tu biblioteca &gt;
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                <SportGlyph name="cycling" size={20} />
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
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                <SportGlyph name="cycling" size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">3 x 5 min</span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">40 min · Z2 · 95-105 rpm</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
                <Plus size={16} />
              </Button>
              <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-3 py-1.5 text-3xs font-extrabold shadow-xs hover:opacity-90 transition border-0 h-auto">
                USAR SESION
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shrink-0">
                <SportGlyph name="cycling" size={20} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-slate-100 px-1 py-0.5 text-3xs font-extrabold text-slate-500">Manual</span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">45 min · Z3-Z4 · 52 TSS</span>
              </div>
            </div>
            <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] p-0 hover:bg-[color:var(--color-surface-muted)] transition">
              <Plus size={16} />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                <SportGlyph name="cycling" size={20} />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-black text-[color:var(--color-text-strong)]">Ciclismo · Tempo 3×15 min</h4>
                  <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)]">
                    ASIGNADA HOY · SERGI
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="text-base font-black text-[color:var(--color-text-strong)]">60 min</span>
                <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">58 TSS</span>
              </div>
              <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
            <span>DISTANCIA <b>24 km</b></span>
            <span>DURACIÓN <b>60:00</b></span>
            <span>POTENCIA <b>200–215 W</b></span>
            <span>FC <b>135-150</b></span>
            <span>%TSS <b>58</b></span>
            <span>SERIES <b>3×15 min</b></span>
            <span>DESC <b>5 min</b></span>
            <span>RPE <b>6</b></span>
          </div>

          <div className="relative h-2 w-full rounded-full overflow-hidden bg-[color:var(--color-surface-muted)]">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: '70%' }} />
            <span className="absolute right-2 top-0 text-3xs font-black text-amber-600">Z3</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                <SportGlyph name="cycling" size={20} />
              </div>
              <h4 className="text-lg font-black text-[color:var(--color-text-strong)]">Ciclismo · Cadencia alta Z2</h4>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <span className="text-base font-black text-[color:var(--color-text-strong)]">25 min</span>
                <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">28 TSS</span>
              </div>
              <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
              <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] px-4 py-2 text-xs font-extrabold text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition border-0">
                USAR SESION
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
            <span>DISTANCIA <b>12 km</b></span>
            <span>DURACIÓN <b>25:00</b></span>
            <span>CADENCIA <b>95-105 rpm</b></span>
            <span>FC <b>125-135</b></span>
            <span>%TSS <b>9</b></span>
            <span>SERIES <b>3×8 min</b></span>
            <span>DESC <b>2 min</b></span>
            <span>RPE <b>4</b></span>
          </div>

          <div className="relative h-2 w-full rounded-full overflow-hidden bg-[color:var(--color-surface-muted)]">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '85%' }} />
            <span className="absolute right-2 top-0 text-3xs font-black text-emerald-600">Z2</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
                <SportGlyph name="cycling" size={20} />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="text-base font-black text-[color:var(--color-text-strong)]">19 min</span>
                <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">19 TSS</span>
              </div>
              <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" onClick={() => setExpandedCard3(!expandedCard3)} className="p-0">
                {expandedCard3 ? (
                  <ChevronUp size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                ) : (
                  <ChevronDown size={18} className="text-[color:var(--color-text-faint)] cursor-pointer" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
            <span>DISTANCIA <b>10 km</b></span>
            <span>DURACIÓN <b>19:00</b></span>
            <span>POTENCIA <b>185-210 W</b></span>
            <span>FC <b>140-165</b></span>
            <span>%TSS <b>19</b></span>
            <span>SERIES <b>2×5 km</b></span>
            <span>DESC <b>—</b></span>
            <span>RPE <b>6</b></span>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 rounded-full overflow-hidden flex bg-[color:var(--color-surface-muted)] shadow-2xs">
              <div className="h-full bg-emerald-500" style={{ width: '40%' }} />
              <div className="h-full bg-amber-500" style={{ width: '60%' }} />
            </div>
            <span className="text-3xs font-extrabold text-slate-500">Progresivo Z2-&gt;Z3</span>
          </div>

          {expandedCard3 && (
            <div className="mt-2 flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
              <div className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-3 text-xs font-semibold text-[color:var(--color-text-strong)]">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                  <span>1 × 5 km</span>
                </div>
                <span>DISTANCIA <b>5,0 km</b></span>
                <span>DURACIÓN <b>10:00</b></span>
                <span>POTENCIA <b>175 W</b></span>
                <span>FC <b>140-150</b></span>
                <span>%TSS <b>12</b></span>
                <span>DESC <b>—</b></span>
                <span>RPE <b>5</b></span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-3 text-xs font-semibold text-[color:var(--color-text-strong)]">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
                  <span>1 × 5 km</span>
                </div>
                <span>DISTANCIA <b>5,0 km</b></span>
                <span>DURACIÓN <b>9:00</b></span>
                <span>POTENCIA <b>205 W</b></span>
                <span>FC <b>155-165</b></span>
                <span>%TSS <b>19</b></span>
                <span>DESC <b>—</b></span>
                <span>RPE <b>7</b></span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
