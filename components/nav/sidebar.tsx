'use client';

import { Icon, type IconName } from '@/components/ui/icon';
import type { UserProfile } from '@/features/account/api/contracts';
import type { AuthCurrentUser } from '@/features/auth/api/contracts';
import { Link } from '@/lib/i18n/link';
import {
  NAV,
  NAV_ICON_COLORS,
  type NavItem,
  type NavLeaf,
  type NavSection,
} from '@/lib/nav/config';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

interface SidebarProps {
  authUser: AuthCurrentUser | null;
  profile: UserProfile | null;
  onOpenAvMenu: (anchor: HTMLElement) => void;
}

const COLLAPSE_KEY = 'tv_sidebar_collapsed';

export function Sidebar({ authUser, profile, onOpenAvMenu }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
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

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(COLLAPSE_KEY);
      if (stored === 'true') setCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const initial = useMemo(() => {
    const out: string[] = [];
    for (const sec of NAV) {
      for (const it of sec.items) {
        if (it.children && it.children.some((c) => pathname.startsWith(c.route))) out.push(it.id);
      }
    }
    if (out.length === 0 && pathname.endsWith(ROUTES.app.home())) out.push('planning');
    return out;
  }, [pathname]);

  const [expanded, setExpanded] = useState<string[]>(initial);

  useEffect(() => {
    for (const sec of NAV) {
      for (const it of sec.items) {
        if (it.children && it.children.some((c) => pathname.startsWith(c.route))) {
          setExpanded((e) => (e.includes(it.id) ? e : [...e, it.id]));
        }
      }
    }
  }, [pathname]);

  return (
    <aside
      className={cn(
        'sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-[color:var(--color-border)] bg-[color:var(--color-surface)] pb-3 pt-4 transition-[width] duration-250 ease-out',
        collapsed ? 'w-[68px] px-2' : 'w-60 px-3',
      )}
      aria-label="Navegación principal"
      data-component-id="CMP-R06-NAV-Sidebar"
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? 'Expandir panel' : 'Colapsar panel'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expandir panel' : 'Colapsar panel'}
        className="absolute -right-3 top-7 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] shadow-[var(--shadow-md)] transition-all duration-150 hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary)] hover:text-white hover:shadow-[var(--shadow-cta)]"
        data-component-id="CMP-R06-NAV-CollapseToggle"
      >
        <Icon
          name="chevron"
          size={12}
          strokeWidth={2.5}
          className={cn('transition-transform duration-200', collapsed ? '' : 'rotate-180')}
        />
      </button>

      <div
        className={cn(
          'mb-2 flex items-center pb-3',
          collapsed ? 'justify-center px-0' : 'gap-2 px-1',
        )}
      >
        <div
          className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[9px] text-[12px] font-extrabold tracking-tight text-white shadow-[var(--shadow-md)]"
          style={{
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
          }}
        >
          <span className="relative z-10">TV</span>
          <span
            className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full opacity-90 blur-[2px]"
            style={{ background: 'var(--color-accent)' }}
            aria-hidden="true"
          />
        </div>
        {!collapsed && (
          <div
            className="font-[family-name:var(--font-display)] text-[14.5px] font-bold leading-none tracking-[-0.025em] text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            TRAININGVIEW
          </div>
        )}
      </div>

      <nav className={cn('-mx-1 flex-1 overflow-y-auto', collapsed ? 'px-0' : 'px-1')}>
        {NAV.map((sec) => (
          <div key={sec.section}>
            <SectionHeader section={sec} collapsed={collapsed} />
            {sec.items.map((it) => (
              <NavItemRow
                key={it.id}
                item={it}
                pathname={pathname}
                expanded={expanded.includes(it.id)}
                collapsed={collapsed}
                onToggle={() =>
                  setExpanded((e) =>
                    e.includes(it.id) ? e.filter((x) => x !== it.id) : [...e, it.id],
                  )
                }
                onNavigate={(route) => router.push(route)}
              />
            ))}
          </div>
        ))}
      </nav>

      <div
        className={cn(
          'mt-2.5 border-t border-[color:var(--color-border)] pt-2.5',
          collapsed && 'flex justify-center',
        )}
      >
        <button
          type="button"
          ref={avRef}
          onClick={() => avRef.current && onOpenAvMenu(avRef.current)}
          title={displayName}
          className={cn(
            'group flex items-center rounded-xl text-left transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)]',
            collapsed ? 'p-1' : 'w-full gap-2.5 p-1.5',
          )}
          data-component-id="CMP-R06-NAV-UserTrigger"
        >
          <div
            className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full text-[13px] font-bold text-white shadow-[var(--shadow-md)] ring-2 ring-[color:var(--color-surface)]"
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
              <span className="relative z-10">{initials}</span>
            )}
            <span
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[color:var(--color-accent)] ring-2 ring-[color:var(--color-surface)]"
              aria-hidden="true"
            />
          </div>
          {!collapsed && (
            <>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="truncate text-[13.5px] font-semibold text-[color:var(--color-text)]">
                  {displayName}
                </div>
                <div className="truncate font-mono text-[10.5px] tracking-[0.04em] text-[color:var(--color-text-faint)]">
                  {email}
                </div>
              </div>
              <Icon
                name="more"
                size={16}
                className="text-[color:var(--color-text-faint)] transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

const SECTION_BAR: Record<NavSection['color'], string> = {
  primary: 'var(--color-primary)',
  training: 'var(--color-accent)',
  bussines: 'var(--color-bussines)',
};

function SectionHeader({ section, collapsed }: { section: NavSection; collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="flex justify-center pb-1.5 pt-4" aria-hidden="true">
        <span
          className="h-[2px] w-6 rounded-full"
          style={{ background: SECTION_BAR[section.color], opacity: 0.45 }}
        />
        <span className="sr-only">{section.section}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 px-2.5 pb-1.5 pt-4">
      <span
        className="h-[10px] w-[3px] shrink-0 rounded-full"
        style={{ background: SECTION_BAR[section.color] }}
        aria-hidden="true"
      />
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[rgb(110,120,134)]">
        {section.section}
      </span>
    </div>
  );
}

interface NavItemRowProps {
  item: NavItem;
  pathname: string;
  expanded: boolean;
  collapsed: boolean;
  onToggle: () => void;
  onNavigate: (route: string) => void;
}

function NavItemRow({
  item,
  pathname,
  expanded,
  collapsed,
  onToggle,
  onNavigate,
}: NavItemRowProps) {
  const isActive = pathname === item.route;
  const hasChildren = !!item.children?.length;
  const childActive = hasChildren && !!item.children?.some((c) => pathname.startsWith(c.route));
  const tint = NAV_ICON_COLORS[item.id] ?? 'var(--color-primary)';
  const headerActive = (isActive && !hasChildren) || childActive;

  function handleClick() {
    if (collapsed) {
      if (hasChildren) onNavigate(item.children![0]!.route);
      else onNavigate(item.route);
      return;
    }
    if (hasChildren) {
      onToggle();
      if (!expanded && !childActive) onNavigate(item.children![0]!.route);
      return;
    }
    onNavigate(item.route);
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'group relative mb-0.5 flex w-full items-center rounded-lg text-left transition-all duration-150',
          collapsed ? 'justify-center px-1.5 py-2' : 'gap-2.5 px-2.5 py-2',
          headerActive
            ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
            : 'hover:bg-[color:var(--color-surface-muted)] active:scale-[0.99]',
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-expanded={hasChildren && !collapsed ? expanded : undefined}
        title={collapsed ? item.label : undefined}
        data-component-id={`CMP-R06-NAV-Item-${item.id}`}
      >
        {headerActive && !collapsed && (
          <span
            className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[color:var(--color-primary)]"
            aria-hidden="true"
          />
        )}
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-150',
            headerActive ? 'shadow-[var(--shadow-md)]' : 'group-hover:scale-[1.05]',
          )}
          style={{ background: `${tint}14`, color: tint }}
        >
          <Icon name={item.icon as IconName} size={15} strokeWidth={2} />
        </span>
        {!collapsed && (
          <>
            <span
              className={cn(
                'flex-1 truncate text-[13px] tracking-[-0.005em] transition-colors',
                headerActive
                  ? 'font-semibold text-[color:var(--color-primary)]'
                  : 'font-medium text-[color:var(--color-text)]',
              )}
            >
              {item.label}
            </span>
            {item.badge && <NavBadge badge={item.badge} />}
            {hasChildren && (
              <Icon
                name="chevron"
                size={14}
                strokeWidth={2.25}
                className={cn(
                  'text-[color:var(--color-text-faint)] transition-transform duration-200',
                  expanded ? 'rotate-90' : '',
                )}
              />
            )}
          </>
        )}
        {collapsed && headerActive && (
          <span
            className="absolute right-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-l-full bg-[color:var(--color-primary)]"
            aria-hidden="true"
          />
        )}
      </button>

      {hasChildren && !collapsed && (
        <div
          className={cn(
            'overflow-hidden transition-[max-height] duration-250 ease-out',
            expanded ? 'max-h-[600px]' : 'max-h-0',
          )}
        >
          <div className="relative flex gap-2 py-1 pl-5">
            <span
              className="absolute bottom-1 left-[22px] top-1 w-[2px] rounded-full bg-gradient-to-b from-[color:var(--color-primary)]/30 via-[color:var(--color-accent)]/40 to-[color:var(--color-primary)]/20"
              aria-hidden="true"
            />
            <ul className="ml-2.5 flex flex-1 flex-col gap-0.5">
              {item.children!.map((child) => (
                <SubNavItem
                  key={child.id}
                  leaf={child}
                  pathname={pathname}
                  onNavigate={onNavigate}
                  parentTint={tint}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function SubNavItem({
  leaf,
  pathname,
  onNavigate,
  parentTint,
}: {
  leaf: NavLeaf;
  pathname: string;
  onNavigate: (route: string) => void;
  parentTint: string;
}) {
  const active = pathname === leaf.route;
  const tint = NAV_ICON_COLORS[leaf.id] ?? parentTint;
  return (
    <li>
      <Link
        href={leaf.route}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(leaf.route);
        }}
        className={cn(
          'group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] transition-colors duration-150',
          active
            ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] font-semibold text-[color:var(--color-primary)]'
            : 'hover:bg-[color:var(--color-surface-muted)]',
        )}
        aria-current={active ? 'page' : undefined}
        data-component-id={`CMP-R06-NAV-SubItem-${leaf.id}`}
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] transition-transform duration-150 group-hover:scale-[1.06]"
          style={{ background: `${tint}14`, color: tint }}
        >
          <Icon name={leaf.icon as IconName} size={12} strokeWidth={2} />
        </span>
        <span className="flex-1 truncate text-[color:var(--color-text)]">{leaf.label}</span>
        {leaf.soon && (
          <span className="rounded-full bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[color:var(--color-text-muted)]">
            PRÓX
          </span>
        )}
      </Link>
    </li>
  );
}

function NavBadge({ badge }: { badge: string | { text: string; kind?: string } }) {
  if (typeof badge === 'string') {
    return (
      <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-[10px] font-bold leading-none text-white shadow-[0_1px_3px_rgba(220,38,38,0.4)]">
        {badge}
      </span>
    );
  }
  const isPro = badge.kind === 'pro';
  const isSoft = badge.kind === 'soft';
  const styles = isPro
    ? 'bg-gradient-to-r from-[var(--color-warn)] to-[var(--color-warn)] text-white shadow-[0_1px_3px_rgba(245,158,11,0.4)]'
    : isSoft
      ? 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]'
      : 'bg-[var(--color-danger)] text-white';
  return (
    <span
      className={cn(
        'rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-bold leading-none tracking-wider',
        styles,
      )}
    >
      {badge.text}
    </span>
  );
}
