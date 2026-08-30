// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import { useState } from 'react';
import type { HomeViewProps } from '../home-view-props';
import { Card } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Agenda del día ───────────────────────────────────────────────────────

// ─── Onboarding Checklist ──────────────────────────────────────────────────

/**
 * Qué pasos del alta puede dar por hechos el propio inicio.
 *
 * De los cuatro, DOS tienen señal en el DTO y dos no:
 *   · «Conecta tus dispositivos» → `devices`, si alguno está `connected`.
 *   · «Encuentra a tu entrenador» → `coach`, que llega o no llega.
 *   · «Configura tu perfil» y «Explora SIKU» no tienen ningún campo del que salir, así que
 *     NO se marcan. Se dejan sin casilla en vez de pintarlos como pendientes: decir que
 *     tienes algo a medias cuando nadie lo ha mirado es peor que no decir nada.
 */
function pasosYaHechos(dashboard: HomeViewProps['dashboard']): Set<string> {
  const hechos = new Set<string>();
  if (dashboard?.devices?.some((d) => d.connected)) hechos.add('dispositivos');
  if (dashboard?.coach) hechos.add('entrenador');
  return hechos;
}

/**
 * LOS PRIMEROS PASOS, y sólo mientras sean primeros.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ESTA TARJETA NO SABÍA NADA DE QUIEN LA MIRA
 *
 * `completedSteps` era un `useState` que arrancaba vacío y no se rellenaba nunca de ningún
 * dato: decía «0/4 completados» a alguien con el Garmin conectado y un entrenador asignado,
 * y no desaparecía jamás. Un estado que nadie actualiza, ocupando el PRIMER bloque del
 * inicio y empujando la sesión de hoy hacia abajo.
 *
 * Y no está en el nodo (`19681:28040`): su columna izquierda empieza por «Sesión de hoy».
 * No se borra —alguien que acaba de registrarse sí necesita estos pasos— pero se comporta
 * como lo que es: se marca con lo que el inicio ya sabe, se pinta DESPUÉS de la sesión de
 * hoy, y desaparece cuando ya no tiene nada que proponer.
 */
export function OnboardingCard({
  isAthlete,
  dashboard,
}: { isAthlete?: boolean; dashboard?: HomeViewProps['dashboard'] }) {
  const [expandedStep, setExpandedStep] = useState<number>(0);
  const yaHechos = pasosYaHechos(dashboard);

  const toggleStep = (index: number) => {
    setExpandedStep((prev) => (prev === index ? -1 : index));
  };

  const steps = isAthlete
    ? [
        {
          title: 'Configura tu perfil de deportista',
          description: 'Añade una foto, tus marcas y una biografía para que te conozcan mejor.',
          actionLabel: 'Completar perfil',
          href: ROUTES.app.settings.profile(),
        },
        {
          clave: 'dispositivos',
          title: 'Conecta tus dispositivos',
          description:
            'Sincroniza tus cuentas de Garmin, Strava o Wahoo para importar entrenamientos automáticamente.',
          actionLabel: 'Conectar aplicaciones',
          href: ROUTES.app.settings.integrations(),
        },
        {
          clave: 'entrenador',
          title: 'Encuentra a tu entrenador',
          description:
            'Únete a un equipo o busca un entrenador para empezar a recibir tu planificación.',
          actionLabel: 'Buscar entrenador',
          href: ROUTES.app.relationships(),
        },
        {
          title: 'Explora SIKU, tu asistente IA',
          description:
            'Interactúa con SIKU en el calendario. Pídele que analice datos, ajuste planificaciones o sugiera entrenamientos.',
          actionLabel: 'Abrir calendario',
          href: ROUTES.app.season.programming(),
        },
      ]
    : [
        {
          title: 'Configura tu perfil de entrenador',
          description:
            'Añade una foto, tu especialidad y una biografía para que tus deportistas te conozcan mejor.',
          actionLabel: 'Completar perfil',
          href: ROUTES.app.settings.profile(),
        },
        {
          title: 'Invita a tus primeros deportistas',
          description:
            'Gestiona los entrenamientos de tus deportistas invitándolos a unirse a tu equipo en TrainingView.',
          actionLabel: 'Invitar deportistas',
          href: ROUTES.app.athletes(),
        },
        {
          clave: 'dispositivos',
          title: 'Conecta tus dispositivos',
          description:
            'Sincroniza tus cuentas de Garmin, Strava o Wahoo para importar entrenamientos automáticamente.',
          actionLabel: 'Conectar aplicaciones',
          href: ROUTES.app.settings.integrations(),
        },
        {
          title: 'Crea tu primera plantilla',
          description:
            'Ahorra tiempo guardando tus entrenamientos más frecuentes en la biblioteca de sesiones.',
          actionLabel: 'Ir a biblioteca',
          href: ROUTES.app.season.library(),
        },
        {
          title: 'Explora SIKU, tu asistente IA',
          description:
            'Interactúa con SIKU en el calendario. Pídele que analice datos, ajuste planificaciones o sugiera entrenamientos.',
          actionLabel: 'Abrir calendario',
          href: ROUTES.app.season.programming(),
        },
      ];

  // CUÁNTOS DE LOS MEDIBLES ESTÁN HECHOS. Los otros dos no entran en la cuenta: un
  // «1/4» que nunca puede llegar a 4 es una barra que no se termina nunca.
  const clavesMedibles = steps
    .map((x) => ('clave' in x ? (x.clave as string) : null))
    .filter((x): x is string => x !== null);
  const medibles = clavesMedibles.length;
  const hechos = clavesMedibles.filter((c) => yaHechos.has(c)).length;

  // Y SI YA NO QUEDA NADA QUE PROPONER, NO SE PINTA. El nodo del inicio no tiene esta
  // tarjeta: su columna izquierda empieza por la sesión de hoy. Tenerla ahí para siempre,
  // diciendo «0/4» a quien ya conectó el reloj, es lo que la hacía estorbar.
  if (medibles > 0 && hechos === medibles) return null;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-2">
        <Text as="h2" size="base" weight="bold" tone="strong" family="display">
          Primeros pasos
        </Text>
        <div className="flex items-center gap-2 bg-[color:var(--color-surface-muted)] px-3 py-1 rounded-full border border-[color:var(--color-border)] shadow-sm">
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)] animate-pulse" />
          <Text as="span" size="xs" weight="medium" tone="strong">
            {hechos}/{medibles} completados
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {steps.map((step, idx) => {
          const isExpanded = expandedStep === idx;
          // Hecho, pendiente, o SIN SABER. Lo tercero no es lo mismo que lo segundo: de
          // «Configura tu perfil» y «Explora SIKU» no hay ningún campo del que salir.
          const medible = 'clave' in step && typeof step.clave === 'string';
          const isCompleted = medible && yaHechos.has(step.clave as string);

          return (
            <div
              key={idx}
              className={cn(
                'flex flex-col rounded-xl transition-all duration-200 overflow-hidden border',
                isExpanded
                  ? 'bg-[color:var(--color-surface)] border-[color:var(--color-border)] shadow-sm'
                  : 'bg-[color:var(--color-surface-muted)] border-transparent hover:bg-[color:var(--color-surface-inset)]',
              )}
            >
              <button
                type="button"
                onClick={() => toggleStep(idx)}
                className="flex items-center gap-3 w-full p-3.5 text-left focus:outline-none"
              >
                <Icon
                  name="chevron"
                  size={14}
                  className={cn(
                    'shrink-0 text-[color:var(--color-label)] transition-transform duration-200',
                    isExpanded ? 'rotate-90' : '',
                  )}
                />

                <div
                  className={cn(
                    'flex shrink-0 items-center justify-center size-5 rounded-full border transition-colors',
                    isCompleted
                      ? 'bg-[color:var(--color-primary)] border-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
                      : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-surface)]',
                  )}
                  // SIN `onClick`. Era una casilla que se marcaba con el ratón y no
                  // guardaba nada: al recargar volvía a cero. Un interruptor que no apaga
                  // nada. Ahora refleja el dato y no se pulsa.
                  aria-hidden="true"
                >
                  {isCompleted && <Icon name="check" size={12} />}
                </div>

                <Text
                  as="span"
                  size="sm"
                  weight={isExpanded ? 'bold' : 'medium'}
                  tone="strong"
                  className={cn(
                    'flex-1 transition-all',
                    isCompleted && 'line-through text-[color:var(--color-label)]',
                  )}
                >
                  {step.title}
                </Text>
              </button>

              {isExpanded && (
                <div className="flex flex-col gap-4 px-3.5 pb-4 pl-[48px] animate-in slide-in-from-top-2 fade-in duration-200">
                  <Text
                    as="p"
                    size="sm"
                    className="text-[color:var(--color-label)] leading-relaxed"
                  >
                    {step.description}
                  </Text>
                  <Link
                    href={step.href}
                    className="self-start px-4 py-2 bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] rounded-[var(--radius-lg)] text-xs font-bold transition-transform hover:scale-[1.02] active:scale-95 shadow-md shadow-[color:var(--color-primary)]/20"
                  >
                    {step.actionLabel}
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
