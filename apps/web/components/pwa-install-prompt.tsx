'use client';

import { Button } from '@/shared/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Smartphone, X } from 'lucide-react';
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
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  useEffect(() => {
    if (!profile || isLoading || !deferredPrompt) return;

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
      setDeferredPrompt(null);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 animate-in slide-in-from-bottom-5">
      <div className="bg-background border shadow-lg rounded-xl p-4 flex items-start gap-4">
        <div className="bg-primary/10 p-2 rounded-lg text-primary">
          <Smartphone className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-sm">Instala TrainingView</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Añade la app a tu pantalla de inicio para acceder más rápido y recibir notificaciones de
            tus entrenamientos.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" eventId="app.pwa.install" onClick={handleInstall} className="w-full">
              Instalar App
            </Button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="text-muted-foreground hover:text-foreground shrink-0"
          aria-label="Cerrar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
