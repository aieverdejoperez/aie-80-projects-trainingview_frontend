'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { ChevronDown, ChevronUp, GripVertical, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface SessionCardData {
  id: string;
  title: string;
  badge?: string;
  duration: string;
  tss: string;
  distance: string;
  durDetail: string;
  metric1Label: string;
  metric1Val: string;
  fc: string;
  pctTss: string;
  series: string;
  desc: string;
  rpe: string;
  zoneBar: React.ReactNode;
  showUsarBtn?: boolean;
  expanded?: boolean;
  subTable?: Array<{
    zone: string;
    zoneColor: string;
    bloque: string;
    dist: string;
    dur: string;
    pot: string;
    fc: string;
    tss: string;
    series: string;
    desc: string;
    rpe: string;
  }>;
}

interface SessionDetailSesionesTabProps {
  sportName?: SportGlyphName;
  sportColor?: string;
}

export function SessionDetailSesionesTab({ sportName = 'cycling', sportColor }: SessionDetailSesionesTabProps) {
  const [cards, setCards] = useState<SessionCardData[]>([
    {
      id: 'card-1',
      title: 'Ciclismo · Tempo 3×15 min',
      badge: 'ASIGNADA HOY · SERGI',
      duration: '60 min',
      tss: '58 TSS',
      distance: '24 km',
      durDetail: '60:00',
      metric1Label: 'POTENCIA',
      metric1Val: '200–215 W',
      fc: '135-150',
      pctTss: '58',
      series: '3×15 min',
      desc: '5 min',
      rpe: '6',
      zoneBar: (
        <div className="flex items-center gap-2 pt-1">
          <div className="h-1.5 w-64 overflow-hidden rounded-full bg-amber-500" />
          <span className="rounded-md bg-amber-100 px-1.5 py-0.2 text-4xs font-black text-amber-800 uppercase">
            Z3
          </span>
        </div>
      ),
      expanded: false,
      subTable: [
        {
          zone: 'Z3',
          zoneColor: 'bg-amber-500',
          bloque: '3 × 15 min',
          dist: '24,0 km',
          dur: '45:00',
          pot: '210 W',
          fc: '145-150',
          tss: '48',
          series: '3',
          desc: '5 min',
          rpe: '6',
        },
      ],
    },
    {
      id: 'card-2',
      title: 'Ciclismo · Cadencia alta Z2',
      showUsarBtn: true,
      duration: '25 min',
      tss: '28 TSS',
      distance: '12 km',
      durDetail: '25:00',
      metric1Label: 'CADENCIA',
      metric1Val: '95-105 rpm',
      fc: '125-135',
      pctTss: '9',
      series: '3×8 min',
      desc: '2 min',
      rpe: '4',
      zoneBar: (
        <div className="flex items-center gap-2 pt-1">
          <div className="h-1.5 w-56 overflow-hidden rounded-full bg-orange-500" />
          <span className="rounded-md bg-orange-100 px-1.5 py-0.2 text-4xs font-black text-orange-800 uppercase">
            Z2
          </span>
        </div>
      ),
      expanded: false,
      subTable: [
        {
          zone: 'Z2',
          zoneColor: 'bg-orange-500',
          bloque: '3 × 8 min',
          dist: '12,0 km',
          dur: '24:00',
          pot: '175 W',
          fc: '130',
          tss: '25',
          series: '3',
          desc: '2 min',
          rpe: '4',
        },
      ],
    },
    {
      id: 'card-3',
      title: 'Ciclismo · Progresivo Z2→Z3',
      duration: '19 min',
      tss: '19 TSS',
      distance: '10 km',
      durDetail: '19:00',
      metric1Label: 'POTENCIA',
      metric1Val: '185-210 W',
      fc: '140-165',
      pctTss: '19',
      series: '2×5 km',
      desc: '—',
      rpe: '6',
      zoneBar: (
        <div className="flex items-center gap-2 pt-1">
          <div className="flex h-1.5 w-56 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-emerald-400" style={{ width: '50%' }} />
            <div className="h-full bg-amber-500" style={{ width: '50%' }} />
          </div>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.2 text-4xs font-black text-slate-700 uppercase">
            Progresivo Z2→Z3
          </span>
        </div>
      ),
      expanded: true,
      subTable: [
        {
          zone: 'Z2',
          zoneColor: 'bg-emerald-500',
          bloque: '1 × 5 km',
          dist: '5,0 km',
          dur: '10:00',
          pot: '175 W',
          fc: '140-150',
          tss: '12',
          series: '—',
          desc: '—',
          rpe: '5',
        },
        {
          zone: 'Z3',
          zoneColor: 'bg-amber-500',
          bloque: '1 × 5 km',
          dist: '5,0 km',
          dur: '9:00',
          pot: '205 W',
          fc: '155-165',
          tss: '19',
          series: '—',
          desc: '—',
          rpe: '7',
        },
      ],
    },
  ]);

  const toggleCardExpand = (id: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, expanded: !c.expanded } : c)),
    );
  };

  return (
    <div className="flex flex-col gap-4" data-component-id="CMP-SessionDetailSesionesTab">
      {/* Top Sport Pill Selector */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-black shadow-2xs border border-[color:var(--color-accent-strong)]"
          style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-text-strong)' }}
        >
          <SportGlyph name={sportName} size={15} />
          <span className="capitalize">{sportName === 'cycling' ? 'Ciclismo' : sportName}</span>
          <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-0.2 text-4xs font-extrabold text-[color:var(--color-text-muted)]">
            22
          </span>
        </div>
      </div>

      {/* Quick Add from Library Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs">
        <div className="flex items-center justify-between text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · CICLISMO</span>
          <Button
            eventId="planning.calendar.session_detail.create_session"
            variant="ghost"
            size="sm"
            className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition normal-case font-bold p-0 h-auto text-4xs"
          >
            Ver las 22 de tu biblioteca &gt;
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Quick Card 1 */}
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex size-8 items-center justify-center rounded-lg text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={16} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-[color:var(--color-accent)] px-1 py-0.2 text-4xs font-black text-[color:var(--color-text-strong)] flex items-center gap-0.5">
                    <Sparkles size={8} /> SIKU
                  </span>
                </div>
                <span className="text-4xs font-semibold text-[color:var(--color-text-faint)]">60 min · Z4 · 72 TSS</span>
              </div>
            </div>

            <Button
              eventId="planning.calendar.session_detail.create_session"
              variant="ghost"
              size="sm"
              className="flex size-6 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
            >
              <Plus size={13} />
            </Button>
          </div>

          {/* Quick Card 2 */}
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex size-8 items-center justify-center rounded-lg text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">3 x 5 min</span>
                <span className="text-4xs font-semibold text-[color:var(--color-text-faint)]">40 min · Z2 · 95-105 rpm</span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                eventId="planning.calendar.session_detail.create_session"
                variant="ghost"
                size="sm"
                className="flex size-6 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
              >
                <Plus size={13} />
              </Button>
              <Button
                eventId="planning.calendar.session_detail.use_session"
                variant="primary"
                size="sm"
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-4xs border-0 shadow-2xs hover:opacity-90 px-2.5 py-1 uppercase"
              >
                USAR SESIÓN
              </Button>
            </div>
          </div>

          {/* Quick Card 3 */}
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2.5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex size-8 items-center justify-center rounded-lg text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={16} />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)]">Umbral 4x8 min</span>
                  <span className="rounded bg-[color:var(--color-surface-muted)] px-1 py-0.2 text-4xs font-bold text-[color:var(--color-text-faint)]">
                    Manual
                  </span>
                </div>
                <span className="text-4xs font-semibold text-[color:var(--color-text-faint)]">45 min · Z3-Z4 · 52 TSS</span>
              </div>
            </div>

            <Button
              eventId="planning.calendar.session_detail.create_session"
              variant="ghost"
              size="sm"
              className="flex size-6 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
            >
              <Plus size={13} />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Full Session Cards List */}
      <div className="flex flex-col gap-3">
        {cards.map((card) => (
          <div
            key={card.id}
            onClick={() => toggleCardExpand(card.id)}
            className="group flex flex-col gap-2.5 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-xs hover:border-[color:var(--color-accent-strong)] transition cursor-pointer select-none"
          >
            <div className="flex items-center gap-3">
              <GripVertical size={15} className="text-[color:var(--color-text-faint)] cursor-grab shrink-0" />
              <div
                className="flex size-9 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                style={{ backgroundColor: sportColor || 'var(--color-sport-cycling)' }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>

              <div className="flex flex-col gap-1 w-full">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[color:var(--color-text-strong)]">
                      {card.title}
                    </span>
                    {card.badge && (
                      <span className="rounded-full bg-[color:var(--color-accent)] px-2 py-0.5 text-4xs font-black text-[color:var(--color-text-strong)] uppercase">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-black text-[color:var(--color-text-strong)]">{card.duration}</span>
                      <span className="text-4xs font-extrabold text-[color:var(--color-text-faint)] uppercase">{card.tss}</span>
                    </div>
                    {card.showUsarBtn && (
                      <Button
                        eventId="planning.calendar.session_detail.use_session"
                        variant="primary"
                        size="sm"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-4xs border-0 shadow-2xs hover:opacity-90 px-3 py-1 uppercase"
                      >
                        USAR SESIÓN
                      </Button>
                    )}
                    {card.expanded ? (
                      <ChevronUp size={16} className="text-[color:var(--color-text-faint)]" />
                    ) : (
                      <ChevronDown size={16} className="text-[color:var(--color-text-faint)]" />
                    )}
                  </div>
                </div>

                {/* KPI Metrics Columns with Dividers */}
                <div className="flex items-center gap-2.5 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap pt-0.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.distance}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.durDetail}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">{card.metric1Label}</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.metric1Val}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">FC</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.fc}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.pctTss}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.series}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">DESC</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.desc}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-2.5">
                    <span className="text-4xs font-extrabold uppercase text-[color:var(--color-text-faint)]">RPE</span>
                    <span className="font-extrabold text-[color:var(--color-text-strong)]">{card.rpe}</span>
                  </div>
                </div>

                {/* Zone Bar */}
                {card.zoneBar}
              </div>
            </div>

            {/* Sub-table Expanded Breakdown */}
            {card.expanded && card.subTable && (
              <div className="mt-1 flex flex-col gap-1.5 rounded-xl bg-[color:var(--color-surface-muted)]/60 p-3 border border-[color:var(--color-border-soft)]">
                <div className="grid grid-cols-[45px_80px_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr] items-center text-4xs font-extrabold text-[color:var(--color-text-muted)] gap-2 pb-1 border-b border-[color:var(--color-border-soft)]">
                  <span />
                  <span>BLOQUE</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">DISTANCIA</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">DURACIÓN</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">POTENCIA</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">FC</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">%TSS</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">SERIES</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">DESC</span>
                  <span className="uppercase text-[color:var(--color-text-faint)]">RPE</span>
                </div>

                {card.subTable.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-[45px_80px_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr] items-center text-xs font-bold text-[color:var(--color-text-strong)] gap-2 py-0.5">
                    <span className={`rounded-md ${row.zoneColor} px-1.5 py-0.2 text-4xs font-black text-white text-center w-7`}>{row.zone}</span>
                    <span className="text-4xs font-extrabold text-[color:var(--color-text-muted)]">{row.bloque}</span>
                    <span>{row.dist}</span>
                    <span>{row.dur}</span>
                    <span>{row.pot}</span>
                    <span>{row.fc}</span>
                    <span>{row.tss}</span>
                    <span>{row.series}</span>
                    <span>{row.desc}</span>
                    <span>{row.rpe}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
