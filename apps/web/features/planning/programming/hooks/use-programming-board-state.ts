import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

export function isoDate(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function useProgrammingBoardState(activeView: 'programming' | 'week' | 'month' | 'day') {
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const activeTab = activeView === 'programming' ? 'month' : activeView;
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);

  const showNewSessionModal = searchParams.get('new') === '1';

  // Día seleccionado: por defecto null (solo se abre el sidebar si se pulsa en un día concreto).
  const todayISO = useMemo(() => isoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const d = searchParams.get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  });

  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const d = searchParams.get('date');
    const base = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00Z`) : new Date();
    return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
  });

  useEffect(() => {
    const d = searchParams.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      setSelectedDate(d);
      const base = new Date(`${d}T00:00:00Z`);
      setAnchorDate(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1)));
    }
  }, [search]);

  // Filtro superior ('Todos' | 'Programadas' | 'Planificadas' | 'Realizadas')
  const [filterType, setFilterType] = useState<string>('Todos');

  return {
    search,
    activeTab,
    selectedActivityId,
    setSelectedActivityId,
    openedSessionId,
    setOpenedSessionId,
    showNewSessionModal,
    todayISO,
    selectedDate,
    setSelectedDate,
    anchorDate,
    setAnchorDate,
    filterType,
    setFilterType,
  };
}
