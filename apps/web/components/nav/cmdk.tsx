'use client';

import { Icon, type IconName } from '@/components/ui/icon';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { SEARCH_ROUTES } from '@/lib/nav/config';
import { useEffect, useMemo, useRef, useState } from 'react';

// CMP-R06-FLOAT-CommandPalette — Cmd+K global search.

interface CmdKProps {
  open: boolean;
  onClose: () => void;
}

export function CmdK({ open, onClose }: CmdKProps) {
  const router = useLocalizedRouter();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_ROUTES.slice(0, 20);
    return SEARCH_ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.crumb.toLowerCase().includes(q),
    ).slice(0, 30);
  }, [query]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, typeof results> = {};
    for (const r of results) {
      const crumb = r.crumb || 'general';
      if (!groups[crumb]) groups[crumb] = [];
      groups[crumb].push(r);
    }
    return groups;
  }, [results]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') {
        setCursor((c) => Math.min(c + 1, results.length - 1));
        e.preventDefault();
      } else if (e.key === 'ArrowUp') {
        setCursor((c) => Math.max(c - 1, 0));
        e.preventDefault();
      } else if (e.key === 'Enter') {
        const target = results[cursor];
        if (target) {
          router.push(target.route);
          onClose();
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, cursor, onClose, router]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-[rgba(15,23,42,0.42)] backdrop-blur-sm"
        onClick={onClose}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        role="button"
        tabIndex={-1}
        aria-label="Cerrar buscador"
      />
      <div
        className="fixed left-1/2 top-16 sm:top-[12vh] z-[110] flex max-h-[85vh] sm:max-h-[480px] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-2xl bg-[color:var(--color-surface)] shadow-2xl"
        role="dialog"
        aria-label="Buscador global"
        data-component-id="CMP-R06-FLOAT-CommandPalette"
      >
        <div className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-4 py-3 sm:px-4.5 sm:py-4">
          <Icon name="search" size={18} className="text-[color:var(--color-text-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            placeholder="Buscar páginas, atletas, sesiones…"
            className="flex-1 bg-transparent text-sm sm:text-md outline-none placeholder:text-[color:var(--color-text-faint)]"
          />
          <kbd className="hidden sm:inline-block rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-2xs text-[color:var(--color-text-muted)]">
            esc
          </kbd>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {results.length === 0 && (
            <div className="px-3 py-6 text-center text-sm text-[color:var(--color-text-muted)]">
              Sin resultados para "{query}".
            </div>
          )}
          {Object.entries(groupedResults).map(([crumb, items]) => (
            <div key={crumb} className="mb-2 last:mb-0">
              <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[color:var(--color-text-faint)]">
                {crumb}
              </div>
              {items.map((r) => {
                const globalIndex = results.indexOf(r);
                const selected = globalIndex === cursor;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      router.push(r.route);
                      onClose();
                    }}
                    onMouseEnter={() => setCursor(globalIndex)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                      selected ? 'bg-[color:var(--color-primary-soft)]' : ''
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
                      <Icon name={(r.icon as IconName) ?? 'square'} size={14} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-[color:var(--color-text)]">
                        {r.label}
                      </span>
                    </span>
                    {r.rId && (
                      <span className="font-mono text-2xs text-[color:var(--color-text-faint)]">
                        {r.rId}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="hidden sm:flex items-center gap-4 border-t border-[color:var(--color-border)] px-4 py-2.5 text-2xs text-[color:var(--color-text-faint)]">
          <span>
            <kbd className="font-mono">↑↓</kbd> navegar
          </span>
          <span>
            <kbd className="font-mono">↵</kbd> abrir
          </span>
          <span>
            <kbd className="font-mono">esc</kbd> cerrar
          </span>
        </div>
      </div>
    </>
  );
}
