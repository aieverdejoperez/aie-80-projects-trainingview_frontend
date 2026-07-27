'use client';

import { Button, SportGlyph } from '@/shared/ui';
import { GripVertical, Mic, MoreHorizontal, Pencil, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';

export function SessionDetailSikuTab() {
  const [sikuInput, setSikuInput] = useState('');

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSikuTab">
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 items-start">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)]">
                <Sparkles size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-black text-[color:var(--color-text-strong)]">SIKU</span>
                <span className="text-3xs font-bold text-emerald-600 flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Copiloto de entrenamiento
                </span>
              </div>
            </div>
            <MoreHorizontal size={16} className="text-[color:var(--color-text-faint)] cursor-pointer" />
          </div>

          <div className="flex flex-col gap-3.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
            <div className="flex items-start gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0">
                <Sparkles size={14} />
              </div>
              <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-4 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                He analizado tu salida de hoy: V3 top (38:05 · PR en Binissalem) y fatiga muscular en la V4. Mañana pedalea suave — ¿o prefieres que prepare ya la de umbral?
              </div>
            </div>

            <div className="flex flex-col items-end self-end max-w-[85%]">
              <div className="rounded-2xl rounded-tr-xs bg-[color:var(--color-surface-inverse)] px-4 py-3 text-xs font-bold text-[color:var(--color-text-inverse)] shadow-xs">
                Ciclismo · 60 min · foco en umbral Z4
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shrink-0">
                <Sparkles size={14} />
              </div>
              <div className="rounded-2xl rounded-tl-xs bg-[color:var(--color-surface-muted)] p-4 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed">
                Hecho, He montado 3 bloques: calentamiento, 4×8’ en Z4 y vuelta a la calma. 60 min · 72 TSS. La tienes a la derecha ¿ajusto algo?
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-2">
              <Button eventId="planning.calendar.session_detail.siku_preset_more_intense" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                Más intensa
              </Button>
              <Button eventId="planning.calendar.session_detail.siku_preset_more_cadence" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                Más cadencia
              </Button>
              <Button eventId="planning.calendar.session_detail.siku_preset_shorten_45" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto">
                Acortar a 45 min
              </Button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1.5 pl-4">
              <input
                type="text"
                value={sikuInput}
                onChange={(e) => setSikuInput(e.target.value)}
                placeholder="Escribe a SIKU..."
                className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
              />
              <div className="flex items-center gap-1 shrink-0">
                <Button eventId="planning.calendar.session_detail.siku_voice_record" variant="ghost" size="sm" className="flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-0">
                  <Mic size={14} />
                </Button>
                <Button eventId="planning.calendar.session_detail.siku_send_msg" variant="ghost" size="sm" className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition">
                  <Send size={13} className="ml-0.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <span className="rounded-md bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                  <span>2.0 km</span>
                  <span>·</span>
                  <span>25:00</span>
                  <span>·</span>
                  <span>1:38/100m</span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                  FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                </span>
              </div>
            </div>
            <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
              <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                  <span>2.0 km</span>
                  <span>·</span>
                  <span>25:00</span>
                  <span>·</span>
                  <span>1:38/100m</span>
                </div>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                  FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                </span>
              </div>
            </div>
            <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                    <span>2.0 km</span>
                    <span>·</span>
                    <span>25:00</span>
                    <span>·</span>
                    <span>1:38/100m</span>
                  </div>
                  <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                    FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6
                  </span>
                </div>
              </div>
              <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
            </div>

            <div className="mt-1 flex flex-col gap-2 rounded-xl bg-[color:var(--color-surface-muted)]/50 p-4 text-xs font-semibold text-[color:var(--color-text-strong)]">
              <div className="flex items-center gap-2">
                <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">SERIES</span>
                <span>5 × 400 m · ritmo 1:38/100m · recuperación 30 s</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">INTERVALOS</span>
                <span>400 m trabajo / 30 s descanso · Z3 ×6</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">REPETICIONES</span>
                <span>×5 · material Pull/Tabla · descanso 15 s</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">EJERCICIO</span>
                <span>400 m · Crol · 100 PB · 1:38/100m · Z3</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                <span className="rounded-md bg-slate-200 px-2 py-0.5 text-3xs font-black text-slate-800">×3</span>
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">Series de 100m</span>
                <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">Z2→Z3→Z4 progresivo</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">1.2 km · 19:00</span>
                <Pencil size={14} className="text-[color:var(--color-text-faint)] cursor-pointer hover:text-[color:var(--color-text-strong)]" />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-500 px-2 py-0.5 text-3xs font-black text-white">Z2</span>
                  <span>Aeróbico</span>
                </div>
                <span>4×100m</span>
                <span>400 m</span>
                <span>6:40</span>
                <span>1'40/100m</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">FC 140-150 · desc 30 s · RPE 5</span>
                <span className="font-extrabold text-emerald-600">12%</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-amber-500 px-2 py-0.5 text-3xs font-black text-white">Z3</span>
                  <span>Umbral</span>
                </div>
                <span>4×100m</span>
                <span>400 m</span>
                <span>6:20</span>
                <span>1'35/100m</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">FC 155-165 · desc 35 s · RPE 7</span>
                <span className="font-extrabold text-amber-600">19%</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-strong)]">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-orange-500 px-2 py-0.5 text-3xs font-black text-white">Z4</span>
                  <span>VO2max</span>
                </div>
                <span>4×100m</span>
                <span>400 m</span>
                <span>6:00</span>
                <span>1'30/100m</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">FC 168-176 · desc 40 s · RPE 8</span>
                <span className="font-extrabold text-orange-600">19%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center gap-4">
          <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
          <div className="flex size-10 items-center justify-center rounded-xl bg-[color:var(--color-sport-cycling)] text-white shadow-2xs">
            <SportGlyph name="cycling" size={20} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
              Umbral 4x8 min — generada por SIKU
            </span>
            <div className="flex items-center gap-4 text-xs font-semibold text-[color:var(--color-text-muted)]">
              <span>DISTANCIA <b>30 km</b></span>
              <span>DURACIÓN <b>60:00</b></span>
              <span>POTENCIA <b>235-250 W</b></span>
              <span>FC <b>155-165</b></span>
              <span>%TSS <b>9</b></span>
              <span>SERIES <b>4×8 min</b></span>
              <span>DESC <b>4 min</b></span>
              <span>RPE <b>7</b></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-base font-black text-[color:var(--color-text-strong)]">60 min</span>
            <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)]">72 TSS</span>
          </div>
          <Button eventId="planning.calendar.session_detail.save_library" variant="primary" size="sm" className="bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition font-extrabold border-0">
            Guardar en biblioteca
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)] rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2">
          Programar · sáb 8:00 (salida grupal)
        </span>
        <Button eventId="planning.calendar.session_detail.continue" variant="primary" size="md" className="rounded-full bg-slate-600 px-6">
          Continuar
        </Button>
      </div>
    </div>
  );
}
