// Tests del view puro — sin MSW, sin red, sin providers de TanStack.
// Regresión del crash en producción `React.Children.only expected to receive a
// single React element child.` al renderizar la pantalla /es/season/calendar.

import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { CalendarView } from './calendar-view';
import type {
  CalendarDayCell,
  CalendarDayDetailVM,
  CalendarMonthGrid,
  CalendarViewProps,
} from './calendar-view-props';

function makeCell(overrides: Partial<CalendarDayCell> = {}): CalendarDayCell {
  return {
    dateISO: '2026-06-18',
    dayNumber: 18,
    inCurrentMonth: true,
    isToday: false,
    isSelected: false,
    chips: [],
    overflowCount: 0,
    ...overrides,
  };
}

function makeGrid(): CalendarMonthGrid {
  return {
    weekdayLabels: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    weeks: [
      [
        makeCell({ dateISO: '2026-06-15', dayNumber: 15 }),
        makeCell({
          dateISO: '2026-06-16',
          dayNumber: 16,
          isToday: true,
          overflowCount: 3,
          chips: [
            {
              eventId: 'ev-1',
              sport: 'running',
              primaryLabel: '10km',
              secondaryLabel: '',
              startAtUtc: '2026-06-18T08:00:00.000Z',
              durationMin: 60,
            },
            {
              eventId: 'ev-2',
              sport: 'strength',
              primaryLabel: '45m',
              secondaryLabel: '',
              startAtUtc: '2026-06-18T18:00:00.000Z',
              durationMin: 45,
            },
          ],
        }),
        makeCell({ dateISO: '2026-06-17', dayNumber: 17 }),
        makeCell({ dateISO: '2026-06-18', dayNumber: 18, isSelected: true }),
        makeCell({ dateISO: '2026-06-19', dayNumber: 19 }),
        makeCell({ dateISO: '2026-06-20', dayNumber: 20 }),
        makeCell({
          dateISO: '2026-06-21',
          dayNumber: 21,
          inCurrentMonth: false,
        }),
      ],
    ],
  };
}

function makeDayDetail(): CalendarDayDetailVM {
  return {
    header: {
      dayNumber: 18,
      weekdayLabel: 'JUEVES',
      longDateLabel: '18 de junio',
      loadLevel: 'media',
    },
    sessions: [
      {
        sessionId: '11111111-1111-1111-1111-111111111111',
        sport: 'running',
        title: 'Series en pista',
        metaLabel: 'Carrera · 60 min · 72 TSS',
        timeLabel: '07:00',
      },
    ],
    kpis: [
      { value: '2h 45m', label: 'VOLUMEN' },
      { value: '185', label: 'TSS' },
      { value: 'Media', label: 'CARGA' },
    ],
    zones: [
      { label: 'Z1', colorVar: '--color-zone-1', minutes: 30, percent: 40 },
      { label: 'Z2', colorVar: '--color-zone-2', minutes: 45, percent: 60 },
    ],
    zonesTotalLabel: '1h 15m',
    form: { fitness: 72, fatigue: 64, freshness: 8, statusLabel: 'Listo' },
    weekTitle: 'RESUMEN · SEMANA 25',
    weekStats: [
      { icon: 'calendar', label: 'DURACIÓN', value: '9h 20m' },
      { icon: 'route', label: 'DISTANCIA', value: '120 km' },
      { icon: 'line', label: 'SESIONES', value: '6' },
      { icon: 'zap', label: 'CARGA', value: '540 TSS' },
    ],
  };
}

function makeProps(overrides: Partial<CalendarViewProps> = {}): CalendarViewProps {
  return {
    dateRangeLabel: '15 jun – 21 jun 2026',
    activeTab: 'month',
    sportFilterLabel: 'Deporte',
    seasonSummary: {
      volumeHours: 15,
      volumeMinutes: 30,
      totalDistanceKm: 145,
      totalSessions: 12,
      averageLoad: 80,
      // `label` y `color` vienen del catálogo: el reparto por deporte los pinta tal cual,
      // sin traducir el pictograma a un nombre ni componer un token de color.
      sports: [
        { sport: 'running', label: 'Running', color: 'var(--color-text-strong)', percent: 60 },
        { sport: 'cycling', label: 'Ciclismo', color: 'var(--color-text-strong)', percent: 40 },
      ],
    },
    monthGrid: makeGrid(),
    dayDetail: makeDayDetail(),
    apiSync: 'ready',
    dayLoading: false,
    apiEventCount: 12,
    periodLabel: 'Junio 2026',
    onPrevPeriod: vi.fn(),
    onNextPeriod: vi.fn(),
    onChangeTab: vi.fn(),
    onToggleSportFilter: vi.fn(),
    onSelectDay: vi.fn(),
    onOpenSession: vi.fn(),
    onExpandDay: vi.fn(),
    onCreate: vi.fn(),
  };
}

describe('CalendarView', () => {
  it('renderiza la cabecera, la grid de mes y el detalle del día con datos', () => {
    renderWithProviders(<CalendarView {...makeProps()} />);
    expect(screen.getByText('15 jun – 21 jun 2026')).toBeInTheDocument();
    expect(screen.getAllByText('Series en pista')[0]).toBeInTheDocument();
  });

  it('renderiza el estado loading sin crashear', () => {
    renderWithProviders(<CalendarView {...makeProps({ apiSync: 'loading' })} />);
    expect(screen.getByText('15 jun – 21 jun 2026')).toBeInTheDocument();
  });

  it('renderiza el estado vacío (sin día seleccionado) sin crashear', () => {
    renderWithProviders(<CalendarView {...makeProps({ dayDetail: null, apiEventCount: 0 })} />);
    expect(screen.getByText('15 jun – 21 jun 2026')).toBeInTheDocument();
  });

  it('renderiza el estado error sin crashear', () => {
    renderWithProviders(<CalendarView {...makeProps({ apiSync: 'error' })} />);
    expect(screen.getByText('15 jun – 21 jun 2026')).toBeInTheDocument();
  });

  // Regresión del crash en producción: una sesión/chip con un deporte SIN pictograma
  // (triathlon/climbing existen en el contrato CalendarSport pero NO en el set de glyphs)
  // hacía que `SportGlyph` lanzara al render (`undefined.map`), tumbando la pantalla.
  it('no crashea con un deporte sin glyph (triathlon) en chip y sesión', () => {
    const detail = makeDayDetail();
    // `sport` del VM es CalendarSportGlyph; el bug real llegaba por un cast en el
    // container (triathlon as CalendarSportGlyph). Forzamos ese valor crudo aquí.
    detail.sessions[0]!.sport = 'triathlon' as never;
    const grid = makeGrid();
    grid.weeks[0]![1]!.chips[0]!.sport = 'triathlon' as never;

    expect(() =>
      renderWithProviders(<CalendarView {...makeProps({ dayDetail: detail, monthGrid: grid })} />),
    ).not.toThrow();
    expect(screen.getAllByText('Series en pista')[0]).toBeInTheDocument();
  });
});
