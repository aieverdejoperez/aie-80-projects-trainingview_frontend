'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCreatePlanningTemplateMutation } from '@/features/planning/library';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useSubject } from '@/lib/coaching/use-subject';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
// BOTON DEL SISTEMA, NO EL LEGACY. `components/ui/button` no declara `eventId`, asi que
// guardar el plan, deshacer, rehacer y exportar —las acciones mas caras de la
// herramienta— no dejaban rastro en ningun sitio. Y el legacy monta `rounded-lg` en vez
// de la capsula del sistema, asi que la barra del editor se veia de otro producto.
import { AutoSkeleton, Button, Icon } from '@/shared/ui';
import { HTTPError } from 'ky';
import {
  Check,
  ChevronDown,
  FileText,
  Pencil,
  Redo,
  Save,
  Settings,
  Share2,
  Undo,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlanningCreatorSchema } from '../api/contracts/planning-creator.contract';
import {
  useActivatePlanMutation,
  useCreatePlanMutation,
  usePlanDetailQuery,
  usePlanVersionsQuery,
  useUpdatePlanMutation,
} from '../api/queries';
import { summarizePlanningChanges } from '../lib/planning-changes';
import { withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason } from '../season-store';
import { usePlanningCreatorStore } from '../store';
import { usePlanningPersistence } from '../use-planning-persistence';
import { useUnsavedNavigationGuard } from '../use-unsaved-navigation-guard';
import { CannotSaveModal } from './cannot-save-modal';
import { PlanningChartFrame } from './planning-chart-frame';
import { PlanningEditor } from './planning-editor';
import { ReorderablePanel, usePanelOrder } from './reorderable-panel';
import { SaveTemplateModal } from './save-template-modal';
import { SeasonRoadmap } from './season-roadmap';
import { UnsavedChangesModal } from './unsaved-changes-modal';
import { VolumeTimeSheet } from './volume-time-sheet';

import { MicroDayBoard } from './micro-day-board';

type PanelId = 'roadmap' | 'chart' | 'editor' | 'sheet' | 'microcycles';
const DEFAULT_PANEL_ORDER: ReadonlyArray<PanelId> = [
  'roadmap',
  'editor',
  'chart',
  'sheet',
  'microcycles',
];

export interface SeasonsCreatorViewProps {
  /**
   * Id del usuario dueño de la temporada. Llega por props desde la capa de
   * composición (`components/seasons/`) porque resolverlo aquí obligaría a
   * importar `features/auth` desde `features/planning`, que es la violación B1
   * de límites entre features.
   */
  userId: string | null;
}

/**
 * Puerta del SUJETO (`lib/coaching/subject.ts`).
 *
 * El board se monta sólo si hay un plan que enseñar. Con un grupo seleccionado no lo
 * hay —la agregación de N planificaciones no existe ni en el backend ni aquí— y dejarlo
 * montar significaría enseñar el árbol del entrenador con el nombre del grupo en el
 * carril: el peor de los estados posibles, porque es indistinguible del correcto.
 *
 * La separación en dos componentes es lo que permite cortar sin llamar a los hooks del
 * board de forma condicional.
 */
export function SeasonsCreatorView({ userId }: SeasonsCreatorViewProps) {
  const subject = useSubject();
  if (subject.kind === 'group') return <GroupSubjectNotice screen="El plan de temporada" />;
  return <SeasonsCreatorBoard userId={userId} />;
}

function SeasonsCreatorBoard({ userId }: SeasonsCreatorViewProps) {
  const subject = useSubject();
  const planning = usePlanningCreatorStore((s) => s.active);
  const renamePlanning = usePlanningCreatorStore((s) => s.renamePlanning);
  const setRange = usePlanningCreatorStore((s) => s.setRange);
  const past = usePlanningCreatorStore((s) => s.past);
  const future = usePlanningCreatorStore((s) => s.future);
  const isDirty = usePlanningCreatorStore((s) => s.isDirty);
  // La entrada MÁS ANTIGUA del historial es el estado del que se partió: el último
  // guardado. Comparar contra ella es lo que permite decir QUÉ se va a perder, en vez de
  // un «tienes cambios» a secas.
  const lastSaved = usePlanningCreatorStore((s) => s.past[0] ?? null);
  const undo = usePlanningCreatorStore((s) => s.undo);
  const redo = usePlanningCreatorStore((s) => s.redo);
  const persistence = usePlanningPersistence();
  const createTemplate = useCreatePlanningTemplateMutation();

  const activeSeason = useActiveSeason(userId);
  const router = useRouter();
  const params = useParams();
  const seasonSlug = typeof params.seasonSlug === 'string' ? params.seasonSlug : '';
  const urlPlanId = typeof params.planId === 'string' ? params.planId : '';
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  /** Resultado de guardar como plantilla. Se pinta en la franja de estado, no en un alert. */
  const [templateFeedback, setTemplateFeedback] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  /** Abierto el diálogo que pide el nombre de la plantilla. */
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const saveAsTemplate = (name: string) => {
    if (!planning.id) return;
    createTemplate.mutate(
      { planificationId: planning.id, name },
      {
        // Ni éxito ni error usan `window.alert`: un cuadro del sistema que hay que
        // cerrar para seguir, encima de una pantalla que ya tiene su propia franja de
        // estado. El aviso se pinta AHÍ y se va solo.
        onSuccess: () => {
          setTemplateModalOpen(false);
          setSaveMenuOpen(false);
          setTemplateFeedback({ kind: 'ok', text: 'Plantilla guardada' });
        },
        onError: (err) => {
          // El diálogo se QUEDA abierto: el nombre que acaba de escribir sigue ahí para
          // reintentar. Cerrarlo obligaría a escribirlo otra vez por un fallo de red.
          setTemplateFeedback({
            kind: 'error',
            text: `No se pudo guardar la plantilla: ${err instanceof Error ? err.message : String(err)}`,
          });
        },
      },
    );
  };

  const hydratePlanning = usePlanningCreatorStore((s) => s.hydratePlanning);

  // 1. Consulta directa del plan específico por id en la URL (si viene en la ruta /plan/[planId])
  //    El sujeto viaja con ella: un deep-link a una versión concreta mirando a un atleta
  //    tiene que resolver la versión DE ESE atleta, y la clave de caché tiene que
  //    distinguirlas o al cambiar de atleta se sirve el árbol del anterior.
  const planDetailQuery = usePlanDetailQuery(urlPlanId, subject);

  // 2. Obtener planificaciones (versiones) de la temporada activa, del sujeto que se mira
  const versionsQuery = usePlanVersionsQuery(activeSeason.id, subject);
  const versionsData = versionsQuery.data;
  const plannings = versionsData?.plannings || [];

  const activePlan = plannings.find((p) => p.is_active);

  // Sincronizar el árbol si la consulta directa del plan por URL resuelve
  useEffect(() => {
    if (planDetailQuery.data) {
      try {
        hydratePlanning(PlanningCreatorSchema.parse(planDetailQuery.data));
      } catch (err) {
        console.error('[SeasonsCreator] Error hidratando plan desde URL:', err);
      }
    }
  }, [planDetailQuery.data, hydratePlanning]);

  // Sincronizar el árbol de la versión activa si no hay planId en la URL
  useEffect(() => {
    if (!urlPlanId && activePlan) {
      const storeState = usePlanningCreatorStore.getState();
      if (storeState.active.id !== activePlan.id || storeState.active.name !== activePlan.name) {
        storeState.setActivePlanning({
          id: activePlan.id,
          name: activePlan.name,
        });
      }
    }
  }, [urlPlanId, activePlan]);

  // Redirigir a la URL canónica del plan tras éxito
  const navigateToPlan = (planId: string) => {
    if (!seasonSlug) return;
    const base = withSeasonSlug(ROUTES.app.season.bySeason.plan.byId(), seasonSlug);
    const destination = base.replace('[planId]', planId);
    router.push(destination);
  };

  // Elementos del selector: fallback al activo si la query aún no ha resuelto
  // No sale el nombre de la temporada mezclado en el selector de planificaciones
  const selectorItems =
    plannings.length > 0
      ? plannings.map((p) => ({
          id: p.id,
          name: p.name === activeSeason.name ? 'Planificación principal' : p.name,
        }))
      : [
          {
            id: planning.id,
            name: planning.name === activeSeason.name ? 'Planificación principal' : planning.name,
          },
        ];

  const activePlanningName =
    planning.name === activeSeason.name ? 'Planificación principal' : planning.name;

  // Mutación para renombrar un plan. PATCH parcial: solo viaja `{name}` — el
  // servidor conserva el resto (antes se mandaba el plan entero y, en un plan
  // no activo, `macrocycles: []` machacaba su árbol).
  const updatePlanMutation = useUpdatePlanMutation({
    seasonId: activeSeason.id,
  });
  const onRenamePlan = (planId: string, nextName: string) => {
    updatePlanMutation.mutate({ planId, body: { name: nextName } });
    renamePlanning(planId, nextName);
  };

  // Mutación para activar un plan
  const activatePlanMutation = useActivatePlanMutation({
    seasonId: activeSeason.id,
    onSuccess: (activated) => {
      usePlanningCreatorStore.getState().setActivePlanning({
        id: activated.id,
        name: activated.name,
      });
      navigateToPlan(activated.id);
    },
  });
  // Cambiar de plan con cambios sin guardar los perdía SIN AVISAR: el `beforeunload` del
  // navegador sólo salta al cerrar la pestaña, no al navegar dentro de la aplicación. Ahora
  // se para, se enseña QUÉ se va a perder y se decide.
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  /**
   * Pantalla a la que el usuario intentó irse teniendo cambios sin guardar. El guard ya ha
   * cancelado esa navegación; aquí se guarda el destino para poder retomarlo cuando decida.
   */
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const onSelectPlan = (planId: string) => {
    if (planId === planning.id) return;
    if (isDirty) {
      setPendingPlanId(planId);
      return;
    }
    activatePlanMutation.mutate(planId);
  };

  // Mutación para crear un plan nuevo
  const createPlanMutation = useCreatePlanMutation({
    seasonId: activeSeason.id,
    onSuccess: (created) => {
      usePlanningCreatorStore.getState().setActivePlanning({
        id: created.id,
        name: created.name,
      });
      navigateToPlan(created.id);
    },
  });
  const onNewPlan = () => {
    if (!activeSeason.id) return;
    const nextIdx = plannings.length + 1;
    createPlanMutation.mutate({
      name: `Planificación v${nextIdx}`,
    });
  };

  const [hasTimedOut, setHasTimedOut] = useState(false);
  const isQueryLoading =
    (Boolean(urlPlanId) && planDetailQuery.isLoading) ||
    (Boolean(activeSeason.id) && versionsQuery.isLoading);

  // Timeout de seguridad: si tras 10s sigue en loading o sin planificaciones, romper el spining
  useEffect(() => {
    if (!activeSeason.id && !urlPlanId) return;
    if (isQueryLoading || (plannings.length === 0 && createPlanMutation.isPending)) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
        console.error('[SeasonsCreator] Timeout de carga de planificaciones', {
          seasonId: activeSeason.id,
          urlPlanId,
          isQueryLoading,
          planningsLength: plannings.length,
          isPending: createPlanMutation.isPending,
        });
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [isQueryLoading, plannings.length, createPlanMutation.isPending, activeSeason.id, urlPlanId]);

  useEffect(() => {
    if (
      activeSeason.id &&
      !isQueryLoading &&
      !versionsQuery.isError &&
      plannings.length === 0 &&
      !createPlanMutation.isPending &&
      !createPlanMutation.isError
    ) {
      onNewPlan();
    }
  }, [
    activeSeason.id,
    isQueryLoading,
    versionsQuery.isError,
    plannings.length,
    createPlanMutation.isError,
    createPlanMutation.isPending,
  ]);

  // Irse a OTRA PANTALLA con cambios sin guardar. `beforeunload`, de aquí abajo, sólo
  // cubre cerrar o recargar la pestaña; pulsar «Calendario» o «Personal» no recarga nada,
  // así que el navegador nunca preguntaba y el trabajo se perdía en silencio.
  useUnsavedNavigationGuard({
    enabled: isDirty,
    onNavigateAttempt: useCallback((href: string) => setPendingHref(href), []),
  });

  // Evento beforeunload para cambios sin guardar
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // 404 del detalle: el plan de la URL no existe (borrado o id inválido). Reintentar
  // jamás lo resucitará, así que en vez del error terminal se ofrece una salida
  // visible hacia el plan activo (o el listado si no hay). Sin redirect silencioso.
  const planNotFound =
    Boolean(urlPlanId) &&
    planDetailQuery.isError &&
    planDetailQuery.error instanceof HTTPError &&
    planDetailQuery.error.response.status === 404;

  if (planNotFound) {
    return (
      <div
        role="alert"
        className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-6 text-center"
      >
        <p className="text-sm font-semibold text-[color:var(--color-text)]">
          Este plan no existe o fue eliminado.
        </p>
        <Button
          variant="secondary"
          size="sm"
          eventId="planning.plan.recover"
          onClick={() => {
            if (activePlan) {
              navigateToPlan(activePlan.id);
            } else if (seasonSlug) {
              router.push(withSeasonSlug(ROUTES.app.season.bySeason.plan(), seasonSlug));
            }
          }}
        >
          {activePlan ? 'Ir a la planificación activa' : 'Ir al listado de planes'}
        </Button>
      </div>
    );
  }

  const hasError =
    createPlanMutation.isError ||
    (Boolean(urlPlanId) && planDetailQuery.isError) ||
    (Boolean(activeSeason.id) && versionsQuery.isError && plannings.length === 0);

  if (hasError || hasTimedOut) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/20 p-6 text-center">
        <p className="text-sm font-semibold text-[color:var(--color-danger-strong)]">
          {hasTimedOut
            ? 'La carga de la planificación está tardando más de lo esperado.'
            : createPlanMutation.error instanceof Error
              ? createPlanMutation.error.message
              : planDetailQuery.error instanceof Error
                ? planDetailQuery.error.message
                : versionsQuery.error instanceof Error
                  ? versionsQuery.error.message
                  : 'No se pudo cargar o crear la planificación de esta temporada.'}
        </p>
        <Button
          variant="secondary"
          size="sm"
          eventId="planning.plan.retry"
          onClick={() => {
            setHasTimedOut(false);
            createPlanMutation.reset();
            if (urlPlanId) {
              void planDetailQuery.refetch();
            }
            if (activeSeason.id) {
              void versionsQuery.refetch();
              if (plannings.length === 0) {
                onNewPlan();
              }
            }
          }}
        >
          Reintentar Carga
        </Button>
      </div>
    );
  }

  if (isQueryLoading || (plannings.length === 0 && !urlPlanId && !planDetailQuery.data)) {
    return (
      <div className="p-6" role="status">
        <AutoSkeleton variant="card" lines={5} className="max-w-4xl mx-auto" />
      </div>
    );
  }

  return (
    <div className="-mx-4 -my-5 min-h-full bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      {/* UN SOLO DIÁLOGO PARA LAS DOS FORMAS DE IRSE: cambiar de plan y cambiar de
          pantalla. Antes sólo cubría la primera, así que pulsar «Calendario» con cambios
          sin guardar se los llevaba sin decir nada. */}
      <UnsavedChangesModal
        open={pendingPlanId !== null || pendingHref !== null}
        onOpenChange={(o) => {
          if (o) return;
          setPendingPlanId(null);
          setPendingHref(null);
        }}
        changes={summarizePlanningChanges(lastSaved, planning)}
        saving={persistence.status === 'saving'}
        onSave={() => {
          // Guardar y CONTINUAR con lo que el usuario iba a hacer. Guardar y dejarle en
          // el mismo sitio le obligaría a volver a pulsar el plan al que iba.
          const plan = pendingPlanId;
          const href = pendingHref;
          persistence.savePlan();
          setPendingPlanId(null);
          setPendingHref(null);
          if (plan) activatePlanMutation.mutate(plan);
          if (href) router.push(href);
        }}
        onDiscard={() => {
          const plan = pendingPlanId;
          const href = pendingHref;
          setPendingPlanId(null);
          setPendingHref(null);
          if (plan) activatePlanMutation.mutate(plan);
          if (href) router.push(href);
        }}
      />
      <CannotSaveModal blocker={persistence.blocker} onDismiss={persistence.dismissBlocker} />
      <SaveTemplateModal
        open={templateModalOpen}
        onOpenChange={setTemplateModalOpen}
        defaultName={`${planning.name} · plantilla`}
        planName={planning.name}
        saving={createTemplate.isPending}
        onConfirm={saveAsTemplate}
      />
      <div className="tv-fade-up flex flex-col gap-4" data-page-id="PAGE-R013-Creator">
        {/* Controls row - Hidden if no plannings exist */}
        {plannings.length > 0 && (
          <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
            <div className="flex flex-wrap items-center gap-3">
              {/* `basis-[500px]` y NO `flex-1` a secas.
                  `flex-1` deja la base en 0, así que el navegador creía que este bloque no
                  ocupaba nada, nunca partía la fila y lo estrujaba contra los botones hasta
                  donde hiciera falta: medido a 820 px, el par de fechas desbordaba 60 px y
                  «31/12/2026» se leía «31/12/20» pisado por «Deshacer».
                  El 500 está medido, no elegido: el selector pide 207 px y las dos fechas
                  con su flecha 269, más los 12 del hueco = 488 de mínimo real. Va en px a
                  propósito —`rem` aquí NO son 16 px: la raíz de esta app son 14, y
                  `basis-[30rem]` se quedaba en 420, por debajo del mínimo, así que la fila
                  seguía sin partirse (probado: mismo desbordamiento de 59 px). */}
              <div className="grid grow basis-[500px] grid-cols-1 gap-3 sm:grid-cols-2">
                <PlanningSelector
                  items={selectorItems}
                  activeId={activePlan ? planning.id : ''}
                  activeName={activePlanningName}
                  onRename={onRenamePlan}
                  onSelect={onSelectPlan}
                  onNewPlan={onNewPlan}
                />

                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={planning.start_date}
                    onChange={(e) => setRange(e.target.value, planning.end_date)}
                    className="flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                  />
                  <span className="text-2xs text-[color:var(--color-text-faint)]">→</span>
                  <input
                    type="date"
                    value={planning.end_date}
                    min={planning.start_date}
                    onChange={(e) => setRange(planning.start_date, e.target.value)}
                    className="flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 ml-auto w-full justify-end sm:w-auto">
                <Button
                  variant="secondary"
                  size="sm"
                  eventId="planning.plan.undo"
                  onClick={undo}
                  disabled={past.length === 0}
                >
                  <Undo className="h-4 w-4 sm:mr-1.5" />{' '}
                  <span className="hidden sm:inline">Deshacer</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  eventId="planning.plan.redo"
                  onClick={redo}
                  disabled={future.length === 0}
                >
                  <Redo className="h-4 w-4 sm:mr-1.5" />{' '}
                  <span className="hidden sm:inline">Rehacer</span>
                </Button>
                {/*
                  BOTÓN PARTIDO. Guardar es la acción por defecto y se dispara pulsando el
                  cuerpo del botón, sin preguntar nada; la flecha despliega las variantes.
                  "Guardar como plantilla" era un segundo botón del mismo tamaño al lado, y
                  competía por la mirada con la acción que se usa cien veces más — además de
                  que las dos empiezan por "Guardar", que es justo lo que hace dudar.

                  Las dos mitades tienen su PROPIO `disabled`, y es lo que justifica partirlo
                  en vez de envolverlo: guardar exige cambios pendientes, y guardar como
                  plantilla no (una planificación ya guardada se puede plantillar igual). Con
                  un solo `disabled` compartido, el plan sin cambios apagaría también la
                  flecha y dejaría la plantilla inalcanzable.
                */}
                <div className="inline-flex items-stretch">
                  <Button
                    variant="primary"
                    size="sm"
                    eventId="planning.plan.save"
                    onClick={() => persistence.savePlan()}
                    disabled={!isDirty || persistence.status === 'saving'}
                    className={cn(
                      'rounded-r-none',
                      !isDirty && 'opacity-50 grayscale pointer-events-none',
                    )}
                  >
                    <Save className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">
                      {persistence.status === 'saving' ? 'Guardando...' : 'Guardar'}
                    </span>
                  </Button>
                  <Popover open={saveMenuOpen} onOpenChange={setSaveMenuOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="primary"
                        size="sm"
                        eventId="planning.plan.save_menu.open"
                        aria-label="Más formas de guardar"
                        disabled={!planning.id || createTemplate.isPending}
                        className="rounded-l-none border-l border-[color:var(--color-text-strong)]/15 px-2"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-56 p-1.5">
                      <button
                        type="button"
                        onClick={() => setTemplateModalOpen(true)}
                        disabled={createTemplate.isPending}
                        className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-left text-sm text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-50"
                      >
                        <FileText className="h-4 w-4 shrink-0" />
                        {createTemplate.isPending
                          ? 'Guardando plantilla...'
                          : 'Guardar como plantilla'}
                      </button>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
          </div>
        )}

        <ReorderablePanelsStack persistence={persistence} />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3 shadow-[var(--shadow-sm)]">
          <span
            className={cn(
              'text-2xs font-medium',
              persistence.status === 'error' || persistence.status === 'warning'
                ? 'text-red-600 dark:text-red-500 font-semibold'
                : isDirty
                  ? 'text-amber-700 dark:text-amber-500 font-semibold'
                  : 'text-emerald-700 dark:text-emerald-500 font-semibold',
            )}
          >
            {persistence.status === 'saving'
              ? 'Guardando la estructura de ciclos...'
              : persistence.status === 'error' || persistence.status === 'warning'
                ? (persistence.error ?? 'No se ha podido guardar la estructura de ciclos.')
                : isDirty
                  ? 'Hay cambios sin guardar. Pulsa Guardar para conservar las modificaciones.'
                  : 'Todos los cambios están guardados.'}
          </span>
          {/* El resultado de «guardar como plantilla» aterriza AQUÍ, junto al estado del
              plan, en vez de en un cuadro del sistema que tapa la pantalla. */}
          {templateFeedback && (
            <span
              role="status"
              className={cn(
                'text-2xs font-semibold',
                templateFeedback.kind === 'error'
                  ? 'text-[color:var(--color-danger)]'
                  : 'text-[color:var(--color-success)]',
              )}
            >
              {templateFeedback.text}
            </span>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" eventId="planning.plan.configure">
              <Settings className="h-4 w-4" /> Configurar
            </Button>
            <Button variant="secondary" size="sm" eventId="planning.plan.share">
              <Share2 className="h-4 w-4" /> Compartir
            </Button>
            <Button variant="secondary" size="sm" eventId="planning.plan.export">
              <FileText className="h-4 w-4" /> Exportar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReorderablePanelsStack({
  persistence,
}: {
  persistence: ReturnType<typeof usePlanningPersistence>;
}) {
  const api = usePanelOrder<PanelId>(DEFAULT_PANEL_ORDER, 'tv-planning-creator-panel-order-v2');
  const renderPanel = (id: PanelId) => {
    switch (id) {
      case 'roadmap':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Línea temporal de la temporada">
            <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <SeasonRoadmap />
            </div>
          </ReorderablePanel>
        );
      case 'chart':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Gráfica Volumen / Tiempo">
            <PlanningChartFrame />
          </ReorderablePanel>
        );
      case 'editor':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Editor de periodización">
            <PlanningEditor persistence={persistence} />
          </ReorderablePanel>
        );
      case 'microcycles':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Microciclos">
            <PlanningMicrocyclesPanel persistence={persistence} />
          </ReorderablePanel>
        );
      case 'sheet':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Volumen / Tiempo (hoja)">
            <VolumeTimeSheet />
          </ReorderablePanel>
        );
    }
  };
  return <div className="flex flex-col gap-4">{api.order.map(renderPanel)}</div>;
}

function PlanningSelector({
  items,
  activeId,
  activeName,
  onRename,
  onSelect,
  onNewPlan,
}: {
  items: ReadonlyArray<{ id: string; name: string }>;
  activeId: string;
  activeName: string;
  onRename: (planningId: string, next: string) => void;
  onSelect?: (id: string) => void;
  onNewPlan?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingId]);

  const commit = () => {
    const next = draft.trim();
    const id = editingId;
    setEditingId(null);
    if (!id || next.length === 0) return;
    const original = items.find((p) => p.id === id)?.name ?? '';
    if (next !== original) onRename(id, next);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) setEditingId(null);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Seleccionar planning"
          className="group/trigger flex h-10 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-base text-[color:var(--color-text)] outline-none transition-colors hover:border-[color:var(--color-text-faint)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]"
        >
          <span className="truncate">{activeName}</span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-[color:var(--color-text-muted)] transition-transform duration-150 group-data-[state=open]/trigger:rotate-180"
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-1.5"
      >
        <ul role="listbox" aria-label="Plannings disponibles" className="flex flex-col gap-0.5">
          {items.map((p) => {
            const isActive = p.id === activeId;
            const isEditing = editingId === p.id;
            return (
              <li key={p.id} role="option" aria-selected={isActive}>
                <div
                  className={cn(
                    'group/row flex items-center gap-2 rounded-md px-2.5 py-2.5 transition-colors',
                    isActive
                      ? 'bg-[color:var(--color-surface-muted)] font-bold border border-[color:var(--color-border-soft)]'
                      : 'hover:bg-[color:var(--color-surface-muted)]',
                  )}
                >
                  <Check
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-[color:var(--color-text-strong)]' : 'text-transparent',
                    )}
                    aria-hidden
                  />
                  {isEditing ? (
                    <input
                      ref={inputRef}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onBlur={commit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commit();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingId(null);
                          setDraft('');
                        }
                      }}
                      aria-label="Renombrar planning"
                      className="min-w-0 flex-1 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelect?.(p.id);
                      }}
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus-visible:underline"
                    >
                      {p.name}
                    </button>
                  )}
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDraft(p.name);
                          setEditingId(p.id);
                        }}
                        aria-label={`Renombrar ${p.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpen(false);
                          onSelect?.(p.id);
                        }}
                        aria-label={`Configurar ${p.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2"
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="my-1.5 h-px bg-[color:var(--color-border-soft)]" />
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onNewPlan?.();
          }}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-bold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-colors focus:outline-none cursor-pointer"
        >
          <Icon name="plus" size={14} className="text-[color:var(--color-text-strong)]" />
          Nueva planificación
        </button>
      </PopoverContent>
    </Popover>
  );
}

// ─── PlanningMicrocyclesPanel ──────────────────────────────────────────────────

function PlanningMicrocyclesPanel({
  persistence,
}: {
  persistence: ReturnType<typeof usePlanningPersistence>;
}) {
  const macrocycles = usePlanningCreatorStore((s) => s.active.macrocycles);
  const selectedMacroId = usePlanningCreatorStore((s) => s.selectedMacroId);
  const selectedMesoId = usePlanningCreatorStore((s) => s.selectedMesoId);
  const selectedMicroId = usePlanningCreatorStore((s) => s.selectedMicroId);

  const selectedMacro = useMemo(
    () => macrocycles.find((m) => m.id === selectedMacroId) ?? null,
    [macrocycles, selectedMacroId],
  );

  const selectedMeso = useMemo(
    () => selectedMacro?.mesocycles.find((m) => m.id === selectedMesoId) ?? null,
    [selectedMacro, selectedMesoId],
  );

  const selectedMicro = useMemo(
    () => selectedMeso?.microcycles.find((m) => m.id === selectedMicroId) ?? null,
    [selectedMeso, selectedMicroId],
  );

  if (selectedMacro && selectedMeso && selectedMicro) {
    return (
      <div className="tv-fade-up border border-[color:var(--color-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)]">
        <MicroDayBoard
          macro={selectedMacro}
          meso={selectedMeso}
          micro={selectedMicro}
          persistence={persistence}
        />
      </div>
    );
  }

  const allMicrocycles: Array<{
    macro: (typeof macrocycles)[number];
    meso: (typeof macrocycles)[number]['mesocycles'][number];
    micro: (typeof macrocycles)[number]['mesocycles'][number]['microcycles'][number];
  }> = [];

  for (const macro of macrocycles) {
    for (const meso of macro.mesocycles) {
      for (const micro of meso.microcycles) {
        allMicrocycles.push({ macro, meso, micro });
      }
    }
  }

  if (allMicrocycles.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-6 text-center">
        <p className="text-sm font-semibold text-[color:var(--color-text-muted)]">
          Crea la estructura de ciclos para añadir sesiones.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {allMicrocycles.map(({ macro, meso, micro }) => (
        <div
          key={micro.id}
          className="tv-fade-up border border-[color:var(--color-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)]"
        >
          <MicroDayBoard macro={macro} meso={meso} micro={micro} persistence={persistence} />
        </div>
      ))}
    </div>
  );
}
