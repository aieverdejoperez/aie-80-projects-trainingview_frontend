'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';
import { NAV, NAV_ICON_COLORS, type NavItem, type NavLeaf, type NavSection } from '@/lib/nav/config';
import { cn } from '@/lib/utils/cn';

interface SidebarProps {
  onOpenAvMenu: (anchor: HTMLElement) => void;
}

// CMP-R06-NAV-Sidebar — full navigation migrated from the static bundle.

export function Sidebar({ onOpenAvMenu }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const initial = useMemo(() => {
    const out: string[] = [];
    for (const sec of NAV) {
      for (const it of sec.items) {
        if (it.children && it.children.some((c) => pathname.startsWith(c.route))) out.push(it.id);
      }
    }
    if (out.length === 0 && pathname === '/inicio') out.push('planning');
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

  const toggle = (id: string) =>
    setExpanded((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  const avRef = useRef<HTMLButtonElement>(null);

  return (
    <aside
      className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-[color:var(--color-border)] bg-white p-3"
      aria-label="Navegación principal"
      data-component-id="CMP-R06-NAV-Sidebar"
    >
      <div className="flex items-center gap-2.5 px-1 pb-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[14px] font-bold text-white">
          TV
        </div>
        <div className="flex flex-col gap-0.5">
          <div
            className="font-[family-name:var(--font-display)] text-[18px] leading-none text-[color:var(--color-text-strong)]"
            style={{ textTransform: 'var(--display-transform)' as 'none' }}
          >
            TRAININGVIEW
          </div>
          <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Entrenamiento Deportivo
          </div>
        </div>
      </div>

      <nav className="-mx-1 flex-1 overflow-y-auto px-1">
        {NAV.map((sec) => (
          <div key={sec.section}>
            <SectionHeader section={sec} />
            {sec.items.map((it) => (
              <NavItemRow
                key={it.id}
                item={it}
                section={sec}
                pathname={pathname}
                expanded={expanded.includes(it.id)}
                onToggle={() => toggle(it.id)}
                onNavigate={(r) => router.push(r)}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-2.5 border-t border-[color:var(--color-border)] pt-2.5">
        <button
          type="button"
          ref={avRef}
          onClick={() => avRef.current && onOpenAvMenu(avRef.current)}
          className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left transition hover:bg-[color:var(--color-surface-muted)]"
          data-component-id="CMP-R06-NAV-UserTrigger"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[14px] font-bold text-white">
            MV
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="truncate text-[13.5px] font-semibold text-[color:var(--color-text)]">
              Martí Verdejo
            </div>
            <div className="font-mono text-[11px] tracking-[0.02em] text-[color:var(--color-text-faint)]">
              Plan Gratuito
            </div>
          </div>
          <Icon name="more" size={16} className="text-[color:var(--color-text-faint)]" />
        </button>
      </div>
    </aside>
  );
}

function SectionHeader({ section }: { section: NavSection }) {
  const barColor =
    section.color === 'primary'
      ? 'var(--color-primary)'
      : section.color === 'training'
        ? 'var(--color-training)'
        : 'var(--color-bussines)';
  return (
    <div className="flex items-center gap-[7px] px-2.5 pb-1.5 pt-3.5">
      <span
        className="h-2.5 w-[3px] shrink-0 rounded-[2px]"
        style={{ background: barColor }}
        aria-hidden="true"
      />
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[rgb(110,120,134)]">
        {section.section}
      </span>
    </div>
  );
}

interface NavItemRowProps {
  item: NavItem;
  section: NavSection;
  pathname: string;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: (route: string) => void;
}

function NavItemRow({ item, section: _section, pathname, expanded, onToggle, onNavigate }: NavItemRowProps) {
  const isActive = pathname === item.route;
  const hasChildren = !!item.children?.length;
  const childActive = hasChildren && !!item.children?.some((c) => pathname.startsWith(c.route));
  const tint = NAV_ICON_COLORS[item.id] ?? 'rgb(56,89,247)';
  const headerActive = (isActive && !hasChildren) || childActive;

  function handleClick() {
    if (hasChildren) {
      onToggle();
      if (!expanded && !childActive) onNavigate(item.children![0]!.route);
    } else {
      onNavigate(item.route);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition',
          headerActive
            ? 'bg-[rgb(234,239,253)]'
            : 'hover:bg-[color:var(--color-surface-muted)]',
        )}
        aria-current={isActive ? 'page' : undefined}
        aria-expanded={hasChildren ? expanded : undefined}
        data-component-id={`CMP-R06-NAV-Item-${item.id}`}
      >
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
          style={{ background: `${tint}1A`, color: tint }}
        >
          <Icon name={item.icon as IconName} size={14} />
        </span>
        <span
          className={cn(
            'flex-1 text-[13px] font-medium tracking-[-0.005em] text-[color:var(--color-text)]',
            headerActive && 'font-bold text-[color:var(--color-primary)]',
          )}
        >
          {item.label}
        </span>
        {item.badge && <NavBadge badge={item.badge} />}
        {hasChildren && (
          <Icon
            name="chevron"
            size={10}
            className={cn(
              'text-[color:var(--color-text-faint)] transition-transform',
              expanded ? 'rotate-90' : '',
            )}
          />
        )}
      </button>

      {hasChildren && (
        <div
          className={cn(
            'overflow-hidden transition-[max-height] duration-200 ease-out',
            expanded ? 'max-h-[600px]' : 'max-h-0',
          )}
        >
          <div className="relative flex gap-2 py-1.5 pl-5">
            <span
              className="absolute bottom-1.5 left-[22px] top-1 w-[2px] rounded-[2px]"
              style={{ background: 'var(--color-primary)' }}
              aria-hidden="true"
            />
            <ul className="ml-2.5 flex flex-1 flex-col gap-0.5">
              {item.children!.map((child) => (
                <SubNavItem key={child.id} leaf={child} pathname={pathname} onNavigate={onNavigate} parentTint={tint} />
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
          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition',
          active
            ? 'bg-[rgb(234,239,253)] font-bold text-[color:var(--color-primary)]'
            : 'hover:bg-[color:var(--color-surface-muted)]',
        )}
        aria-current={active ? 'page' : undefined}
        data-component-id={`CMP-R06-NAV-SubItem-${leaf.id}`}
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded"
          style={{ background: `${tint}1A`, color: tint }}
        >
          <Icon name={leaf.icon as IconName} size={13} />
        </span>
        <span className="flex-1 text-[color:var(--color-text)]">{leaf.label}</span>
        {leaf.soon && (
          <span className="rounded-[10px] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-[10px] font-bold text-[color:var(--color-text-muted)]">
            Próx.
          </span>
        )}
      </Link>
    </li>
  );
}

function NavBadge({ badge }: { badge: string | { text: string; kind?: string } }) {
  if (typeof badge === 'string') {
    return (
      <span className="rounded-[10px] bg-[color:var(--color-danger)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
        {badge}
      </span>
    );
  }
  const bg =
    badge.kind === 'pro'
      ? 'bg-[color:var(--color-warn)]'
      : badge.kind === 'soft'
        ? 'bg-[color:var(--color-surface-muted)]'
        : 'bg-[color:var(--color-danger)]';
  const fg = badge.kind === 'soft' ? 'text-[color:var(--color-text-muted)]' : 'text-white';
  return (
    <span className={cn('rounded-[10px] px-1.5 py-0.5 text-[10px] font-bold leading-none', bg, fg)}>
      {badge.text}
    </span>
  );
}
