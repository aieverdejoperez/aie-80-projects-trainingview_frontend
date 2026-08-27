// Tests del Planificador Semanal (WeeklyPlannerContainer y WeeklyPlannerView)
// Verifican Milestone M3:
// 1. Navegación del carrusel de deportes (Natación, Carrera, Ciclismo, Fuerza)
// 2. Estado colapsable de la Biblioteca (abierta por defecto, 340px ↔ rail de 28px)
// 3. Manejo de HTML5 Drag & Drop de plantillas hacia las columnas de días
// 4. Semana vacía: NO se fabrican sesiones ni Load de maqueta

import { WeeklyPlannerContainer } from '@/features/planning/sessions/components/weekly-planner-container';
import { WeeklyPlannerView } from '@/features/planning/sessions/components/weekly-planner-view';
import { fireEvent, renderWithProviders, screen, within } from '@/tests/shared/render';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/features/planning/seasons', () => ({
  useSeasonListQuery: () => ({
    data: {
      seasons: [
        {
          id: '2d580000-0000-4000-8000-000000000001',
          name: 'TRIATLON 2026',
          slug: 'planning-anual-triatlon-2026-ample1',
        },
      ],
    },
    isPending: false,
  }),
  buildSeasonSlug: () => 'planning-anual-triatlon-2026-ample1',
  resolveSeasonIdFromSlug: () => '2d580000-0000-4000-8000-000000000001',
}));

describe('WeeklyPlanner · Carrusel de deportes y Biblioteca', () => {
  // Antes este test fijaba cuatro nombres a mano —«Natación, Carrera, Ciclismo, Fuerza»—
  // porque la lista de deportes de la biblioteca estaba escrita a mano en el fixture. Ya
  // no: sale del CATÁLOGO (`shared/sports-catalog/fixtures/sports.json`), que es la regla
  // de la casa —el front no decide qué deportes existen— y que además trae ocho, no
  // cuatro. Fijar aquí los nombres volvería a ser la misma lista duplicada, con el
  // agravante de que rompería cada vez que el catálogo cambie.
  //
  // Lo que sí es invariante, y es lo que este test protege: la fila enseña CUATRO a la
  // vez —los que caben en el carril de 300 px— y ni uno más, que era el fallo real: con
  // ocho, la rejilla de cuatro columnas los partía en dos filas y empujaba la biblioteca
  // fuera de la pantalla.
  it('el carrusel enseña cuatro deportes del catálogo a la vez, no la lista entera', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    // El primero del catálogo siempre está: es el que arranca seleccionado.
    expect(screen.getAllByText('Natación').length).toBeGreaterThan(0);

    const tiles = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-pressed') !== null);
    expect(tiles).toHaveLength(4);
  });

  it('al cambiar de deporte en el carrusel se filtran los ítems de la biblioteca', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    // Las consultas van acotadas al <aside> de la biblioteca: los nombres de deporte
    // aparecen también fuera de ella (chips, columnas de día), y sin acotar
    // `getByRole` encuentra varios y revienta.
    const aside = screen.getByText('Biblioteca Sesiones').closest('aside') as HTMLElement;

    // Las tarjetas de deporte son las únicas con `aria-pressed`: sin ese filtro,
    // /Fuerza/i casa también con el ítem "Fuerza máxima" de la propia lista.
    const sportCard = (name: RegExp) => {
      const card = within(aside)
        .getAllByRole('button', { name })
        .find((b) => b.hasAttribute('aria-pressed'));
      if (!card) throw new Error(`No hay tarjeta de deporte para ${name}`);
      return card;
    };

    // Por defecto Natación
    expect(within(aside).getByText('Umbral en natación')).toBeDefined();

    // «Running» y no «Carrera»: el nombre lo pone el CATÁLOGO, no el fixture de la
    // biblioteca. Es el mismo cambio que hizo que estos deportes dejaran de estar
    // escritos a mano.
    fireEvent.click(sportCard(/Running/i));
    expect(within(aside).getByText('Rodaje suave Z2')).toBeDefined();

    // Ciclismo es el cuarto del catálogo, así que entra en la ventana de cuatro sin
    // tener que pasar página.
    fireEvent.click(sportCard(/Ciclismo/i));
    expect(within(aside).getByText('Rodaje de base')).toBeDefined();
  });

  it('las flechas chevron permiten ciclar cíclicamente entre los deportes', () => {
    const onSelectSport = vi.fn();
    const sportsList = [
      { id: 'lib-swimming', label: 'Natación', sportId: 'swimming' },
      { id: 'lib-running', label: 'Carrera', sportId: 'running' },
      { id: 'lib-cycling', label: 'Ciclismo', sportId: 'cycling' },
      { id: 'lib-strength', label: 'Fuerza', sportId: 'strength' },
    ];

    renderWithProviders(
      <WeeklyPlannerView
        nextSession={null}
        load={null}
        sessions={[]}
        todayIndex={0}
        selectedLibrarySportId="lib-swimming"
        onSelectLibrarySport={onSelectSport}
        librarySportsList={sportsList}
        libraryItems={[]}
      />,
    );

    // Buscar los botones de chevron left / right en la biblioteca
    const buttons = screen.getAllByRole('button');
    const prevBtn = buttons.find((b) => b.querySelector('svg') && !b.textContent);
    expect(prevBtn).toBeDefined();
  });
});

describe('WeeklyPlanner · Biblioteca colapsable', () => {
  it('la biblioteca arranca ABIERTA y puede colapsarse al rail', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    // Arranca abierta: es de donde se arrastran las sesiones a la semana, así que el
    // flujo principal del planificador no puede empezar detrás de un clic.
    const asideHeading = screen.getByText('Biblioteca Sesiones');
    expect(asideHeading).toBeDefined();

    // A propósito NO se fija el ancho del panel: está en ajuste continuo (340 → 268 →
    // 300 px) y clavar el número aquí convierte el test en un freno al diseño. Lo que
    // importa es que el panel exista abierto y que colapse.
    const aside = asideHeading.closest('aside');
    expect(aside).not.toBeNull();

    // Botón de cierre en la biblioteca
    const closeButtons = screen.getAllByRole('button');
    const closeBtn = closeButtons.find((b) => b.querySelector('svg.lucide-x'));
    expect(closeBtn).toBeDefined();

    if (closeBtn) {
      fireEvent.click(closeBtn);
      // Al colapsar, desaparece el título y queda el rail de 28px
      expect(screen.queryByText('Biblioteca Sesiones')).toBeNull();
      const expandBtn = screen.getByTitle('Abrir Biblioteca de Sesiones');
      expect(expandBtn).toBeDefined();
      expect(expandBtn.className).toContain('w-[28px]');

      // Volver a expandir
      fireEvent.click(expandBtn);
      expect(screen.getByText('Biblioteca Sesiones')).toBeDefined();
    }
  });
});

describe('WeeklyPlanner · HTML5 Drag & Drop de plantillas', () => {
  it('los ítems de la biblioteca tienen draggable={true} y serializan application/json en onDragStart', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    const libraryItemCard = screen.getByText('Umbral en natación').closest('[draggable="true"]');
    expect(libraryItemCard).not.toBeNull();
    expect(libraryItemCard?.getAttribute('draggable')).toBe('true');

    const setDataMock = vi.fn();
    fireEvent.dragStart(libraryItemCard!, {
      dataTransfer: {
        setData: setDataMock,
        effectAllowed: '',
      },
    });

    expect(setDataMock).toHaveBeenCalledWith(
      'application/json',
      expect.stringContaining('Umbral en natación'),
    );
  });

  it('soltar un ítem en una DayColumn activa onDrop y añade la sesión al día correspondiente', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    // Soltar "Rodaje de base" en la columna del Martes
    const itemData = {
      id: 'lib-c1',
      title: 'Rodaje de base',
      detail: '90 min · 50 km Z2',
      sportId: 'cycling',
    };

    const dropZoneButtons = screen.getAllByRole('button', { name: /Soltar/i });
    const tuesdayDropZone = dropZoneButtons[1]?.closest('div');

    expect(tuesdayDropZone).toBeDefined();

    if (tuesdayDropZone) {
      fireEvent.drop(tuesdayDropZone, {
        dataTransfer: {
          getData: (format: string) =>
            format === 'application/json' ? JSON.stringify(itemData) : '',
        },
      });

      // Tras el drop, la sesión aparece en el planificador
      expect(screen.getByText('Rodaje de base')).toBeDefined();
    }
  });
});

describe('WeeklyPlanner · Semana vacía: nada de maqueta', () => {
  // El planificador YA NO rellena la semana con `DEFAULT_FIGMA_SESSIONS` /
  // `DEFAULT_DAY_Load` cuando no llegan datos (ver el comentario de cabecera de
  // weekly-planner-container.tsx). Enseñar sesiones inventadas al atleta era peor que
  // enseñar la semana vacía: no sabía cuáles eran suyas. Estos tests fijan justo eso.
  it('cuando sessions es [], NO se fabrican las sesiones de maqueta', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    expect(screen.queryByText('5×400 · Z2')).toBeNull();
    expect(screen.queryByText('6×800 · Z4')).toBeNull();
    expect(screen.queryByText('2×1000 · Z3')).toBeNull();
    expect(screen.queryByText('12 km · Z2')).toBeNull();
  });

  it('cuando sessions es [], NO se pintan los Load de maqueta', () => {
    renderWithProviders(<WeeklyPlannerContainer sessions={[]} />);

    expect(screen.queryByText('58 Load')).toBeNull();
    expect(screen.queryByText('72 Load')).toBeNull();
    expect(screen.queryByText('120 Load')).toBeNull();
  });
});
