'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { useAuthStore } from '@/lib/auth/store';
import { cn } from '@/lib/utils/cn';

// CMP-R06-FLOAT-AvatarMenu — profile dropdown with settings + logout.

interface AvatarMenuProps {
  anchor: HTMLElement | null;
  onClose: () => void;
}

export function AvatarMenu({ anchor, onClose }: AvatarMenuProps) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const isSidebar = anchor.dataset.origin === 'sidebar';
    setPos(
      isSidebar
        ? { top: rect.top - 8, left: rect.right + 8 }
        : { top: rect.bottom + 8, left: rect.right - 260 },
    );
  }, [anchor]);

  useEffect(() => {
    if (!anchor) return;
    function onDoc(e: MouseEvent) {
      const target = e.target as Node | null;
      if (
        target &&
        !menuRef.current?.contains(target) &&
        !anchor?.contains(target)
      ) {
        onClose();
      }
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [anchor, onClose]);

  function go(route: string) {
    router.push(route);
    onClose();
  }

  function handleLogout() {
    logout();
    onClose();
    // Use server-side /logout route to guarantee cookie is cleared before
    // the Landing renders (client-side cookie clear can race with middleware).
    window.location.href = '/logout';
  }

  if (!anchor) return null;

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-label="Menú de usuario"
      className={cn(
        'fixed z-[120] w-[260px] overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xl',
      )}
      style={{ top: pos.top, left: pos.left }}
      data-component-id="CMP-R06-FLOAT-AvatarMenu"
    >
      <div className="flex items-center gap-3 border-b border-[color:var(--color-border)] p-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-[15px] font-bold text-white">
          MV
        </div>
        <div className="flex flex-col gap-0.5">
          <div className="text-[14px] font-semibold">Martí Verdejo</div>
          <div className="text-[12px] text-[color:var(--color-text-faint)]">
            marti@trainingview.dev
          </div>
        </div>
      </div>
      <ul className="p-1.5">
        <MenuRow icon="profile" label="Ver mi perfil" onClick={() => go('/perfil/marti-verdejo')} />
        <MenuRow icon="cog" label="Configuración" onClick={() => go('/settings/perfil')} />
        <MenuRow icon="switch" label="Cambiar contexto" onClick={() => go('/settings/suscripcion')} />
        <MenuRow icon="help" label="Centro de ayuda" onClick={() => go('/soporte')} />
        <li aria-hidden="true" className="mx-1.5 my-1.5 h-px bg-[color:var(--color-border)]" />
        <MenuRow icon="logout" label="Cerrar sesión" onClick={handleLogout} danger />
      </ul>
    </div>
  );
}

function MenuRow({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] transition',
          danger
            ? 'text-[color:var(--color-danger)] hover:bg-[rgb(255,235,235)]'
            : 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
        )}
      >
        <Icon name={icon} size={15} />
        <span>{label}</span>
      </button>
    </li>
  );
}
