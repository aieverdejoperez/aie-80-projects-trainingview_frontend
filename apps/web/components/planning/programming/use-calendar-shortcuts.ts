'use client';

// R011 Calendar — atajos de teclado globales mientras la página está montada.
// Se desactivan automáticamente si el foco está en input/textarea/contenteditable o si hay
// un dialog abierto (Radix añade [data-state="open"] en body).

import { useCalendarStore } from '@/lib/data/calendar-store';
import type { CalendarView } from '@/lib/data/calendar-types';
import { useEffect } from 'react';

const VIEW_BY_KEY: Record<string, CalendarView> = {
  '1': 'day',
  '2': 'week',
  '3': 'month',
  '4': 'year',
  '5': 'list',
  d: 'day',
  w: 'week',
  m: 'month',
  y: 'year',
  l: 'list',
};

interface Options {
  onNewSession: () => void;
}

export function useCalendarShortcuts({ onNewSession }: Options) {
  useEffect(() => {
    function shouldIgnore(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (target.isContentEditable) return true;
      // Radix Dialog open → foco debe permanecer dentro
      if (document.querySelector('[role="dialog"][data-state="open"]')) return true;
      return false;
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (shouldIgnore(e.target)) return;
      const key = e.key.toLowerCase();
      const store = useCalendarStore.getState();

      if (key === 't') {
        e.preventDefault();
        store.goToday();
        return;
      }
      if (e.key === 'ArrowLeft' || key === 'p') {
        e.preventDefault();
        store.goPrev();
        return;
      }
      if (e.key === 'ArrowRight' || key === 'n') {
        e.preventDefault();
        store.goNext();
        return;
      }
      if (key === 'c') {
        e.preventDefault();
        onNewSession();
        return;
      }
      const view = VIEW_BY_KEY[key];
      if (view) {
        e.preventDefault();
        store.setView(view);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNewSession]);
}
