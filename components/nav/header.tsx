'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Icon } from '@/components/ui/icon';
import { ThemePicker } from '@/components/nav/theme-picker';

interface HeaderProps {
  crumb: string;
  title: string;
  onOpenSearch: () => void;
  onOpenNotif: () => void;
  onOpenAvMenu: (anchor: HTMLElement) => void;
}

// CMP-R06-NAV-Header — global header with breadcrumb, search trigger, actions.

export function Header({ crumb, title, onOpenSearch, onOpenNotif, onOpenAvMenu }: HeaderProps) {
  const router = useRouter();
  const avRef = useRef<HTMLButtonElement>(null);

  return (
    <header
      role="banner"
      className="sticky top-0 z-10 flex h-[72px] items-center gap-5 border-b border-[color:var(--color-border-soft)] bg-white px-6"
      data-component-id="CMP-R06-NAV-Header"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="text-[11px] text-[color:var(--color-text-faint)]">{crumb}</div>
        <h1
          className="whitespace-nowrap font-[family-name:var(--font-display)] text-[28px] font-normal leading-[30px] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          {title}
        </h1>
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Buscar (Cmd+K)"
        className="mx-auto flex h-11 max-w-[520px] flex-1 cursor-pointer items-center gap-2.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 pr-2 transition hover:border-[rgb(200,206,218)]"
        data-component-id="CMP-R06-HEADER-SearchTrigger"
      >
        <Icon name="search" size={16} />
        <span className="flex-1 text-left text-[14px] text-[color:var(--color-text-faint)]">
          Buscar sesiones, atletas, rutas, eventos…
        </span>
        <span className="rounded border border-[color:var(--color-border)] bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-[color:var(--color-text-muted)]">
          ⌘K
        </span>
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.push('/mensajes')}
          aria-label="Mensajes"
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
          data-component-id="CMP-R06-HEADER-Messages"
        >
          <Icon name="message" size={16} />
          <span className="absolute right-2.5 top-2.5 h-[9px] w-[9px] rounded-full border-2 border-white bg-[color:var(--color-danger)]" />
        </button>

        <button
          type="button"
          aria-label="Idioma"
          className="flex h-10 items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3.5 text-[13px] font-medium text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
          data-component-id="CMP-R06-HEADER-LangPicker"
        >
          <Icon name="globe" size={14} />
          <span>ES</span>
          <Icon name="chevron" size={10} className="rotate-90" />
        </button>

        <ThemePicker />

        <button
          type="button"
          onClick={onOpenNotif}
          aria-label="Notificaciones"
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
          data-component-id="CMP-R06-HEADER-Notifications"
        >
          <Icon name="bell" size={16} />
          <span className="absolute right-2.5 top-2.5 h-[9px] w-[9px] rounded-full border-2 border-white bg-[color:var(--color-danger)]" />
        </button>

        <button
          ref={avRef}
          type="button"
          onClick={() => avRef.current && onOpenAvMenu(avRef.current)}
          aria-label="Menú de usuario"
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[13px] font-bold text-white shadow-[0_0_0_1px_var(--color-border)]"
          data-component-id="CMP-R06-HEADER-UserTrigger"
        >
          MV
        </button>
      </div>
    </header>
  );
}
