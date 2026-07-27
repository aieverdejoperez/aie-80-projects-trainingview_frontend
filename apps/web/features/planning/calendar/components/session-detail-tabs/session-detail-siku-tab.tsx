'use client';

import { Button, SportGlyph } from '@/shared/ui';
import { Check, GripVertical, Mic, Pencil, Send, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

interface IntervalBlock {
  id: string;
  zone: string;
  zoneColor: string;
  distance: string;
  duration: string;
  pace: string;
  details: string;
}

export function SessionDetailSikuTab() {
  const [sikuInput, setSikuInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [blocks, setBlocks] = useState<IntervalBlock[]>([
    {
      id: 'block-1',
      zone: 'Z3',
      zoneColor: 'bg-amber-500',
      distance: '2.0 km',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6',
    },
    {
      id: 'block-2',
      zone: 'Z2',
      zoneColor: 'bg-emerald-500',
      distance: '2.0 km',
      duration: '25:00',
      pace: '1:38/100m',
      details: 'FC 150-160 · 50% TSS · 5×400 · desc 30 s · RPE 6',
    },
  ]);

  const [editForm, setEditForm] = useState<IntervalBlock | null>(null);

  const handleStartEdit = (block: IntervalBlock) => {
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
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSikuTab">
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 items-start">
        {/* Siku Assistant Left Panel */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs">
              <Sparkles size={20} />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-[color:var(--color-text-strong)]">SIKU</span>
                <span className="rounded-full bg-[color:var(--color-accent)] px-2 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] uppercase">
                  IA de Entrenamiento
                </span>
              </div>
              <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">
                Asistente interactivo · Ajusta series, cargas y zonas
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[color:var(--color-surface-muted)]/60 p-4 text-xs font-semibold text-[color:var(--color-text-strong)] leading-relaxed border border-[color:var(--color-border-soft)]">
            "He optimizado el bloque principal: 5×400 m en Z3 con descansos cortos de 30 s para mejorar el consumo máximo de oxígeno sin fatiga excesiva."
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
              AJUSTES RÁPIDOS SUGERIDOS
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_intense"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                Más intensa
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_more_cadence"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
                Más cadencia
              </Button>
              <Button
                eventId="planning.calendar.session_detail.siku_preset_shorten_45"
                variant="ghost"
                size="sm"
                className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] h-auto"
              >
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
                <Button
                  eventId="planning.calendar.session_detail.siku_voice_record"
                  variant="ghost"
                  size="sm"
                  className="flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] p-0"
                >
                  <Mic size={14} />
                </Button>
                <Button
                  eventId="planning.calendar.session_detail.siku_send_msg"
                  variant="ghost"
                  size="sm"
                  className="flex size-7 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] p-0 shadow-xs hover:opacity-90 transition"
                >
                  <Send size={13} className="ml-0.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Editable Blocks Right List */}
        <div className="flex flex-col gap-3.5">
          <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            BLOQUES DE INTERVALOS (EDITABLES HACIENDO CLIC EN EL LÁPIZ)
          </span>

          {blocks.map((block) => {
            const isEditing = editingId === block.id;

            if (isEditing && editForm) {
              return (
                <div
                  key={block.id}
                  className="flex flex-col gap-3 rounded-2xl border-2 border-[color:var(--color-accent)] bg-[color:var(--color-surface)] p-4 shadow-md"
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
                        <X size={14} />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-3xs font-bold text-[color:var(--color-text-faint)]">ZONA</label>
                      <input
                        type="text"
                        value={editForm.zone}
                        onChange={(e) => setEditForm({ ...editForm, zone: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-3xs font-bold text-[color:var(--color-text-faint)]">DISTANCIA</label>
                      <input
                        type="text"
                        value={editForm.distance}
                        onChange={(e) => setEditForm({ ...editForm, distance: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-3xs font-bold text-[color:var(--color-text-faint)]">DURACIÓN</label>
                      <input
                        type="text"
                        value={editForm.duration}
                        onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-3xs font-bold text-[color:var(--color-text-faint)]">RITMO/WATT</label>
                      <input
                        type="text"
                        value={editForm.pace}
                        onChange={(e) => setEditForm({ ...editForm, pace: e.target.value })}
                        className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs font-bold text-[color:var(--color-text-strong)]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-3xs font-bold text-[color:var(--color-text-faint)]">DETALLES Y OBJETIVO</label>
                    <input
                      type="text"
                      value={editForm.details}
                      onChange={(e) => setEditForm({ ...editForm, details: e.target.value })}
                      className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[color:var(--color-text-strong)]"
                    />
                  </div>
                </div>
              );
            }

            return (
              <div
                key={block.id}
                className="flex items-center justify-between rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs hover:border-[color:var(--color-accent-strong)] transition"
              >
                <div className="flex items-center gap-3">
                  <GripVertical size={16} className="text-[color:var(--color-text-faint)] cursor-grab" />
                  <span className={`rounded-md ${block.zoneColor} px-2 py-0.5 text-3xs font-black text-white`}>
                    {block.zone}
                  </span>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
                      <span>{block.distance}</span>
                      <span>·</span>
                      <span>{block.duration}</span>
                      <span>·</span>
                      <span>{block.pace}</span>
                    </div>
                    <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">{block.details}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartEdit(block)}
                  title="Editar bloque"
                  className="p-1 text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] transition rounded-full hover:bg-[color:var(--color-surface-muted)]"
                >
                  <Pencil size={15} />
                </button>
              </div>
            );
          })}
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
          <Button
            eventId="planning.calendar.session_detail.save_library"
            variant="primary"
            size="sm"
            className="bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] shadow-xs hover:opacity-90 transition font-extrabold border-0"
          >
            Guardar en biblioteca
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-bold text-[color:var(--color-text-strong)] rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2">
          Programar · sáb 8:00 (salida grupal)
        </span>
        <Button
          eventId="planning.calendar.session_detail.continue"
          variant="primary"
          size="md"
          className="rounded-full bg-slate-600 px-6"
        >
          Continuar
        </Button>
      </div>
    </div>
  );
}
