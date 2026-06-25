'use client';

import { Icon } from '@/components/ui/icon';
import {
  TV_THEMES,
  TV_THEME_CATEGORIES,
  type TvTheme,
  applyTheme,
  getStoredTheme,
} from '@/lib/theme/themes';
import { useEffect, useRef, useState } from 'react';

// CMP-R06-FLOAT-ThemePicker — grid 19 themes (4 cols × 5 rows). Cada tile renderiza una
// preview real del tema (primary, accent, surface, sombras) y aplica TODOS los tokens
// (paleta + tipografía + radii + densidad) al hacer click.

export function ThemePicker() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>('signature');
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
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        !target?.closest('[data-theme-pop]')
      ) {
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

  return (
    <>
      <button
        type="button"
        ref={btnRef}
        onClick={toggle}
        aria-label="Cambiar tema"
        aria-expanded={open}
        title="Tema"
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
        data-component-id="CMP-R06-HEADER-ThemeButton"
      >
        <Icon name="palette" size={18} />
        <span
          className="absolute bottom-1.5 right-1.5 h-[9px] w-[9px] rounded-full border-2 border-[color:var(--color-surface)]"
          style={{ background: activeTheme.primary }}
          aria-hidden="true"
        />
      </button>

      {mounted && open && (
        <div
          data-theme-pop
          role="dialog"
          aria-label="Selector de tema"
          className="fixed z-[120] w-[420px] overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[0_24px_60px_-12px_rgba(15,30,77,0.25)]"
          style={{ top: pos.top, right: pos.right }}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border)] px-4 pb-3 pt-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-3xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                Brand · 19 variantes
              </span>
              <span className="font-[family-name:var(--font-display)] text-md font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
                Identidad visual
              </span>
            </div>
            <span
              className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-2xs text-[color:var(--color-text-muted)]"
              aria-hidden="true"
            >
              {activeTheme.id}
            </span>
          </div>

          {/* Grid de tiles */}
          <div className="max-h-[420px] overflow-y-auto px-3 py-3">
            {TV_THEME_CATEGORIES.map((cat) => {
              const themesInCat = TV_THEMES.filter((t) => t.category === cat.id);
              if (themesInCat.length === 0) return null;
              return (
                <div key={cat.id} className="mb-3 last:mb-0">
                  <div className="mb-1.5 flex items-center gap-1.5 px-1">
                    <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                      {cat.label}
                    </span>
                    <span className="h-px flex-1 bg-[color:var(--color-border-soft)]" />
                    <span className="font-mono text-3xs tabular-nums text-[color:var(--color-text-faint)]">
                      {themesInCat.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {themesInCat.map((t) => (
                      <ThemeTile
                        key={t.id}
                        theme={t}
                        isActive={t.id === active}
                        onClick={() => pick(t)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer info del tema activo */}
          <div className="flex items-center gap-2.5 border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/50 px-4 py-2.5">
            <ThemeChip theme={activeTheme} />
            <div className="flex-1 text-2xs leading-snug text-[color:var(--color-text-muted)]">
              <b className="font-semibold text-[color:var(--color-text)]">{activeTheme.name}</b>{' '}
              <span className="text-[color:var(--color-text-faint)]">·</span>{' '}
              {activeTheme.description}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Mini chip — preview de 3 colores en pill
function ThemeChip({ theme }: { theme: TvTheme }) {
  return (
    <div
      className="flex h-6 shrink-0 items-center gap-0.5 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-1"
      aria-hidden="true"
    >
      <span className="h-3 w-3 rounded-full" style={{ background: theme.primary }} />
      <span className="h-3 w-3 rounded-full" style={{ background: theme.accent }} />
      <span
        className="h-3 w-3 rounded-full border border-[color:var(--color-border-soft)]"
        style={{ background: theme.surface }}
      />
    </div>
  );
}

// Tile — rectángulo con preview de paleta + nombre + active marker
function ThemeTile({
  theme,
  isActive,
  onClick,
}: {
  theme: TvTheme;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Tema ${theme.name}`}
      title={`${theme.name} — ${theme.subtitle}`}
      data-component-id={`CMP-R06-THEME-Tile-${theme.id}`}
      className="group relative flex flex-col items-stretch gap-0 overflow-hidden rounded-lg border bg-[color:var(--color-surface)] text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_6px_16px_-4px_rgba(15,30,77,0.18)] focus-visible:outline-none"
      style={{
        borderColor: isActive ? theme.primary : 'var(--color-border)',
        boxShadow: isActive ? `0 0 0 2px ${theme.primary}` : undefined,
      }}
    >
      {/* Preview canvas */}
      <div
        className="relative h-[42px] w-full overflow-hidden"
        style={{ background: theme.surface }}
      >
        {/* Banda primary (top) */}
        <div className="absolute inset-x-0 top-0 h-[14px]" style={{ background: theme.primary }} />
        {/* Linea acento */}
        <div
          className="absolute left-0 right-0 top-[14px] h-[3px]"
          style={{ background: theme.accent }}
        />
        {/* Surface area abajo con dots simulando contenido */}
        <div
          className="absolute inset-x-0 bottom-0 top-[17px] flex items-center gap-1 px-1.5"
          style={{ background: theme.bg }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: theme.primary, opacity: 0.45 }}
          />
          <span
            className="h-1 flex-1 rounded-full"
            style={{
              background: theme.surfaceMuted,
              border: `1px solid ${theme.border}`,
            }}
          />
        </div>
        {/* Active checkmark */}
        {isActive && (
          <span
            className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full text-white"
            style={{ background: theme.primary }}
            aria-hidden="true"
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
        )}
      </div>
      {/* Label */}
      <div className="flex items-center justify-between gap-1 border-t border-[color:var(--color-border-soft)] px-2 py-1.5">
        <span
          className="truncate text-xs font-semibold leading-tight"
          style={{
            color: isActive ? theme.primary : 'var(--color-text)',
            fontFamily: 'inherit',
          }}
        >
          {theme.name}
        </span>
        {theme.isDark && (
          <span
            className="ml-auto flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-3xs font-bold text-white"
            aria-label="Tema oscuro"
            title="Tema oscuro"
          >
            ●
          </span>
        )}
      </div>
    </button>
  );
}
