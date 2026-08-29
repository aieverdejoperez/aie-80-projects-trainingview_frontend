'use client';

import { useNavLayoutStore } from '@/lib/nav/layout-store';
import { initDeviceTracker, markInstallationEvent } from '@/lib/telemetry/device-tracker';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
  ME_PROFILE_QUERY_KEY,
  useMarkPwaInstallPromptMutation,
  useMeProfileQuery,
} from '@/features/account/api/queries/use-me-profile-query';

const MAX_PROMPTS = 3;
const PROMPT_INTERVAL_DAYS = 7;

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

export function PwaInstallPrompt() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useMeProfileQuery();
  const { mutate: markPrompt } = useMarkPwaInstallPromptMutation();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    initDeviceTracker();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  useEffect(() => {
    if (isLoading || !profile || !deferredPrompt) return;

    // Check prompt constraints
    const count = profile.pwa_install_prompt_count || 0;
    const lastPromptDate = profile.last_pwa_install_prompt_at
      ? new Date(profile.last_pwa_install_prompt_at)
      : null;

    if (count >= MAX_PROMPTS) return;

    if (lastPromptDate) {
      const daysSinceLastPrompt = (Date.now() - lastPromptDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLastPrompt < PROMPT_INTERVAL_DAYS) return;
    }

    // All conditions met, show prompt
    setIsVisible(true);
  }, [profile, isLoading, deferredPrompt]);

  const handleDismiss = () => {
    setIsVisible(false);
    markPrompt(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ME_PROFILE_QUERY_KEY });
      },
    });
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    setIsVisible(false);
    markPrompt(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ME_PROFILE_QUERY_KEY });
      },
    });

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      markInstallationEvent('pwa_prompt');
      setDeferredPrompt(null);
    }
  };

  const hasSubNav = useNavLayoutStore((s) => s.hasSubNav);
  const isSikuActive = useNavLayoutStore((s) => s.isSikuActive);
  const isOnboardingActive = useNavLayoutStore((s) => s.isOnboardingActive);
  const setIsPwaPromptOpen = useNavLayoutStore((s) => s.setIsPwaPromptOpen);

  const hasFloatingActions = isSikuActive || isOnboardingActive;

  useEffect(() => {
    setIsPwaPromptOpen(isVisible);
    return () => setIsPwaPromptOpen(false);
  }, [isVisible, setIsPwaPromptOpen]);

  if (!isVisible) return null;

  return (
    <div
      className={cn(
        'fixed left-4 right-4 md:bottom-6 md:left-6 md:right-auto md:w-[380px] z-[95] animate-in fade-in slide-in-from-bottom-5 duration-200',
        hasFloatingActions
          ? hasSubNav
            ? 'bottom-[calc(192px+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(138px+env(safe-area-inset-bottom))]'
          : hasSubNav
            ? 'bottom-[calc(126px+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(72px+env(safe-area-inset-bottom))]',
      )}
    >
      <div className="relative rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4">
        {/* App icon badge */}
        <div className="h-11 w-11 rounded-xl bg-white border border-[var(--color-border)] flex items-center justify-center shadow-sm shrink-0 overflow-hidden p-1.5">
          <img
            src="/trainingview-logo.svg"
            alt="TrainingView"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pr-4">
          <h3 className="font-bold text-[14px] leading-tight text-[var(--color-text-strong)] font-[family-name:var(--font-display)]">
            Instala TrainingView
          </h3>
          <p className="text-[12.5px] leading-relaxed text-[var(--color-text-muted)] mt-1 font-[family-name:var(--font-body)]">
            Añade la app a tu pantalla de inicio para acceder más rápido y recibir notificaciones de
            tus entrenamientos.
          </p>

          {/* Action buttons */}
          <div className="flex items-center gap-2 mt-3.5">
            <Button
              size="sm"
              eventId="app.pwa.install"
              onClick={handleInstall}
              className="!bg-[var(--color-text-strong)] !text-[var(--color-surface)] hover:opacity-90 active:scale-[0.98] font-bold text-[12px] px-4 rounded-xl !normal-case tracking-normal"
            >
              Instalar App
            </Button>
            <Button
              size="sm"
              variant="ghost"
              eventId="app.pwa.dismiss"
              onClick={handleDismiss}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] hover:bg-[var(--color-surface-muted)] font-medium text-[12px] px-3 rounded-xl !normal-case tracking-normal"
            >
              Ahora no
            </Button>
          </div>
        </div>

        {/* Close X */}
        <Button
          size="sm"
          variant="ghost"
          eventId="app.pwa.close"
          onClick={handleDismiss}
          className="absolute top-2.5 right-2.5 h-7 w-7 p-0 text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] rounded-lg"
          aria-label="Cerrar"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
