'use client';

// El asistente de inicio, FUSIONADO con el botón de SIKU.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA: DOS BOTONES FLOTANTES, Y UNO MENTÍA
//
// Había DOS controles flotantes pegados en la misma esquina —la píldora negra «Empezar» y
// el botón redondo de SIKU— montados uno detrás de otro en `app-shell.tsx:101-102`. Dos
// botones flotantes compitiendo por el mismo rincón es lo primero que tapa el contenido en
// un móvil, y encima el de la izquierda se corría de sitio según SIKU estuviera activo o
// no (`isSikuActive ? 'right-[88px]' : 'right-4'`): saltaba solo.
//
// Y lo que enseñaba era FICCIÓN COMPLETA:
//   · Los cuatro pasos venían con `completed: true, true, true, false` ESCRITO A MANO. Te
//     decía «Crear una temporada ✓» tuvieras temporada o no.
//   · La barra ponía `width: '75%'` fijo. Siempre 75 %, para todo el mundo, para siempre.
//   · El badge decía «1» a pelo.
//   · «Saltar» lanzaba confeti y cerraba el panel. NO GUARDABA NADA: al recargar volvía.
//
// Todo el cableado real existía y no se usaba: `useOnboardingProgressQuery` da
// `currentStep`, `totalSteps`, `isCompleted` e `isSkipped`, y `useSkipOnboardingMutation`
// persiste el salto.
//
// ─────────────────────────────────────────────────────────────────────────────
// CÓMO QUEDA
//
// UN SOLO botón: el de SIKU, que ya estaba. El asistente pasa a ser una CHAPA sobre él —
// un contador de pasos que faltan— y su panel se abre desde ahí, encima del botón.
//
// Cuando no queda nada pendiente, la chapa y el panel DESAPARECEN. Un asistente de inicio
// que sigue ahí cuando ya has terminado es ruido permanente; el Figma lo trata igual.
//
// La animación entra por `motion-safe`: quien tenga el sistema en «reducir movimiento» no
// la ve, y no es un adorno opcional — un panel que aparece de golpe encima del pulgar en
// un móvil se lee como un error.

import { useEffect, useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { useNavLayoutStore } from '@/lib/nav/layout-store';
import { cn } from '@/shared/utils/cn';
import { useOnboardingProgressQuery, useSkipOnboardingMutation } from '../api/queries';

/**
 * Los pasos que el asistente enseña. El TEXTO vive aquí; el hecho de si están hechos NO:
 * sale de `currentStep` del backend, que es el único que lo sabe.
 *
 * Se numeran desde 1 para poder compararlos con `currentStep` sin traducir nada.
 */
const PASOS = [
  { n: 1, titulo: 'Crear una cuenta', detalle: 'Ya está: has entrado.' },
  {
    n: 2,
    titulo: 'Configurar tu perfil',
    detalle: 'Tu foto, tus datos y tus deportes.',
  },
  {
    n: 3,
    titulo: 'Crear una temporada',
    detalle: 'El ciclo donde vive tu plan.',
  },
  {
    n: 4,
    titulo: 'Crear tu primera sesión',
    detalle: 'Series, intervalos y carga.',
  },
] as const;

export function OnboardingQuickStart() {
  const [abierto, setAbierto] = useState(false);

  const hasSubNav = useNavLayoutStore((s) => s.hasSubNav);
  const setIsOnboardingActive = useNavLayoutStore((s) => s.setIsOnboardingActive);

  const progreso = useOnboardingProgressQuery();
  const saltar = useSkipOnboardingMutation({
    onSuccess: () => {
      setAbierto(false);
      progreso.refetch();
    },
  });

  const datos = progreso.data;
  const total = datos?.totalSteps && datos.totalSteps > 0 ? datos.totalSteps : PASOS.length;
  // `currentStep` es el paso EN CURSO, así que los hechos son los anteriores.
  const hechos = Math.min(Math.max((datos?.currentStep ?? 1) - 1, 0), total);
  const pendientes = Math.max(total - hechos, 0);
  const pct = total > 0 ? Math.round((hechos / total) * 100) : 0;

  // Terminado, saltado o todavía sin cargar ⇒ no se pinta NADA. Un asistente que sigue
  // ahí cuando ya has acabado es ruido permanente.
  const oculto = !datos || datos.isCompleted || datos.isSkipped || pendientes === 0;

  // LA LISTA SOLO SE PINTA SI CUADRA CON EL BACKEND.
  //
  // Los nombres de los pasos viven aquí (el backend manda numeros, no rotulos), asi que
  // si el `totalSteps` que llega NO coincide con los que se saben nombrar, ensenar los
  // cuatro como si fueran la lista entera es la misma clase de mentira que se acaba de
  // quitar: el panel decia «te quedan 6 pasos» y listaba 4. Cuando no cuadran, se ensena
  // el avance —que es dato— y se calla la lista, que no lo es.
  const listaCuadra = total === PASOS.length;

  useEffect(() => {
    setIsOnboardingActive(!oculto);
    return () => setIsOnboardingActive(false);
  }, [setIsOnboardingActive, oculto]);

  if (oculto) return null;

  return (
    <>
      {/* LA CHAPA, sobre el botón de SIKU. Ya no hay una segunda píldora flotante: este
          contador es todo lo que ocupa el asistente cuando está cerrado. */}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={`Te quedan ${pendientes} pasos para empezar`}
        aria-expanded={abierto}
        className={cn(
          'fixed z-[36] flex h-6 min-w-6 items-center justify-center rounded-full bg-[color:var(--color-primary)] px-1.5',
          'text-[11px] font-bold text-[color:var(--color-on-primary)] shadow-[var(--shadow-sm)]',
          'ring-2 ring-[color:var(--color-surface)] transition-transform',
          'motion-safe:hover:scale-110 motion-safe:active:scale-95',
          'right-[18px] sm:right-[26px]',
          hasSubNav
            ? 'bottom-[calc(150px+env(safe-area-inset-bottom))] md:bottom-[86px]'
            : 'bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-[86px]',
        )}
      >
        {pendientes}
      </button>

      {abierto ? (
        <section
          aria-label="Progreso de inicio"
          className={cn(
            'fixed right-4 z-[95] flex w-[min(360px,92vw)] flex-col overflow-hidden sm:right-6',
            'rounded-[var(--radius-xl)] border border-[color:var(--color-border)]',
            'bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]',
            // La animación: sube y aparece. `motion-safe` para que quien pida menos
            // movimiento no la sufra.
            'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200',
            hasSubNav
              ? 'bottom-[calc(186px+env(safe-area-inset-bottom))] md:bottom-[124px]'
              : 'bottom-[calc(132px+env(safe-area-inset-bottom))] md:bottom-[124px]',
          )}
        >
          <header className="flex items-center justify-between gap-3 bg-[color:var(--color-text-strong)] px-5 py-3.5 text-[color:var(--color-surface)]">
            <span className="text-sm font-semibold">
              {pendientes === 1 ? 'Te queda un paso' : `Te quedan ${pendientes} pasos`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => saltar.mutate()}
                disabled={saltar.isPending}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white/20 disabled:opacity-60"
              >
                {saltar.isPending ? 'Guardando…' : 'No me lo recuerdes'}
              </button>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar el asistente"
                className="rounded-full bg-white/10 p-1 transition-colors hover:bg-white/20"
              >
                <Icon name="x" size={15} />
              </button>
            </div>
          </header>

          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
                <div
                  className="h-full rounded-full bg-[color:var(--color-primary)] transition-[width] duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                {pct}%
              </span>
            </div>

            {listaCuadra ? (
              <ul className="flex flex-col gap-2">
                {PASOS.map((paso) => {
                  const hecho = paso.n <= hechos;
                  const enCurso = paso.n === hechos + 1;
                  return (
                    <li
                      key={paso.n}
                      className={cn(
                        'flex items-center gap-3 rounded-[var(--radius-lg)] p-2.5',
                        hecho && 'opacity-55',
                        enCurso && 'bg-[color:var(--color-primary-soft)]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                          hecho
                            ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
                            : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)]',
                        )}
                        aria-hidden="true"
                      >
                        {hecho ? <Icon name="check" size={13} /> : paso.n}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={cn('text-sm font-semibold', encursoTinta(enCurso))}>
                          {paso.titulo}
                        </span>
                        <span className="text-xs text-[color:var(--color-text-muted)]">
                          {paso.detalle}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              // El backend cuenta mas pasos de los que aqui se saben nombrar. Se dice, en
              // vez de ensenar una lista que no es la suya.
              <p className="text-sm leading-relaxed text-[color:var(--color-text-strong)]">
                Sigue por donde lo dejaste: vas por el paso {hechos + 1} de {total}.
              </p>
            )}

            {/* Se dice de dónde sale el número. Antes ponía 75 % pasara lo que pasara. */}
            <p className="text-[11px] leading-relaxed text-[color:var(--color-text-muted)]">
              {hechos} de {total} pasos completados. Se actualiza solo según vas avanzando.
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}

/**
 * Sobre el lima pálido del paso en curso la tinta va casi negra e INVARIANTE: los `-soft`
 * son iguales en los 19 temas y `--color-text-strong` se vuelve BLANCO en los cuatro
 * oscuros, que ahí daría texto invisible.
 */
function encursoTinta(enCurso: boolean): string {
  return enCurso ? 'text-[color:var(--color-on-primary)]' : 'text-[color:var(--color-text-strong)]';
}
