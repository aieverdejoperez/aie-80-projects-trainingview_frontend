// figma-frame: /season/[seasonSlug]/sessions/create/assistant (paso 2)
//
// Paso 2 del alta de sesión: describirle a SIKU qué se quiere entrenar. Va detrás del
// selector de deporte (paso 1, `session-assistant-view.tsx`) y recibe el deporte elegido
// para que la propuesta salga de esa disciplina y no de la nada.
//
// Escrito con el MISMO lenguaje visual que el paso 1: tokens del tema (`--color-*`), radio
// 10/14, tipografía display en los títulos y botones de 11 px de alto interior. Antes usaba
// utilidades sueltas de otro sistema (`bg-card/50`, `border-input`, `text-muted-foreground`)
// y quedaba de otra app.
//
// Dos reglas de color que aquí se incumplían y NO se pueden volver a incumplir:
//   · Nada de lima sobre lima: el bloque de SIKU iba en `bg-primary/10` con el icono en
//     `text-primary`, o sea verde sobre verde.
//   · El icono de SIKU va NEGRO sobre pastilla gris, nunca tintado ni en blanco. Y si el
//     fondo ya es gris, la pastilla va blanca con borde: gris sobre gris no se ve.
//   · Al ENFOCAR el cuadro de texto no se pinta NADA de lima. El lima es CTA, y un marco
//     verde alrededor del sitio donde escribes compite con el único botón verde de la
//     pantalla, que es el que genera. El foco lo marca el borde de la tarjeta, en gris.
//
// AJUSTES (duración e intención): son atajos de REDACCIÓN, no campos de un formulario.
// Pulsarlos añade la frase al final del texto y se puede borrar a mano. Están porque
// duración e intención son los dos datos que más se olvidan al dictar una sesión, y sin
// ellos SIKU deja la estructura a medias y hay que corregirla en el editor.

'use client';

import { cn } from '@/lib/utils/cn';
import { sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportGlyph } from '@/shared/ui';
import type { SportGlyphName } from '@/shared/ui';
import { ArrowLeft, CornerDownLeft, Sparkles } from 'lucide-react';
import React from 'react';
import { useGenerateSessionAssistantMutation } from '../api/queries';

import type { TopologicalZone } from '@/shared/athlete-profile/zone-mapping';

interface SessionAssistantPromptProps {
  seasonSlug: string;
  /** Deporte elegido en el paso 1, o `null` si se llegó aquí sin elegir. */
  sport: { code: string; name: string; glyph?: SportGlyphName } | null;
  topologicalBands?: TopologicalZone[];
  onBack: () => void;
  onGenerated: () => void;
  /**
   * TODO: Wire this from the active mesocycle state.
   * Distribución de carga (Neuromuscular, Cardiovascular, Metabólica) del mesociclo activo.
   */
  targetLoadDistribution?: { n: number; c: number; m: number };
}

/**
 * Atajos de redacción por disciplina. Son PLANTILLAS DE TEXTO para el prompt, no sesiones
 * ni datos del atleta: rellenan el cuadro para que nadie se quede mirando un campo vacío.
 *
 * Va indexado por el GLIFO del deporte, que es presentación del frontend, y el glifo se
 * resuelve con `sportGlyphForCode` del catálogo compartido. Ni una lista de códigos de
 * deporte escrita a mano: el vocabulario lo sirve el catálogo
 * (ADR `dato-real-en-cuanto-el-endpoint-existe`, lo vigila `npm run catalog:audit`).
 */
const PROMPT_PRESETS: Partial<Record<SportGlyphName, string[]>> = {
  swimming: [
    'Calentamiento 800 m, 12×100 progresivos y vuelta a la calma 200 m',
    'Serie de umbral: 5×400 a ritmo de 1000, descanso 30″',
    'Sesión técnica de 45 min con palas y pull, mucho drill',
  ],
  running: [
    'Rodaje suave de 1 h en zona 2',
    'Series 5×1000 m recuperando 1 min',
    'Fartlek de 40 min con cambios de 1 min fuerte / 2 min suave',
  ],
  cycling: [
    'Rodaje de base de 2 h en zona 2',
    'Intervalos de CP: 4×8 min al 100 % con 4 min de recuperación',
    'Fuerza en subida: 6×5 min a 60 rpm sentado',
  ],
  strength: [
    'Fuerza máxima de tren inferior, 45 min',
    'Core y estabilidad, 30 min sin material',
    'Circuito de potencia con pliometría, 40 min',
  ],
};

/** Duraciones típicas. Atajo de redacción, no un campo obligatorio. */
const DURACIONES = ['30 min', '45 min', '1 h', '1 h 30', '2 h'];

/** Intención de la sesión, en el vocabulario con el que un entrenador la dicta. */
const INTENCIONES = [
  'rodaje suave en zona 2',
  'series de umbral',
  'intervalos de VO2 max',
  'trabajo tecnico',
  'fuerza especifica',
  'recuperacion activa',
];

/**
 * Donde acaba SIKU. Esta escrito porque un asistente que no dice sus limites se los
 * inventa quien lo usa, y luego corrige a mano lo que creia que iba a salir hecho.
 */
const NO_HACE = [
  'Elegir el dia: eso lo programas tu',
  'Ajustar la carga al resto de tu semana',
  'Inventarse ritmos que no le hayas dado',
];

const GENERIC_PRESETS = [
  'Sesión suave de 45 min en zona 2',
  'Entrenamiento de series cortas de alta intensidad',
  'Sesión de recuperación activa de 30 min',
];

function presetsFor(sport: SessionAssistantPromptProps['sport']): string[] {
  const glyph = sport?.glyph ?? (sport ? sportGlyphForCode(sport.code) : undefined);
  return (glyph && PROMPT_PRESETS[glyph]) || GENERIC_PRESETS;
}

/** Lo que SIKU entiende del texto. Es ayuda de redacción, no promesa de resultado. */
const ENTIENDE = [
  'Duración o distancia total',
  'Series, repeticiones y descansos',
  'Zonas, ritmos objetivo o FC',
  'Material y estilo (palas, aletas, crol…)',
];

export function SessionAssistantPrompt({
  seasonSlug,
  sport,
  topologicalBands,
  onBack,
  onGenerated,
  targetLoadDistribution,
}: SessionAssistantPromptProps) {
  const [prompt, setPrompt] = React.useState('');
  const { mutate: generateSession, isPending: isGenerating } = useGenerateSessionAssistantMutation({
    onSuccess: onGenerated,
  });

  const canGenerate = Boolean(prompt.trim()) && !isGenerating;

  /** Anade un trozo al final sin pisar lo ya escrito. */
  const append = (fragment: string) => {
    setPrompt((current) => {
      const base = current.trimEnd();
      if (!base) return fragment.charAt(0).toUpperCase() + fragment.slice(1);
      return base.endsWith(',') || base.endsWith('.')
        ? `${base} ${fragment}`
        : `${base}, ${fragment}`;
    });
  };

  const handleGenerate = () => {
    if (!canGenerate) return;

    let finalPrompt = prompt;
    if (targetLoadDistribution) {
      finalPrompt = `${prompt}\n\nDirectiva SIKU: El mesociclo activo restringe la distribución de carga a: N: ${targetLoadDistribution.n}%, C: ${targetLoadDistribution.c}%, M: ${targetLoadDistribution.m}%. Si el usuario pide un entrenamiento que viole flagrantemente este presupuesto, adviértele educadamente antes de programarlo.`;
    }

    generateSession({
      prompt: finalPrompt,
      seasonSlug,
      targetLoadDistribution,
      topologicalBands,
    });
  };

  return (
    <div className="flex min-h-full w-full flex-col gap-6 px-9 py-5">
      {/* Cabecera: atrás · deporte elegido · qué se pide aquí */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          data-event-id="planning.session.assistant.back"
          onClick={onBack}
          aria-label="Volver a elegir deporte"
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          <ArrowLeft size={16} strokeWidth={2} />
        </button>

        {sport && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
            <SportGlyph
              name={sport.glyph}
              size={24}
              className="text-[color:var(--color-text-strong)]"
            />
          </span>
        )}

        <div className="flex flex-col gap-0.5">
          <h2 className="font-[family-name:var(--font-display)] text-[19px] font-semibold text-[color:var(--color-text-strong)]">
            {sport ? `¿Qué quieres entrenar en ${sport.name}?` : '¿Qué quieres entrenar?'}
          </h2>
          <p className="text-sm text-[color:var(--color-text-muted)]">
            Descríbelo con tus palabras. SIKU monta la estructura —bloques, series, descansos y
            zonas— y la abre en el editor para que la retoques.
          </p>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Redacción */}
        <div className="flex flex-col rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xs transition-colors focus-within:border-[color:var(--color-label)]">
          {/* Presentación de SIKU: pastilla GRIS con el glifo NEGRO sobre tarjeta blanca. */}
          <div className="flex items-start gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)]">
              <Sparkles
                size={16}
                strokeWidth={2}
                className="text-[color:var(--color-text-strong)]"
              />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-bold uppercase tracking-wide text-[color:var(--color-text-strong)]">
                SIKU
              </span>
              <p className="text-sm leading-relaxed text-[color:var(--color-text)]">
                Cuanto más concreto seas, menos tendrás que corregir después. Si algo no lo dices,
                no me lo invento: lo dejo vacío para que lo completes en el editor.
              </p>
            </div>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              // ⌘/Ctrl + Enter genera sin soltar el teclado.
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleGenerate();
            }}
            disabled={isGenerating}
            aria-label="Describe la sesión"
            placeholder={
              sport
                ? 'Ej: calentamiento de 800 m, la serie principal en zona 3 y vuelta a la calma'
                : 'Ej: rodaje suave de 45 min en zona 2 con cuatro progresivos al final'
            }
            className="min-h-[180px] w-full flex-1 resize-none bg-transparent px-4 py-3.5 text-sm leading-relaxed text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] disabled:opacity-60"
          />

          {/* Los dos datos que mas se olvidan al dictar una sesion. */}
          <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] px-4 py-3">
            <ChipRow
              label="Duracion"
              options={DURACIONES}
              disabled={isGenerating}
              onPick={(value) => append(`de ${value}`)}
            />
            <ChipRow
              label="Intencion"
              options={INTENCIONES}
              disabled={isGenerating}
              onPick={append}
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] px-4 py-3">
            <span className="flex items-center gap-2.5 text-2xs text-[color:var(--color-label)]">
              <span className="flex items-center gap-1.5">
                <CornerDownLeft size={12} strokeWidth={2} />
                Ctrl + Intro para generar
              </span>
              {prompt.trim() !== '' && (
                <span className="tabular-nums">{prompt.trim().length} caracteres</span>
              )}
            </span>
            <button
              type="button"
              data-event-id="planning.session.assistant.generate"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="flex items-center gap-2 rounded-[10px] bg-[color:var(--color-primary)] px-4 py-[11px] text-sm font-semibold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <Spinner size="sm" className="text-[color:var(--color-on-primary)]" />
                  Generando…
                </>
              ) : (
                <>
                  <Sparkles size={15} strokeWidth={2} />
                  Generar propuesta
                </>
              )}
            </button>
          </div>
        </div>

        {/* Ayuda: atajos de redacción del deporte elegido + qué entiende */}
        <div className="flex flex-col gap-3">
          <section className="flex flex-col gap-2 rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-2xs">
            <h3 className="font-[family-name:var(--font-body)] text-xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-label)]">
              Para empezar
            </h3>
            {presetsFor(sport).map((preset) => (
              <button
                key={preset}
                type="button"
                data-event-id="planning.session.assistant.suggestion"
                onClick={() => setPrompt(preset)}
                disabled={isGenerating}
                className={cn(
                  'rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-3 py-2.5 text-left text-xs leading-snug text-[color:var(--color-text-strong)]',
                  'transition-colors hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface-muted)] disabled:opacity-50',
                )}
              >
                {preset}
              </button>
            ))}
          </section>

          <section className="flex flex-col gap-2 rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-2xs">
            <h3 className="font-[family-name:var(--font-body)] text-xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-label)]">
              Qué entiende
            </h3>
            <ul className="flex flex-col gap-1.5">
              {ENTIENDE.map((linea) => (
                <li
                  key={linea}
                  className="flex items-start gap-2 text-xs leading-snug text-[color:var(--color-text-muted)]"
                >
                  <span
                    aria-hidden
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-[color:var(--color-label)]"
                  />
                  {linea}
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2 rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-2xs">
            <h3 className="font-[family-name:var(--font-body)] text-xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-label)]">
              Que no hace
            </h3>
            <ul className="flex flex-col gap-1.5">
              {NO_HACE.map((linea) => (
                <li
                  key={linea}
                  className="flex items-start gap-2 text-xs leading-snug text-[color:var(--color-text-muted)]"
                >
                  <span
                    aria-hidden
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-[color:var(--color-label)]"
                  />
                  {linea}
                </li>
              ))}
            </ul>
            <p className="pt-1 text-2xs leading-snug text-[color:var(--color-label)]">
              La propuesta se abre en el editor: nada entra en el calendario hasta que tu lo
              programes.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Fila de atajos de redaccion. Chapas neutras: no son estado, son botones de texto. */
function ChipRow({
  label,
  options,
  disabled,
  onPick,
}: {
  label: string;
  options: string[];
  disabled: boolean;
  onPick: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </span>
      {options.map((value) => (
        <button
          key={value}
          type="button"
          data-event-id="planning.session.assistant.suggestion"
          onClick={() => onPick(value)}
          disabled={disabled}
          className="rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-50"
        >
          {value}
        </button>
      ))}
    </div>
  );
}
