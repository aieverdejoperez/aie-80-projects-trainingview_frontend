'use client';

import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, Heading, Icon, Spinner, Text } from '@/shared/ui';
import { useRouter } from 'next/navigation';
import React from 'react';
import { useGenerateSessionAssistantMutation } from '../api/queries';

interface SessionAssistantContainerProps {
  seasonSlug: string;
}

// Pantalla provisional para el flujo de creación de sesiones con Asistente SIKU
export function SessionAssistantContainer({ seasonSlug }: SessionAssistantContainerProps) {
  const router = useRouter();
  const [prompt, setPrompt] = React.useState('');
  const { mutate: generateSession, isPending: isGenerating } = useGenerateSessionAssistantMutation({
    onSuccess: () => {
      // Cuando el backend devuelva el id de la sesión generada, navegar al editor
      // con ese id. De momento se vuelve al listado de sesiones de la temporada.
      router.push(withSeasonSlug(ROUTES.app.season.bySeason.sessions(), seasonSlug));
    },
    onError: () => {
      // Handle error visually if needed
    },
  });

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    generateSession({ prompt, seasonSlug });
  };

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col gap-6 p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Encabezado */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          eventId="planning.session.assistant.back"
          onClick={() => router.back()}
          className="shrink-0"
        >
          <Icon name="arrow-left" className="h-5 w-5" />
        </Button>
        <div>
          <Heading level={3} className="flex items-center gap-2">
            Asistente SIKU <Icon name="sparkles" className="h-5 w-5 text-primary" />
          </Heading>
          <Text tone="muted">
            Describe qué tipo de sesión quieres hacer y SIKU generará la estructura por ti.
          </Text>
        </div>
      </div>

      {/* Main Layout: Chat / Configuración a la izquierda, Preview a la derecha (si lo hubiera) */}
      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Panel de Prompt */}
        <Card className="flex flex-col border-border/50 bg-card/50 p-6 shadow-sm backdrop-blur-sm lg:col-span-2">
          <div className="flex-1 space-y-4">
            <div className="flex items-start gap-3 rounded-lg bg-primary/10 p-4">
              <Icon name="bot" className="mt-1 h-5 w-5 text-primary shrink-0" />
              <Text size="sm">
                ¡Hola! Soy tu asistente SIKU. ¿Qué objetivo tenemos hoy? Por ejemplo: "Quiero una
                sesión de series de carrera suave de 45 minutos con intervalos cortos de alta
                intensidad".
              </Text>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 relative">
            <textarea
              className="min-h-[120px] w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="Ej: Sesión de rodaje suave 10km..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isGenerating}
            />
            <div className="flex justify-end">
              <Button
                eventId="planning.session.assistant.generate"
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="gap-2 transition-all"
              >
                {isGenerating ? (
                  <>
                    <Spinner size="sm" className="text-primary-foreground" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Icon name="sparkles" className="h-4 w-4" />
                    Generar Propuesta
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>

        {/* Panel Lateral: Opciones rápidas o filtros */}
        <div className="flex flex-col gap-4">
          <Card className="p-4 shadow-sm">
            <Heading level={5} className="mb-3">
              Sugerencias rápidas
            </Heading>
            <div className="flex flex-col gap-2">
              <Button
                eventId="planning.session.assistant.suggestion"
                variant="secondary"
                size="sm"
                className="justify-start text-left font-normal"
                onClick={() => setPrompt('Tirada larga de 1h30m zona 2')}
              >
                🏃‍♂️ Tirada larga (Z2)
              </Button>
              <Button
                eventId="planning.session.assistant.suggestion"
                variant="secondary"
                size="sm"
                className="justify-start text-left font-normal"
                onClick={() => setPrompt('Series 5x1000m recuperando 1 min')}
              >
                ⚡ Series 1000m
              </Button>
              <Button
                eventId="planning.session.assistant.suggestion"
                variant="secondary"
                size="sm"
                className="justify-start text-left font-normal"
                onClick={() => setPrompt('Activación muscular y rodaje suave 30 min')}
              >
                🧘 Activación suave
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
