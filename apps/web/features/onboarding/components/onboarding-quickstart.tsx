'use client';

import { Icon } from '@/components/ui/icon';
import { useNavLayoutStore } from '@/lib/nav/layout-store';
import { cn } from '@/shared/utils/cn';
import confetti from 'canvas-confetti';
import { Calendar, Check, ChevronRight, PlaySquare, User, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

export function OnboardingQuickStart() {
  const [open, setOpen] = useState(false);

  const hasSubNav = useNavLayoutStore((s) => s.hasSubNav);
  const isSikuActive = useNavLayoutStore((s) => s.isSikuActive);
  const setIsOnboardingActive = useNavLayoutStore((s) => s.setIsOnboardingActive);

  useEffect(() => {
    setIsOnboardingActive(true);
    return () => setIsOnboardingActive(false);
  }, [setIsOnboardingActive]);

  const steps = [
    {
      id: 'account',
      title: 'Crear una cuenta',
      description: 'Mantén todo seguro y organizado',
      icon: User,
      completed: true,
    },
    {
      id: 'profile',
      title: 'Configurar tu perfil',
      description: 'Sube tu foto y añade tus datos',
      icon: User,
      completed: true,
    },
    {
      id: 'season',
      title: 'Crear una temporada',
      description: 'Planifica tu primer ciclo de entrenamiento',
      icon: Calendar,
      completed: true,
    },
    {
      id: 'session',
      title: 'Crear tu primera sesión',
      description: 'Añade series, intervalos y carga',
      icon: PlaySquare,
      completed: false,
    },
  ];

  return (
    <>
      {/* Botón flotante al lado de Siku */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir asistente de inicio"
        className={cn(
          'fixed z-[35] md:bottom-6 flex h-11 items-center gap-2 rounded-full bg-[color:var(--color-text-strong)] px-4 text-[color:var(--color-surface)] shadow-[var(--shadow-cta)] transition-all hover:scale-105 active:scale-95',
          hasSubNav
            ? 'bottom-[calc(114px+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(60px+env(safe-area-inset-bottom))]',
          isSikuActive ? 'right-[88px] sm:right-28' : 'right-4 sm:right-6',
        )}
      >
        <Zap className="h-4 w-4 fill-current" />
        <span className="text-sm font-semibold tracking-wide">Empezar</span>

        {/* Badge */}
        <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[10px] font-bold text-[color:var(--color-on-primary)] shadow-sm ring-2 ring-[color:var(--color-surface)]">
          1
        </div>
      </button>

      {/* Panel / Popover */}
      {open && (
        <section
          aria-label="Progreso de inicio"
          className={cn(
            'fixed right-4 sm:right-6 md:bottom-24 z-[95] flex w-[min(380px,92vw)] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]',
            hasSubNav
              ? 'bottom-[calc(192px+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(138px+env(safe-area-inset-bottom))]',
          )}
        >
          {/* Header oscurecido como en la imagen */}
          <header className="flex items-center justify-between bg-[color:var(--color-text-strong)] px-5 py-4 text-[color:var(--color-surface)]">
            <span className="font-semibold">¡A un paso de empezar!</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  confetti({
                    particleCount: 100,
                    spread: 70,
                    origin: { x: 0.85, y: 0.8 },
                    zIndex: 90,
                  });
                  setOpen(false);
                }}
                className="text-xs font-medium bg-white/10 hover:bg-white/20 transition-colors px-3 py-1.5 rounded-full"
              >
                Saltar
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar asistente"
                className="rounded-full bg-white/10 p-1 transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="flex flex-col p-5">
            {/* Barra de progreso */}
            <div className="mb-6 flex items-center gap-3">
              <Icon name="sparkles" size={20} className="text-[var(--color-text-strong)]" />
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
                <div
                  className="h-full rounded-full bg-[color:var(--color-primary)] transition-all duration-500"
                  style={{ width: '75%' }}
                />
              </div>
              <span className="text-sm font-medium text-[color:var(--color-text-strong)]">75%</span>
            </div>

            {/* Lista de pasos */}
            <ul className="flex flex-col gap-4">
              {steps.map((step) => (
                <li
                  key={step.id}
                  className={`flex items-center gap-4 rounded-xl p-3 transition-colors ${
                    step.completed
                      ? 'opacity-60'
                      : 'cursor-pointer bg-[color:var(--color-surface-muted)] hover:bg-[color:var(--color-border-soft)]'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm">
                    <step.icon className="h-4 w-4" />
                  </div>

                  <div className="flex flex-1 flex-col">
                    <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                      {step.title}
                    </span>
                    <span className="text-xs text-[color:var(--color-text-muted)]">
                      {step.description}
                    </span>
                  </div>

                  {step.completed ? (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </div>
                  ) : (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] transition-transform hover:scale-110">
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
