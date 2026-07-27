'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { Bookmark, Check, ChevronDown, ChevronUp, GripVertical, Mic, Pencil, Send, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

interface IntervalBlock {
  id: string;
  badgeText?: string;
  badgeColor?: string;
  zonesList?: Array<{ code: string; color: string }>;
  title: string;
  subtitle: string;
  distance: string;
  duration: string;
  pace: string;
  details: string;
  isMultiZone?: boolean;
  expanded?: boolean;
  multiZones?: Array<{
    zone: string;
    zoneColor: string;
    label: string;
    reps: string;
    dist: string;
    time: string;
    pace: string;
    hr: string;
    rest: string;
    rpe: string;
    pct: string;
  }>;
}

interface SessionDetailSikuTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
}

export function SessionDetailSikuTab({ sportName = 'cycling', sportColor }: SessionDetailSikuTabProps) {
  const [sikuInput, setSikuInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [blocks, setBlocks] = useState<IntervalBlock[]>([
    {
      id: 'block-1',
      badgeText: 'Z3',
      badgeColor: 'bg-amber-500 text-white',
      title: '5 × 400 m Z3',
      subtitle: 'Trabajo aeróbico medio',
      distance: '2.0 km',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6',
      expanded: false,
    },
    {
      id: 'block-2',
      zonesList: [
        { code: 'Z2', color: 'bg-emerald-500 text-white' },
        { code: 'Z3', color: 'bg-amber-500 text-white' },
        { code: 'Z4', color: 'bg-orange-500 text-white' },
      ],
      title: 'Series de 100m',
      subtitle: 'Z2 → Z3 → Z4 progresivo',
      distance: '1.2 km',
      duration: '19:00',
      pace: '1:35/100m',
      details: 'Pirámide 3 Zonas: Aeróbico Z2 + Umbral Z3 + VO2máx Z4',
      isMultiZone: true,
      expanded: true,
      multiZones: [
        {
          zone: 'Z2',
          zoneColor: 'bg-emerald-500',
          label: 'Aeróbico',
          reps: '4×100m',
          dist: '400 m',
          time: '6:40',
          pace: "1'40/100m",
          hr: 'FC 140-150',
          rest: 'desc 30 s',
          rpe: 'RPE 5',
          pct: '12%',
        },
        {
          zone: 'Z3',
          zoneColor: 'bg-amber-500',
          label: 'Umbral',
          reps: '4×100m',
          dist: '400 m',
          time: '6:20',
          pace: "1'35/100m",
          hr: 'FC 155-165',
          rest: 'desc 35 s',
          rpe: 'RPE 7',
          pct: '19%',
        },
        {
          zone: 'Z4',
          zoneColor: 'bg-orange-500',
          label: 'VO2max',
          reps: '4×100m',
          dist: '400 m',
          time: '6:00',
          pace: "1'30/100m",
          hr: 'FC 168-176',
          rest: 'desc 40 s',
          rpe: 'RPE 8',
          pct: '19%',
        },
      ],
    },
    {
      id: 'block-3',
      badgeText: 'Z2',
      badgeColor: 'bg-emerald-500 text-white',
      title: 'Bloque continuo Z2',
      subtitle: 'Recuperación activa',
      distance: '2.0 km',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6',
      expanded: false,
    },
  ]);

  const [editForm, setEditForm] = useState<IntervalBlock | null>(null);

  const toggleExpandBlock = (id: string) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, expanded: !b.expanded } : b)),
    );
  };

  const handleStartEdit = (e: React.MouseEvent, block: IntervalBlock) => {
    e.stopPropagation();
    setEditingId(block.id);
    setEditForm({ ...block });
  };

  const handleSaveEdit = () => {
    if (!editForm) return;
    setBlocks((prev) => prev.map((b) => (b.id === editForm.id ? editForm : b)));
    setEditingId(null);
    setEditForm(null);
  };

  return (
    <div className="flex flex-col gap-4" data-component-id="CMP-SessionDetailSikuTab">
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-start">
        {/* Siku Assistant Left Panel */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs">
              <Sparkles size={18} />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[color:var(--color-text-strong)]">SIKU</span>
                <span className="rounded-full bg-[color:var(--color-accent)] px-2 py-0.5 text-4xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
                  IA de Entrenamiento
                </span>
              </div>
              <span className="text-4xs font-semibold text-[color:var(--color-text-faint)]">
                Asistente interactivo · Ajusta series, cargas y zonas
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[color:var(--color-surface-muted)]/60 p-3 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed border border-[color:var(--color-border-soft)]">
            "He optimizado el bloque principal: 5×400 m en Z3 con descansos cortos de 30 s para mejorar el consumo máximo de oxígeno."
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              AJUSTES RÁPIDOS SUGERIDOS
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_intense"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-4xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                Más intensa
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_cadence"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-4xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                Más cadencia
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_shorten_45"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-4xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                Acortar a 45 min
              </Button>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1 pl-3">
              <input
                type="text"
                value={sikuInput}
                onChange={(e) => setSikuInput(e.target.value)}
                placeholder="Escribe a SIKU..."
                className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
              />
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  eventId="planning.calendar.session_detail.siku_voice_record"
                  variant="ghost"
                  size="sm"
                  className="flex size-6 items-center justify-center rounded-full text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-0"
                >
                  <Mic size={13} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.siku_send_msg"
                  variant="ghost"
                  size="sm"
                  className="flex size-6 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition"
                >
                  <Send size={12} className="ml-0.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Editable & Expandable Blocks List */}
        <div className="flex flex-col gap-2.5">
          <span className="text-4xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            BLOQUES DE INTERVALOS
          </span>

          {blocks.map((block) => {
            const isEditing = editingId === block.id;

            if (isEditing && editForm) {
              return (
                <div
                  key={block.id}
                  className="flex flex-col gap-3 rounded-xl border-2 border-[color:var(--color-accent)] bg-[color:var(--color-surface)] p-3.5 shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">
                      EDICIÓN INTERACTIVA DE BLOQUE
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        eventId="planning.calendar.session_detail.complete"
                        variant="primary"
                        size="sm"
                        onClick={handleSaveEdit}
                        className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold px-3 py-1 text-3xs border-0 flex items-center gap-1"
                      >
                        <Check size={12} /> Guardar
                      </Button>
                      <Button
                        eventId="planning.calendar.session_detail.close"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-[color:var(--color-border)] p-1 text-[color:var(--color-text-faint)]"
                      >
                        <X size={13} />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-4xs font-bold text-[color:var(--color-text-faint)]">TÍTULO</label>
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-4xs font-bold text-[color:var(--color-text-faint)]">DISTANCIA</label>
                      <input
                        type="text"
                        value={editForm.distance}
                        onChange={(e) => setEditForm({ ...editForm, distance: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-4xs font-bold text-[color:var(--color-text-faint)]">DURACIÓN</label>
                      <input
                        type="text"
                        value={editForm.duration}
                        onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-4xs font-bold text-[color:var(--color-text-faint)]">RITMO/WATT</label>
                      <input
                        type="text"
                        value={editForm.pace}
                        onChange={(e) => setEditForm({ ...editForm, pace: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={block.id}
                onClick={() => toggleExpandBlock(block.id)}
                className="flex flex-col gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-xs hover:border-[color:var(--color-accent-strong)] transition cursor-pointer select-none"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <GripVertical size={15} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
                    
                    {/* Solid 3 Zone Badges OR Single Zone Badge */}
                    {block.zonesList ? (
                      <div className="flex items-center gap-1 shrink-0">
                        {block.zonesList.map((z) => (
                          <span
                            key={z.code}
                            className={`rounded-md ${z.color} px-2 py-0.5 text-4xs font-black shadow-2xs`}
                          >
                            {z.code}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className={`rounded-md ${block.badgeColor} px-2.5 py-0.5 text-4xs font-black shadow-2xs shrink-0`}>
                        {block.badgeText}
                      </span>
                    )}

                    <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                      <span className="font-extrabold">{block.title}</span>
                      <span className="text-[color:var(--color-text-faint)] font-normal">· {block.subtitle}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                      {block.distance} · {block.duration}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleStartEdit(e, block)}
                      title="Editar bloque"
                      className="p-1 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] transition rounded-full hover:bg-[color:var(--color-surface-muted)]"
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                </div>

                {/* Expanded Detailed Breakdown Box */}
                {block.expanded && (
                  <div className="mt-1.5 flex flex-col gap-2 rounded-lg bg-[color:var(--color-surface-muted)] p-3 border border-[color:var(--color-border-soft)] text-xs font-medium text-[color:var(--color-text-strong)]">
                    {block.isMultiZone && block.multiZones ? (
                      /* 3-ZONE MULTI-ZONE EXPANDED BREAKDOWN (Figma 1:1 Node 18927:37446) */
                      <div className="flex flex-col gap-1.5">
                        {block.multiZones.map((mz) => (
                          <div key={mz.zone} className="grid grid-cols-[38px_75px_1fr_50px] items-center gap-2 py-0.5 border-b border-[color:var(--color-border-soft)] last:border-0">
                            <span className={`rounded-md ${mz.zoneColor} px-1.5 py-0.5 text-4xs font-black text-white text-center`}>
                              {mz.zone}
                            </span>
                            <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">{mz.label}</span>
                            <div className="flex items-center gap-1.5 text-4xs font-semibold text-[color:var(--color-text-muted)] flex-wrap">
                              <span className="font-extrabold text-[color:var(--color-text-strong)]">{mz.reps}</span>
                              <span>·</span>
                              <span>{mz.dist}</span>
                              <span>·</span>
                              <span>{mz.time}</span>
                              <span>·</span>
                              <span>{mz.pace}</span>
                              <span>·</span>
                              <span>{mz.hr}</span>
                              <span>·</span>
                              <span>{mz.rest}</span>
                              <span>·</span>
                              <span>{mz.rpe}</span>
                            </div>
                            <span className="text-right text-xs font-black text-[color:var(--color-text-strong)]">{mz.pct}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Standard Single-Zone Expanded Breakdown (Figma 1:1 Node 18927:37417) */
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                          <span className="text-4xs font-black text-[color:var(--color-text-faint)] uppercase tracking-wider">SERIES</span>
                          <span>5 × 400 m · ritmo 1:38/100m · recuperación 30 s</span>
                        </div>
                        <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                          <span className="text-4xs font-black text-[color:var(--color-text-faint)] uppercase tracking-wider">INTERVALOS</span>
                          <span>400 m trabajo / 30 s descanso · Z3 · ×6</span>
                        </div>
                        <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                          <span className="text-4xs font-black text-[color:var(--color-text-faint)] uppercase tracking-wider">REPETICIONES</span>
                          <span>×5 · material Pull/Tabla · descanso 15 s</span>
                        </div>
                        <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                          <span className="text-4xs font-black text-[color:var(--color-text-faint)] uppercase tracking-wider">EJERCICIO</span>
                          <span>400 m · Crol · 100 PB · 1:38/100m · Z3</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Siku Bottom Generated Card (1:1 Replica of Figma Node 18801:1175) */}
      <div className="group relative flex flex-col gap-2.5 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs transition hover:border-[color:var(--color-accent-strong)]">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
          Umbral 4x8 min — generada por SIKU
        </span>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <GripVertical size={15} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
            <div
              className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
              style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
            >
              <SportGlyph name={sportName} size={18} />
            </div>

            <div className="flex items-center gap-2.5 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap">
              <div className="flex flex-col gap-0.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">30 km</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">60:00</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">POTENCIA</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">235-250 W</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">FC</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">155-165</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">9</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">4×8 min</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DESC</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">4 min</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">RPE</span>
                <span className="font-extrabold text-[color:var(--color-text-strong)]">7</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex flex-col items-end">
              <span className="text-sm font-black text-[color:var(--color-text-strong)]">60 min</span>
              <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-4xs font-extrabold text-[color:var(--color-text-muted)]">
                72 TSS
              </span>
            </div>

            <Button
              eventId="planning.calendar.session_detail.save_library"
              variant="primary"
              size="sm"
              className="bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black border-0 shadow-2xs hover:opacity-90 flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <Bookmark size={13} className="fill-[color:var(--color-text-strong)]" /> Guardar en biblioteca
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-0.5">
          <div className="flex h-1.5 w-56 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-emerald-400" style={{ width: '25%' }} />
            <div className="h-full bg-amber-500" style={{ width: '50%' }} />
            <div className="h-full bg-blue-500" style={{ width: '25%' }} />
          </div>
          <span className="rounded-md bg-amber-100 px-1.5 py-0.2 text-4xs font-black text-amber-800 uppercase">
            Z4
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)] rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-1.5">
          Programar · sáb 8:00 (salida grupal)
        </span>
        <Button
          eventId="planning.calendar.session_detail.continue"
          variant="primary"
          size="md"
          className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black px-5 py-2 border border-[color:var(--color-accent-strong)] shadow-2xs hover:opacity-90 transition text-xs"
        >
          Continuar
        </Button>
      </div>
    </div>
  );
}
