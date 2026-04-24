'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { applyTheme, getStoredTheme, TV_THEMES, type TvTheme } from '@/lib/theme/themes';

// CMP-R06-FLOAT-ThemePicker — radial 8-theme selector.

export function ThemePicker() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>('summit');
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ top: 0, right: 0 });

  useEffect(() => {
    setMounted(true);
    const stored = getStoredTheme();
    setActive(stored.id);
    applyTheme(stored);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (btnRef.current && !btnRef.current.contains(target) && !target?.closest('[data-theme-pop]')) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  function toggle() {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 10, right: window.innerWidth - r.right });
    }
    setOpen((v) => !v);
  }

  function pick(theme: TvTheme) {
    applyTheme(theme);
    setActive(theme.id);
  }

  const activeTheme = TV_THEMES.find((t) => t.id === active) ?? TV_THEMES[0]!;
  const radius = 92;
  const count = TV_THEMES.length;

  return (
    <>
      <button
        type="button"
        ref={btnRef}
        onClick={toggle}
        aria-label="Cambiar tema"
        title="Tema"
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
        data-component-id="CMP-R06-HEADER-ThemeButton"
      >
        <Icon name="palette" size={18} />
        <span
          className="absolute bottom-1.5 right-1.5 h-[9px] w-[9px] rounded-full border-2 border-white bg-[color:var(--color-primary)]"
          aria-hidden="true"
        />
      </button>

      {mounted && open && (
        <div
          data-theme-pop
          role="dialog"
          aria-label="Selector de tema"
          className="fixed z-[120] w-[340px] overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-white shadow-2xl"
          style={{ top: pos.top, right: pos.right }}
        >
          <div className="flex flex-col gap-1 border-b border-[color:var(--color-border)] px-5 pb-3.5 pt-4">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
              Brand · 8 themes
            </span>
            <span className="font-[family-name:var(--font-display)] text-[22px] leading-none text-[color:var(--color-text-strong)]">
              Paleta
            </span>
            <span className="mt-0.5 text-[12px] leading-[1.45] text-[color:var(--color-text-muted)]">
              Selecciona una identidad visual. El cambio se aplica al instante en toda la app.
            </span>
          </div>

          <div className="flex flex-col items-center px-4 pb-3 pt-5">
            <div className="relative h-[240px] w-[240px]">
              <div className="absolute left-1/2 top-1/2 z-[2] flex h-[108px] w-[108px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-0.5 rounded-full border border-[color:var(--color-border)] bg-white">
                <div
                  className="mb-1 h-9 w-9 rounded-full transition-colors"
                  style={{ background: activeTheme.primary500 }}
                />
                <div className="font-[family-name:var(--font-display)] text-[16px] leading-none text-[color:var(--color-text-strong)]">
                  {activeTheme.name}
                </div>
                <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
                  {activeTheme.subtitle}
                </div>
              </div>

              {TV_THEMES.map((t, i) => {
                const angle = ((-90 + (360 / count) * i) * Math.PI) / 180;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                const isActive = t.id === active;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => pick(t)}
                    aria-label={`Tema ${t.name}`}
                    title={`${t.name} — ${t.subtitle}`}
                    className="absolute left-1/2 top-1/2 z-[1] flex h-[54px] w-[54px] -translate-x-[27px] -translate-y-[27px] items-center justify-center rounded-full transition hover:scale-110"
                    style={{ transform: `translate(${x - 27}px, ${y - 27}px)` }}
                  >
                    <span
                      className="h-10 w-10 rounded-full transition"
                      style={{
                        background: t.primary500,
                        boxShadow: isActive
                          ? `0 0 0 3px white, 0 0 0 6px ${t.primary500}, 0 4px 14px rgba(15,23,42,0.16)`
                          : `0 0 0 2px white, 0 2px 8px rgba(15,23,42,0.08)`,
                      }}
                    />
                    {isActive && (
                      <span className="pointer-events-none absolute h-3 w-3 rounded-full bg-white shadow" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 border-t border-[color:var(--color-border)] px-4 py-3">
            <div className="flex-1 text-[11.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
              <b className="font-semibold text-[color:var(--color-text)]">{activeTheme.name}</b> ·{' '}
              {activeTheme.description}
            </div>
            <span className="rounded border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[11px] text-[color:var(--color-text-faint)]">
              {activeTheme.primary500}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
