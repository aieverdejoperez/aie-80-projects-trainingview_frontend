'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { Check, Clock, Flame, Plus, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface SessionDetailSesionesTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
}

export function SessionDetailSesionesTab({ sportName = 'cycling', sportColor }: SessionDetailSesionesTabProps) {
  const [selectedId, setSelectedId] = useState<string>('sess-1');

  const sessions = [
    {
      id: 'sess-1',
      title: 'Tempo 3×15 min en Z3',
      sport: sportName,
      duration: '1h 30m',
      tss: 78,
      intensity: 'Alta',
      details: '3 bloques de 15 min en Zona 3 (Tempo) con 5 min de recuperación en Z1-Z2.',
      preset: true,
    },
    {
      id: 'sess-2',
      title: 'Rodaje Suave Z2 en ayunas',
      sport: sportName,
      duration: '1h 00m',
      tss: 45,
      intensity: 'Baja',
      details: 'Cadencia ágil >90 rpm, manteniéndose en zona 2 aeróbica suave.',
      preset: false,
    },
    {
      id: 'sess-3',
      title: 'Series de Fuerza / Subidas 4×8 min',
      sport: sportName,
      duration: '1h 45m',
      tss: 92,
      intensity: 'Muy Alta',
      details: 'Subidas a baja cadencia (60-65 rpm) para desarrollo de fuerza específica.',
      preset: false,
    },
  ];

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSesionesTab">
      {/* Top Search & Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-medium text-[color:var(--color-text-strong)] w-full max-w-md shadow-2xs">
          <Search size={16} className="text-[color:var(--color-text-faint)] shrink-0" />
          <input
            type="text"
            placeholder="Buscar en tu biblioteca de sesiones..."
            className="w-full bg-transparent text-xs font-medium text-[color:var(--color-text-strong)] placeholder-[color:var(--color-text-faint)] focus:outline-none"
          />
        </div>

        <Button
          eventId="planning.calendar.session_detail.create_session"
          variant="primary"
          size="sm"
          className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-xs border-0 shadow-2xs hover:opacity-90 transition flex items-center gap-1.5 px-4 py-2 shrink-0"
        >
          <Plus size={15} /> Crear nueva sesión
        </Button>
      </div>

      {/* Session Cards Grid (Hover-triggered Green Action Buttons!) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sessions.map((sess) => {
          const isSelected = selectedId === sess.id;

          return (
            <div
              key={sess.id}
              onClick={() => setSelectedId(sess.id)}
              className={`group relative flex flex-col justify-between gap-4 rounded-3xl border p-5 transition cursor-pointer shadow-2xs ${
                isSelected
                  ? 'border-2 border-[color:var(--color-accent)] bg-[color:var(--color-surface)] shadow-md'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-accent-strong)]'
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  {/* Dynamic Sport Glyph Icon */}
                  <div
                    className="flex size-10 items-center justify-center rounded-2xl text-white shadow-2xs shrink-0"
                    style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
                  >
                    <SportGlyph name={sportName} size={20} />
                  </div>

                  {sess.preset && (
                    <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)] flex items-center gap-1">
                      <Sparkles size={11} /> SIKU Recomendada
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-sm font-extrabold text-[color:var(--color-text-strong)] leading-snug">
                    {sess.title}
                  </span>
                  <p className="text-3xs font-semibold text-[color:var(--color-text-muted)] line-clamp-2 leading-relaxed">
                    {sess.details}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[color:var(--color-border-soft)] pt-3">
                <div className="flex items-center justify-between text-3xs font-extrabold text-[color:var(--color-text-muted)]">
                  <span className="flex items-center gap-1"><Clock size={12} /> {sess.duration}</span>
                  <span className="flex items-center gap-1"><Flame size={12} /> {sess.tss} TSS</span>
                  <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-black text-[color:var(--color-text-strong)]">{sess.intensity}</span>
                </div>

                {/* HOVER-TRIGGERED GREEN LIME ACTION BUTTONS (Appears on Hover or Selection!) */}
                <div className="flex items-center justify-end pt-1">
                  <Button
                    eventId="planning.calendar.session_detail.use_session"
                    variant="primary"
                    size="sm"
                    className={`rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-3xs border-0 shadow-2xs hover:opacity-90 transition flex items-center gap-1 px-3.5 py-1.5 ${
                      isSelected
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 transition-opacity duration-150'
                    }`}
                  >
                    <Check size={13} /> {isSelected ? 'Seleccionada' : 'Usar esta sesión'}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
