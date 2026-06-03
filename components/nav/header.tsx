'use client';

import { ThemePicker } from '@/components/nav/theme-picker';
import { Icon } from '@/components/ui/icon';
import type { UserProfile } from '@/features/account/api/contracts';
import type { AuthCurrentUser } from '@/features/auth/api/contracts';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useRef } from 'react';

interface HeaderProps {
  authUser: AuthCurrentUser | null;
  profile: UserProfile | null;
  crumb: string;
  title: string;
  onOpenSearch: () => void;
  onOpenNotif: () => void;
  onOpenAvMenu: (anchor: HTMLElement) => void;
}

// CMP-R06-NAV-Header â€” global header with breadcrumb, search trigger, actions.

export function Header({
  authUser,
  profile,
  crumb: _crumb,
  title,
  onOpenSearch,
  onOpenNotif,
  onOpenAvMenu,
}: HeaderProps) {
  const router = useLocalizedRouter();
  const avRef = useRef<HTMLButtonElement>(null);
  const displayName =
    authUser?.username?.trim() ||
    authUser?.email?.trim() ||
    authUser?.display_name?.trim() ||
    'Usuario';
  const email = authUser?.email ?? '';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    displayName.slice(0, 2).toUpperCase() ||
    'TV';

  return (
    <header
      role="banner"
      className="sticky top-0 z-10 flex h-[56px] items-center gap-5 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6"
      data-component-id="CMP-R06-NAV-Header"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1
          className="whitespace-nowrap font-[family-name:var(--font-display)] text-[18px] font-bold leading-[22px] tracking-[-0.02em] text-[color:var(--color-text-strong)]"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          {title}
        </h1>
      </div>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Buscar (Cmd+K)"
        className="group mx-auto flex h-11 max-w-[440px] flex-1 cursor-pointer items-center gap-2.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] pl-4 pr-1.5 transition-all duration-150 hover:border-[color:var(--color-primary)]/40 hover:bg-[color:var(--color-surface)]"
        data-component-id="CMP-R06-HEADER-SearchTrigger"
      >
        <Icon
          name="search"
          size={16}
          className="text-[color:var(--color-text-muted)] transition-colors group-hover:text-[color:var(--color-primary)]"
        />
        <span className="flex-1 text-left text-[13.5px] text-[color:var(--color-text-faint)]">
          Buscar sesiones, atletas, rutas, eventosâ€¦
        </span>
        <span
          className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-[color:var(--color-surface)] px-2 ring-1 ring-[color:var(--color-border)]"
          aria-hidden="true"
        >
          <kbd className="inline-flex h-3.5 w-3.5 items-center justify-center font-mono text-[12px] font-semibold leading-none text-[color:var(--color-text-muted)]">
            âŒ˜
          </kbd>
          <span className="h-3 w-px bg-[color:var(--color-border)]" />
          <kbd className="inline-flex h-3.5 w-3.5 items-center justify-center font-mono text-[11px] font-semibold leading-none text-[color:var(--color-text-muted)]">
            K
          </kbd>
        </span>
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.push(ROUTES.app.messages())}
          aria-label="Mensajes"
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] transition hover:bg-[color:var(--color-border-soft)]"
          data-component-id="CMP-R06-HEADER-Messages"
        >
          <Icon name="message" size={16} />
          <span className="absolute right-2.5 top-2.5 h-[9px] w-[9px] rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-danger)]" />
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
          <span className="absolute right-2.5 top-2.5 h-[9px] w-[9px] rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-danger)]" />
        </button>

        <button
          ref={avRef}
          type="button"
          onClick={() => avRef.current && onOpenAvMenu(avRef.current)}
          aria-label="Menú de usuario"
          className="flex min-h-10 items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 pr-3 text-left transition hover:bg-[color:var(--color-surface)]"
          data-component-id="CMP-R06-HEADER-UserTrigger"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-[12px] font-bold text-white shadow-[0_0_0_1px_var(--color-border)]"
            style={{
              background:
                'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
            }}
          >
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initials
            )}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
              {displayName}
            </span>
            <span className="truncate text-[11px] text-[color:var(--color-text-faint)]">
              {email}
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
