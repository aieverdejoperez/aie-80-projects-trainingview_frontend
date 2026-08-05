'use client';

import { Button, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { Check, ChevronDown, ChevronUp, GripVertical, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useApplyLibrarySession } from '../session-detail-ui-mock';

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

export function SessionDetailSesionesTab({
  // Sin default: `= 'cycling'` bajaba al `sport` de la sesión que se aplica desde la
  // biblioteca, así que una sesión sin deporte resuelto se guardaba como ciclismo.
  sportName,
  sportColor,
}: SessionDetailSesionesTabProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [appliedSessionId, setAppliedSessionId] = useState<string | null>(null);
  const applyLibrarySession = useApplyLibrarySession();

  const handleUseSession = (cardId: string, title: string) => {
    setSelectedCardId(cardId);
    applyLibrarySession.mutate({
      sessionId: cardId,
      title,
      sport: sportName,
    });
    setAppliedSessionId(cardId);
    setTimeout(() => setAppliedSessionId(null), 3000);
  };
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
        <div className="flex items-center gap-3 pt-1.5">
          <div className="h-2 w-72 overflow-hidden rounded-full bg-amber-500" />
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 uppercase">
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
        <div className="flex items-center gap-3 pt-1.5">
          <div className="h-2 w-64 overflow-hidden rounded-full bg-orange-500" />
          <span className="rounded-md bg-orange-100 px-2 py-0.5 text-xs font-black text-orange-800 uppercase">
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
        <div className="flex items-center gap-3 pt-1.5">
          <div className="flex h-2 w-64 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-emerald-400" style={{ width: '50%' }} />
            <div className="h-full bg-amber-500" style={{ width: '50%' }} />
          </div>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-black text-slate-700 uppercase">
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
    setSelectedCardId(id);
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, expanded: !c.expanded } : c)));
  };

  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSesionesTab">
      {/* Top Sport Pill Selector */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-black shadow-2xs border border-[color:var(--color-accent-strong)]"
          style={{
            backgroundColor: 'var(--color-accent)',
            color: 'var(--color-text-strong)',
          }}
        >
          <SportGlyph name={sportName} size={16} />
          <span className="capitalize">{sportName === 'cycling' ? 'Ciclismo' : sportName}</span>
          <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-0.5 text-xs font-extrabold text-[color:var(--color-text-muted)]">
            22
          </span>
        </div>
      </div>

      {/* Quick Add from Library Bar */}
      <div className="flex flex-col gap-3.5 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        <div className="flex items-center justify-between text-xs font-extrabold text-[color:var(--color-text-faint)] uppercase tracking-wider">
          <span>AÑADIR RÁPIDO DE TU BIBLIOTECA · CICLISMO</span>
          <Button
            eventId="planning.calendar.session_detail.create_session"
            variant="ghost"
            size="sm"
            className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition normal-case font-bold p-0 h-auto text-xs"
          >
            Ver las 22 de tu biblioteca &gt;
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Quick Card 1 */}
          <div className="group flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3.5 hover:border-[color:var(--color-border-strong)] transition">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex size-10 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                  style={{
                    backgroundColor: sportColor || 'var(--color-primary)',
                  }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] truncate">
                    Umbral 4x8 min
                  </span>
                  <span className="rounded bg-[color:var(--color-accent)] px-1.5 py-0.5 text-xs font-black text-[color:var(--color-on-primary)] flex items-center gap-0.5 shrink-0">
                    <Sparkles size={9} /> SIKU
                  </span>
                </div>
                <span className="text-xs font-semibold text-[color:var(--color-text-faint)] truncate">
                  60 min · Z4 · 72 TSS
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <Button
                eventId="planning.calendar.session_detail.create_session"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-1', 'Umbral 4x8 min');
                }}
                className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
              >
                {appliedSessionId === 'quick-1' ? (
                  <Check size={15} className="text-emerald-600" />
                ) : (
                  <Plus size={15} />
                )}
              </Button>
              <Button
                eventId="planning.calendar.session_detail.use_session"
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-1', 'Umbral 4x8 min');
                }}
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] font-black text-xs border-0 shadow-2xs hover:opacity-90 px-0 py-0 max-w-0 opacity-0 overflow-hidden group-hover:max-w-[130px] group-hover:px-3 group-hover:py-1 group-hover:opacity-100 transition-all duration-300 ease-out whitespace-nowrap uppercase"
              >
                {appliedSessionId === 'quick-1' ? 'AÑADIDA ✓' : 'USAR SESIÓN'}
              </Button>
            </div>
          </div>

          {/* Quick Card 2 */}
          <div className="group flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3.5 hover:border-[color:var(--color-border-strong)] transition">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex size-10 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                  style={{
                    backgroundColor: sportColor || 'var(--color-primary)',
                  }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] truncate">
                  3 x 5 min
                </span>
                <span className="text-xs font-semibold text-[color:var(--color-text-faint)] truncate">
                  40 min · Z2 · 95-105 rpm
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <Button
                eventId="planning.calendar.session_detail.create_session"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-2', '3 x 5 min');
                }}
                className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
              >
                {appliedSessionId === 'quick-2' ? (
                  <Check size={15} className="text-emerald-600" />
                ) : (
                  <Plus size={15} />
                )}
              </Button>
              <Button
                eventId="planning.calendar.session_detail.use_session"
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-2', '3 x 5 min');
                }}
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] font-black text-xs border-0 shadow-2xs hover:opacity-90 px-0 py-0 max-w-0 opacity-0 overflow-hidden group-hover:max-w-[130px] group-hover:px-3 group-hover:py-1 group-hover:opacity-100 transition-all duration-300 ease-out whitespace-nowrap uppercase"
              >
                {appliedSessionId === 'quick-2' ? 'AÑADIDA ✓' : 'USAR SESIÓN'}
              </Button>
            </div>
          </div>

          {/* Quick Card 3 */}
          <div className="group flex items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-3.5 hover:border-[color:var(--color-border-strong)] transition">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex size-10 items-center justify-center rounded-xl text-white shadow-2xs shrink-0"
                  style={{
                    backgroundColor: sportColor || 'var(--color-primary)',
                  }}
              >
                <SportGlyph name={sportName} size={18} />
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] truncate">
                    Umbral 4x8 min
                  </span>
                  <span className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-xs font-bold text-[color:var(--color-text-faint)] shrink-0">
                    Manual
                  </span>
                </div>
                <span className="text-xs font-semibold text-[color:var(--color-text-faint)] truncate">
                  45 min · Z3-Z4 · 52 TSS
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <Button
                eventId="planning.calendar.session_detail.create_session"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-3', 'Umbral 4x8 min');
                }}
                className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs hover:bg-[color:var(--color-surface-muted)] shrink-0"
              >
                {appliedSessionId === 'quick-3' ? (
                  <Check size={15} className="text-emerald-600" />
                ) : (
                  <Plus size={15} />
                )}
              </Button>
              <Button
                eventId="planning.calendar.session_detail.use_session"
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUseSession('quick-3', 'Umbral 4x8 min');
                }}
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] font-black text-xs border-0 shadow-2xs hover:opacity-90 px-0 py-0 max-w-0 opacity-0 overflow-hidden group-hover:max-w-[130px] group-hover:px-3 group-hover:py-1 group-hover:opacity-100 transition-all duration-300 ease-out whitespace-nowrap uppercase"
              >
                {appliedSessionId === 'quick-3' ? 'AÑADIDA ✓' : 'USAR SESIÓN'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Full Session Cards List (USAR SESIÓN GREEN BUTTON APPEARS ON HOVER / SELECTION FOR EVERY CARD) */}
      <div className="flex flex-col gap-4">
        {cards.map((card) => {
          const isSelected = selectedCardId === card.id;

          return (
            <div
              key={card.id}
              onClick={() => toggleCardExpand(card.id)}
              className="group flex flex-col gap-3 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs transition hover:border-[color:var(--color-border-strong)] cursor-pointer select-none"
            >
              <div className="flex items-center gap-3">
                <GripVertical
                  size={16}
                  className="text-[color:var(--color-text-faint)] cursor-grab shrink-0"
                />
                <div
                  className="flex size-11 items-center justify-center rounded-2xl text-white shadow-2xs shrink-0"
<<<<<<< HEAD
                  style={{ backgroundColor: sportColor }}
=======
                  style={{
                    backgroundColor: sportColor || 'var(--color-primary)',
                  }}
>>>>>>> 5173aa21 (Abrir el catálogo de deportes y afinar el asistente de sesión)
                >
                  <SportGlyph name={sportName} size={22} />
                </div>

                <div className="flex flex-col gap-1.5 w-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-[color:var(--color-text-strong)]">
                        {card.title}
                      </span>
                      {card.badge && (
                        <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-xs font-black text-[color:var(--color-on-primary)] uppercase">
                          {card.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-end">
                        <span className="text-base font-black text-[color:var(--color-text-strong)]">
                          {card.duration}
                        </span>
                        <span className="text-xs font-extrabold text-[color:var(--color-text-faint)] uppercase">
                          {card.tss}
                        </span>
                      </div>

                      {/* Green USAR SESIÓN button appears on HOVER or when SELECTED for EVERY card */}
                      <Button
                        eventId="planning.calendar.session_detail.use_session"
                        variant="primary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseSession(card.id, card.title);
                        }}
                        className={`rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-black text-xs border-0 shadow-2xs hover:opacity-90 px-4 py-2 uppercase transition-all duration-200 ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {appliedSessionId === card.id ? 'AÑADIDA ✓' : 'USAR SESIÓN'}
                      </Button>

                      {card.expanded ? (
                        <ChevronUp size={18} className="text-[color:var(--color-text-faint)]" />
                      ) : (
                        <ChevronDown size={18} className="text-[color:var(--color-text-faint)]" />
                      )}
                    </div>
                  </div>

                  {/* KPI Metrics Columns with Dividers */}
                  <div className="flex items-center gap-3 divide-x divide-[color:var(--color-border-soft)] text-xs font-semibold text-[color:var(--color-text-muted)] flex-wrap pt-0.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        DISTANCIA
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.distance}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        DURACIÓN
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.durDetail}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        {card.metric1Label}
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.metric1Val}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        FC
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.fc}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        %TSS
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.pctTss}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        SERIES
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.series}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        DESC
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.desc}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 pl-3">
                      <span className="text-xs font-extrabold uppercase text-[color:var(--color-text-faint)]">
                        RPE
                      </span>
                      <span className="font-extrabold text-[color:var(--color-text-strong)]">
                        {card.rpe}
                      </span>
                    </div>
                  </div>

                  {/* Zone Bar */}
                  {card.zoneBar}
                </div>
              </div>

              {/* Sub-table Expanded Breakdown (Sleek Professional Layout) */}
              {card.expanded && card.subTable && (
                <div className="mt-3 flex flex-col rounded-2xl bg-[color:var(--color-surface-muted)]/30 p-4 border border-[color:var(--color-border-soft)] shadow-2xs overflow-x-auto">
                  <div className="grid grid-cols-[56px_1.4fr_repeat(7,1fr)_44px] items-center text-3xs font-black tracking-widest text-[color:var(--color-text-faint)] uppercase gap-2 pb-2.5 border-b border-[color:var(--color-border-soft)] text-center">
                    <span className="text-left">ZONA</span>
                    <span className="text-left">BLOQUE</span>
                    <span>DISTANCIA</span>
                    <span>DURACIÓN</span>
                    <span>POTENCIA</span>
                    <span>FC</span>
                    <span>%TSS</span>
                    <span>SERIES</span>
                    <span>DESC</span>
                    <span>RPE</span>
                  </div>

                  <div className="divide-y divide-[color:var(--color-border-soft)]/50 pt-1">
                    {card.subTable.map((row, idx) => {
                      const zoneCode = row.zone;
                      const zoneBg =
                        zoneCode === 'Z1'
                          ? 'bg-[color:var(--color-zone-1)] text-black'
                          : zoneCode === 'Z2'
                            ? 'bg-[color:var(--color-zone-2)] text-black'
                            : zoneCode === 'Z3'
                              ? 'bg-[color:var(--color-zone-3)] text-black'
                              : zoneCode === 'Z4'
                                ? 'bg-[color:var(--color-zone-4)] text-black'
                                : 'bg-[color:var(--color-zone-5)] text-white';

                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-[56px_1.4fr_repeat(7,1fr)_44px] items-center text-xs font-bold text-[color:var(--color-text-strong)] gap-2 py-2.5 transition hover:bg-[color:var(--color-surface)] rounded-xl px-1 text-center"
                        >
                          <div className="flex justify-start">
                            <span
                              className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-black shadow-2xs w-9 ${zoneBg}`}
                            >
                              {row.zone}
                            </span>
                          </div>
                          <span className="text-xs font-extrabold text-[color:var(--color-text-strong)] text-left truncate">
                            {row.bloque}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.dist}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.dur}
                          </span>
                          <span className="tabular-nums font-extrabold text-[color:var(--color-text-strong)]">
                            {row.pot}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.fc}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.tss}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.series}
                          </span>
                          <span className="tabular-nums font-semibold text-[color:var(--color-text-muted)]">
                            {row.desc}
                          </span>
                          <div className="flex justify-center">
                            <span className="inline-flex size-6 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-3xs font-black text-[color:var(--color-text-strong)] border border-[color:var(--color-border-soft)] shadow-2xs">
                              {row.rpe}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
