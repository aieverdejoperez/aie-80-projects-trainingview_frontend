'use client';

import { ROUTES } from '@/lib/routes/gen';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useEffect, useState } from 'react';

export type UserRoleContext = 'athlete' | 'coach' | 'org_admin';

interface RoleContextOption {
  id: UserRoleContext;
  label: string;
  sublabel?: string;
  iconName: string;
  href: string;
  color: string;
}

const ROLE_OPTIONS: RoleContextOption[] = [
  {
    id: 'athlete',
    label: 'Deportista',
    sublabel: 'Calendario personal y métricas',
    iconName: 'User',
    href: ROUTES.app.home(),
    color: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'coach',
    label: 'Entrenador',
    sublabel: 'Roster de deportistas y plantillas',
    iconName: 'Briefcase',
    href: ROUTES.app.home(),
    color: 'from-emerald-500 to-teal-600',
  },
];

const ACTIVE_ROLE_KEY = 'tv_active_role_context';

export function ContextSwitcher() {
  const router = useLocalizedRouter();
  const [activeRole, setActiveRole] = useState<UserRoleContext>('athlete');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(ACTIVE_ROLE_KEY) as UserRoleContext | null;
    if (saved && (saved === 'athlete' || saved === 'coach')) {
      setActiveRole(saved);
    }
  }, []);

  const handleRoleChange = (option: RoleContextOption) => {
    setActiveRole(option.id);
    localStorage.setItem(ACTIVE_ROLE_KEY, option.id);
    setIsOpen(false);
    router.push(option.href);
  };

  const selected = ROLE_OPTIONS.find((r) => r.id === activeRole);
  const currentOption = selected ?? ROLE_OPTIONS[0]!;

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 rounded-full border border-slate-700/60 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 shadow-sm backdrop-blur-md hover:border-emerald-500/50 hover:bg-slate-800/90 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span
          className={`h-2.5 w-2.5 rounded-full bg-gradient-to-r ${currentOption?.color ?? 'from-emerald-500 to-teal-500'} animate-pulse`}
        />
        <span className="font-semibold text-slate-100">{currentOption?.label ?? 'Atleta'}</span>
        <svg
          className={`ml-1 h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-emerald-400' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Overlay to close popover */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          <div className="absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-xl border border-slate-800 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-xl ring-1 ring-black/5 focus:outline-none">
            <div className="px-3 py-2 border-b border-slate-800/80">
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Cambiar Modo de Trabajo
              </p>
            </div>
            <div className="mt-1 space-y-1">
              {ROLE_OPTIONS.map((option) => {
                const isActive = option.id === activeRole;
                return (
                  <button
                    key={option.id}
                    onClick={() => handleRoleChange(option)}
                    className={`group flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-all duration-150 ${
                      isActive
                        ? 'bg-slate-800/90 text-white ring-1 ring-emerald-500/30'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r ${option.color} text-white shadow-sm`}
                    >
                      {option.id === 'coach' ? (
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      )}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{option.label}</span>
                        {isActive && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
                            Activo
                          </span>
                        )}
                      </div>
                      {option.sublabel && (
                        <p className="text-[11px] text-slate-400 group-hover:text-slate-300">
                          {option.sublabel}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
