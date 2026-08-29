import { isoDate } from '@/lib/data/calendar-utils';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

// `isoDate` estaba DUPLICADA: esta copia usaba `getUTCFullYear/Month/Date` y la de
// `lib/data/calendar-utils` usa las locales. Mismo nombre, dos resultados distintos, y las
// dos vivas dentro de la misma pantalla: `new-session-modal.tsx` importaba la local y este
// tablero la de UTC.
//
// Medido el 29-08-2026 a la 01:00 de Madrid (UTC+2, o sea todavía día 28 en UTC): el
// calendario de Programación marcaba el 28 siendo día 29. Y no es sólo la bolita —
// `todayISO` es el `referenceISO` con el que se crean las sesiones, así que durante las dos
// primeras horas de cada día una sesión «de hoy» se guardaba en el día anterior.
//
// Un hecho vive en un sitio. Se reexporta para no romper a quien ya la importaba de aquí.
export { isoDate };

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
