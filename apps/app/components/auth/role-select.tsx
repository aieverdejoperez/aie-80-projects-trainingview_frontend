'use client';

import type { UserRole } from '@/features/auth/api/contracts';
import { useRegisterStore } from '@/lib/auth/register-store';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Briefcase, Building2, User } from 'lucide-react';

// CMP-R01.C06-AUTH-RoleSelect — three cards (atleta / coach / org).

type RoleCard = {
  role: UserRole;
  title: string;
  description: string;
  icon: typeof User;
};

const ROLES: RoleCard[] = [
  {
    role: 'atleta',
    title: 'Atleta',
    description: 'Entrenar, registrar sesiones y analizar progreso.',
    icon: User,
  },
  {
    role: 'coach',
    title: 'Entrenador',
    description: 'Planificar, asignar entrenamientos y gestionar atletas.',
    icon: Briefcase,
  },
  {
    role: 'org_admin',
    title: 'Organización',
    description: 'Club, federación o empresa con múltiples usuarios.',
    icon: Building2,
  },
];

export function RoleSelect() {
  const router = useLocalizedRouter();
  const { role, setRole } = useRegisterStore();

  function choose(next: UserRole) {
    setRole(next);
    router.push(ROUTES.auth.signUp());
  }

  return (
    <div className="flex flex-col gap-3" data-component-id="CMP-R01.C06-AUTH-RoleSelect">
      {ROLES.map((card) => {
        const active = role === card.role;
        const Icon = card.icon;
        return (
          <button
            key={card.role}
            type="button"
            onClick={() => choose(card.role)}
            className={cn(
              'flex items-start gap-3 rounded-xl border bg-[color:var(--color-surface)] p-4 text-left transition',
              'hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)]',
              active
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
                : 'border-[color:var(--color-border)]',
            )}
            data-component-id={`CMP-R01.C06-AUTH-RoleCard-${card.role}`}
          >
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                active
                  ? 'bg-[color:var(--color-primary)] text-[var(--color-text-strong)]'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
              )}
            >
              <Icon size={18} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-md font-semibold text-[color:var(--color-text-strong)]">
                {card.title}
              </span>
              <span className="text-xs leading-normal text-[color:var(--color-text-muted)]">
                {card.description}
              </span>
            </span>
          </button>
        );
      })}

      <p className="mt-2 text-center text-sm text-[color:var(--color-text-muted)]">
        ¿Ya tienes cuenta?{' '}
        <Link
          href={ROUTES.auth.login()}
          className="font-semibold text-[color:var(--color-text-strong)]"
        >
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
