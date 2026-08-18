import { useEffect, useRef } from 'react';

export function useWeekGridScroll(hourHeight: number, isWeekView: boolean) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingScrollRef = useRef(false);
  const dragStartYRef = useRef(0);
  const initialScrollTopRef = useRef(0);

  const handleGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('[draggable="true"]') ||
      target.closest('.cursor-ns-resize')
    ) {
      return;
    }

    isDraggingScrollRef.current = true;
    dragStartYRef.current = e.clientY;
    if (scrollContainerRef.current) {
      initialScrollTopRef.current = scrollContainerRef.current.scrollTop;
      scrollContainerRef.current.style.cursor = 'grabbing';
      scrollContainerRef.current.style.userSelect = 'none';
    }
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingScrollRef.current || !scrollContainerRef.current) return;
    const deltaY = e.clientY - dragStartYRef.current;
    scrollContainerRef.current.scrollTop = initialScrollTopRef.current - deltaY;
  };

  const handleGridPointerUp = () => {
    if (isDraggingScrollRef.current && scrollContainerRef.current) {
      isDraggingScrollRef.current = false;
      scrollContainerRef.current.style.cursor = '';
      scrollContainerRef.current.style.userSelect = '';
    }
  };

  useEffect(() => {
    if (isWeekView && scrollContainerRef.current) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const nowTopPos = (currentHour + currentMinute / 60) * hourHeight;
      scrollContainerRef.current.scrollTop = Math.max(0, nowTopPos - 100);
    }
  }, [hourHeight, isWeekView]);

  return {
    scrollContainerRef,
    pointerHandlers: {
      onPointerDown: handleGridPointerDown,
      onPointerMove: handleGridPointerMove,
      onPointerUp: handleGridPointerUp,
      onPointerCancel: handleGridPointerUp,
    },
  };
}
