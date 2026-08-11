'use client';

// figma-frame: /season/[seasonSlug]/my-coaches
// my-coaches-view.tsx — visual PURO de planning/my-coaches (R014). Recibe
// MyCoachesViewProps; NO importa api/ runtime (B8): sólo tipos del contrato.
//
// DOS PESTAÑAS, DOS PREGUNTAS. «Mi gente» contesta A QUIÉN TENGO y en qué ámbito;
// «Quién ve qué» contesta QUÉ VE CADA UNO, que es una revisión periódica y no una
// gestión diaria. Están separadas porque la segunda, dentro de la primera, obligaba a
// abrir el modal de permisos de cada persona una por una para poder responder a
// «¿quién ve mi salud?» — y agrupar por permiso en la lista principal duplicaría a la
// gente en cuatro secciones. Una matriz no duplica a nadie.
//
// QUÉ CUENTA LA PRIMERA PESTAÑA, EN ESTE ORDEN:
//   1. Lo que ESPERA UNA DECISIÓN — un coach que pide entrenarte. Va arriba del todo
//      porque es lo único que caduca y lo único que no se puede resolver en ningún
//      otro sitio de la app.
//   2. Quién te entrena AHORA y QUÉ VE DE TI. El bloque de permisos no es un detalle
//      de la ficha: es la razón de existir de la pantalla. Ceder tu plan es una cosa
//      y ceder tu sueño y tu peso es otra, y hasta ahora el atleta no tenía dónde
//      mirarlo ni dónde retirarlo.
//   3. Lo que está EN EL AIRE — invitaciones enviadas, con su caducidad.
//   4. Lo que YA PASÓ, en gris y comprimido: es historial, no gestión.
//
// COLOR: el único color de dato es el del DEPORTE (la baldosa). El estado se dice con
// la sección en la que cae cada tarjeta, no con una píldora de color por fila — con
// cuatro estados y cuatro colores la pantalla se lee como un semáforo roto. Sólo el
// rojo aparece, y sólo cuando algo caduca de verdad.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Card, CardBody, Icon, Pill, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useState } from 'react';
import {
  daysUntil,
  formatDayMonth,
  formatMonthYear,
  formatRelative,
  formatSpan,
} from '../../roster-dates';
import type {
  Coach,
  CoachAccess,
  CoachGrant,
  CoachRequest,
} from '../api/contracts/my-coaches.contract';
import type { MyCoachesViewProps } from './my-coaches-view-props';

type Dict = (typeof PLANNING_DICTIONARIES)['es']['my_coaches'];

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/** Plantilla singular o plural según `count`. "1 pendientes" se leía mal. */
function plural(count: number, one: string, other: string): string {
  return interpolate(count === 1 ? one : other, { count });
}

/** Umbral a partir del cual una invitación deja de ser un trámite y es un aviso. */
const EXPIRY_WARNING_DAYS = 3;

/** Las dos preguntas de la pantalla, una por pestaña. */
type TabKey = 'people' | 'matrix';

/**
 * Los cuatro ámbitos EN ORDEN DE SENSIBILIDAD CRECIENTE, que es el mismo de
 * `shared/permissions`: el último es el que hay que mirar dos veces. Se escriben aquí y
 * no se importan de `api/` porque el view no toca runtime del contrato (B8).
 */
const MATRIX_SCOPES = ['plan', 'activities', 'metrics', 'health'] as const;
type MatrixScope = (typeof MATRIX_SCOPES)[number];

// ─── Agrupar por ÁMBITO, no por estado ──────────────────────────────────────
//
// La pantalla agrupaba por estado de la relación —activos, invitados, pasados—, que
// contesta «¿qué me falta hacer?»: una pregunta de trámite, de una vez al mes. No
// contestaba ninguna de las dos preguntas de trabajo, que son «¿quién toca ESTA
// temporada?» y «¿quién me ve entero?».
//
// Ahora la SECCIÓN dice a qué te tocan y la FILA dice quién es y qué ve. Las dos
// preguntas se contestan sin abrir nada, que es la única forma de que una pantalla de
// administración se use de verdad.
//
// El estado no desaparece: baja de rango. Lo que espera decisión sube arriba del todo,
// lo que ya pasó se colapsa abajo, y una invitación pendiente vive DENTRO del ámbito al
// que se invitó —con su caducidad— porque ahí es donde se entiende qué se está ofreciendo.

interface ScopeGroup {
  key: string;
  title: string;
  hint: string;
  coaches: Coach[];
}

function groupByScope(
  coaches: Coach[],
  t: Dict,
): { all: ScopeGroup | null; seasons: ScopeGroup[]; undeclared: ScopeGroup | null } {
  // Sólo relaciones VIVAS: las pasadas son historial y van aparte, colapsadas.
  const live = coaches.filter((c) => c.relationship !== 'past');

  // Una persona con concesiones en dos temporadas SALE EN LAS DOS. Antes sólo podía estar
  // en un sitio —tenía un único `target`— y eso obligaba a elegir una de sus temporadas y
  // callar la otra. `some` y no `every`: basta una concesión sobre todo el entrenamiento
  // para que esa persona pertenezca a «Todo mi entrenamiento».
  const allCoaches = live.filter((c) => c.grants.some((g) => g.target.kind === 'coaching'));
  const undeclaredCoaches = live.filter((c) => c.grants.length === 0);

  // Una temporada por sección, en el orden en que aparecen. El nombre viaja con la
  // concesión (`seasonName`), así que no hace falta volver a pedir la lista de temporadas
  // para poder titular la sección.
  const bySeason = new Map<string, { name: string; coaches: Coach[] }>();
  for (const coach of live) {
    for (const grant of coach.grants) {
      if (grant.target.kind !== 'season' || !grant.target.seasonId) continue;
      const id = grant.target.seasonId;
      const entry = bySeason.get(id) ?? { name: grant.target.seasonName ?? id, coaches: [] };
      // Dos concesiones sobre la misma temporada no duplican a la persona en la lista:
      // la sección enumera GENTE, y quién ve qué lo detalla la matriz.
      if (!entry.coaches.includes(coach)) entry.coaches.push(coach);
      bySeason.set(id, entry);
    }
  }

  return {
    all:
      allCoaches.length > 0
        ? { key: 'all', title: t.scope_all, hint: t.scope_all_hint, coaches: allCoaches }
        : null,
    seasons: [...bySeason.entries()].map(([id, entry]) => ({
      key: `season-${id}`,
      title: entry.name,
      hint: interpolate(t.scope_season_hint, {
        count: entry.coaches.reduce((sum, c) => sum + c.sessionsPlanned, 0),
      }),
      coaches: entry.coaches,
    })),
    undeclared:
      undeclaredCoaches.length > 0
        ? {
            key: 'undeclared',
            title: t.scope_undeclared,
            hint: t.scope_undeclared_hint,
            coaches: undeclaredCoaches,
          }
        : null,
  };
}

export function MyCoachesView({
  coaches,
  requests,
  loading,
  error,
  now,
  onMessageCoach,
  messagingBusy,
  pendingId,
  onRetry,
  onInvite,
  onResendInvite,
  onDecideRequest,
  onOpenAccess,
  onAddGrant,
  onRemoveGrant,
  onOpenPerson,
  onEndRelationship,
}: MyCoachesViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;

  const active = coaches.filter((c) => c.relationship === 'active');
  const invited = coaches.filter((c) => c.relationship === 'invited');
  const past = coaches.filter((c) => c.relationship === 'past');
  const { all, seasons, undeclared } = groupByScope(coaches, t);
  // El historial arranca cerrado: es la prueba de por qué tu plan es como es, no gestión.
  const [pastOpen, setPastOpen] = useState(false);
  // Se entra por «Mi gente»: la matriz es una revisión, no la tarea de cada día.
  const [tab, setTab] = useState<TabKey>('people');

  const summary = [
    active.length > 0 ? plural(active.length, t.summary_active_one, t.summary_active) : null,
    invited.length > 0 ? plural(invited.length, t.summary_pending_one, t.summary_pending) : null,
    past.length > 0 ? plural(past.length, t.summary_past_one, t.summary_past) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  /**
   * Una fila por coach, con la forma que le toque según su estado.
   *
   * La INVITADA no abre ficha, y es a propósito: todavía no es una relación, así que no
   * ve nada tuyo ni ha hecho nada sobre ti. Abrirle una ficha con los cuatro bloques
   * vacíos sugeriría que ahí debería haber algo.
   */
  const renderCoach = (coach: Coach) =>
    coach.relationship === 'invited' ? (
      <InvitedCoachRow
        coach={coach}
        t={t}
        now={now}
        busy={pendingId === coach.id}
        onResend={onResendInvite}
        onCancel={onEndRelationship}
      />
    ) : (
      <ActiveCoachCard
        coach={coach}
        t={t}
        now={now}
        onMessageCoach={onMessageCoach}
        messagingBusy={messagingBusy}
        busy={pendingId === coach.id}
        onOpenAccess={onOpenAccess}
        onAddGrant={onAddGrant}
        onRemoveGrant={onRemoveGrant}
        onOpenPerson={onOpenPerson}
        onEnd={onEndRelationship}
      />
    );

  return (
    <div
      data-page-id="PAGE-R014-MyCoaches"
      data-figma-frame="R014"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Text
              as="span"
              family="mono"
              size="xs"
              weight="semibold"
              tone="faint"
              className="uppercase tracking-widest"
            >
              {t.eyebrow}
            </Text>
            <Pill tone="primary" variant="solid">
              R014
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {t.title}
          </Text>
          {/* DOS líneas y no una. La primera dice QUÉ ES esta pantalla frente a Teams:
              la misma persona ve dos listas de personas y hasta ahora nada explicaba que
              una es «los que me ven a mí» y la otra «los que veo yo» — el único sitio
              donde estaba escrito era un comentario de código. La segunda es el recuento,
              que en cuanto hay gente dice más que cualquier frase de manual. */}
          <Text as="p" size="sm" tone="muted">
            {t.vs_team}
          </Text>
          <Text as="p" size="xs" tone="faint">
            {summary || t.subtitle}
          </Text>
        </div>
        <Button eventId="planning.coaches.invite" size="sm" onClick={() => onInvite()}>
          {t.invite}
        </Button>
      </header>

      {loading ? (
        <AutoSkeleton variant="list" items={4} />
      ) : error ? (
        <ErrorState message={t.error} retryLabel={t.retry} onRetry={onRetry} />
      ) : coaches.length === 0 && requests.length === 0 ? (
        <EmptyHint>{t.empty}</EmptyHint>
      ) : (
        <>
          <TabBar tab={tab} onSelect={setTab} t={t} />

          {tab === 'matrix' ? (
            <div
              id="my-coaches-panel-matrix"
              role="tabpanel"
              aria-labelledby="my-coaches-tab-matrix"
            >
              <AccessMatrix
                coaches={coaches}
                t={t}
                onOpenAccess={onOpenAccess}
                onAddGrant={onAddGrant}
              />
            </div>
          ) : (
            <div
              id="my-coaches-panel-people"
              role="tabpanel"
              aria-labelledby="my-coaches-tab-people"
              className="flex flex-col gap-7"
            >
              {requests.length > 0 && (
                <Section title={t.section_requests} count={requests.length} accent>
                  <ul className="flex flex-col gap-3">
                    {requests.map((request) => (
                      <li key={request.id}>
                        <RequestCard
                          request={request}
                          t={t}
                          now={now}
                          busy={pendingId === request.id}
                          onDecide={onDecideRequest}
                        />
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {/* Todo mi entrenamiento → una sección por temporada → sin ámbito declarado.
              Ese orden va de lo más amplio a lo más acotado, que es como se pregunta:
              primero «¿quién me ve entero?» y después «¿quién toca esto». */}
              {all && <ScopeSection group={all}>{all.coaches.map(renderCoach)}</ScopeSection>}

              {seasons.map((group) => (
                <ScopeSection key={group.key} group={group}>
                  {group.coaches.map(renderCoach)}
                </ScopeSection>
              ))}

              {/* Sección deliberadamente incómoda: es el estado por defecto de todo lo que ya
              existía (`target` es opcional y hoy nadie lo manda), y ponerle nombre propio
              convierte una deuda invisible en una lista que se puede vaciar. Esconderla
              dentro de «todo mi entrenamiento» sería el error que ya se cometió una vez. */}
              {undeclared && (
                <ScopeSection group={undeclared} warn>
                  {undeclared.coaches.map(renderCoach)}
                </ScopeSection>
              )}

              {past.length > 0 && (
                <section className="flex flex-col gap-3">
                  <Button
                    eventId="planning.coaches.past.toggle"
                    variant="ghost"
                    size="sm"
                    aria-expanded={pastOpen}
                    onClick={() => setPastOpen((open) => !open)}
                    className="h-auto w-fit gap-2 p-0 normal-case"
                  >
                    <Icon
                      name={pastOpen ? 'chevron-down' : 'chevron-right'}
                      size={14}
                      aria-hidden
                    />
                    <Text as="span" size="sm" weight="semibold" tone="muted">
                      {t.scope_past}
                    </Text>
                    <Text
                      as="span"
                      size="xs"
                      weight="semibold"
                      tone="faint"
                      className="tabular-nums"
                    >
                      {past.length}
                    </Text>
                  </Button>
                  {pastOpen && (
                    <ul className="flex flex-col gap-2">
                      {past.map((coach) => (
                        <li key={coach.id}>
                          <PastCoachRow
                            coach={coach}
                            t={t}
                            onReinvite={() => onInvite(coach)}
                            onOpenPerson={onOpenPerson}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Pestañas ────────────────────────────────────────────────────────────────

/**
 * Dos pestañas y no dos rutas: es la MISMA gente mirada de dos maneras, y sacar la matriz
 * a otra pantalla obligaría a volver atrás cada vez que hiciera falta saber quién es una
 * de las filas.
 *
 * La pestaña activa se marca con fondo y peso, nunca con el lima de la marca: aquí el
 * único color de dato es el del deporte, y un acento en la pestaña competiría con él por
 * la misma atención.
 */
function TabBar({
  tab,
  onSelect,
  t,
}: {
  tab: TabKey;
  onSelect: (tab: TabKey) => void;
  t: Dict;
}) {
  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'people', label: t.tab_people },
    { key: 'matrix', label: t.tab_matrix },
  ];

  return (
    <div
      role="tablist"
      aria-label={t.tabs_label}
      className="flex w-fit items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] p-1"
    >
      {tabs.map((item) => {
        const selected = item.key === tab;
        return (
          <Button
            key={item.key}
            id={`my-coaches-tab-${item.key}`}
            role="tab"
            aria-selected={selected}
            aria-controls={`my-coaches-panel-${item.key}`}
            eventId="planning.coaches.tab.select"
            eventProps={{ tab: item.key }}
            variant="ghost"
            size="sm"
            onClick={() => onSelect(item.key)}
            className={cn(
              'normal-case',
              selected
                ? 'bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]'
                : 'text-[color:var(--color-text-muted)]',
            )}
          >
            {item.label}
          </Button>
        );
      })}
    </div>
  );
}

// ─── Quién ve qué ────────────────────────────────────────────────────────────

/**
 * MATRIZ personas × ámbitos. Contesta de un vistazo lo que hasta ahora exigía abrir el
 * modal de permisos de cada persona, una por una: «¿QUIÉN VE MI SALUD?».
 *
 * Tres decisiones la sostienen:
 *
 *  · La salud NO es una columna más. Es categoría especial (RGPD art. 9,
 *    `SENSITIVE_SCOPES`), va marcada y lleva su propio recuento arriba CON NOMBRES: si
 *    para contar quién ve tu peso y tu sueño hay que recorrer la tabla, la tabla no ha
 *    contestado.
 *  · Cada casilla dice SÍ o NO con palabra e icono, nunca sólo con un color. Un permiso
 *    leído de un tinte se pierde para quien no distingue ese tinte, y ésta es justamente
 *    la pantalla donde menos se puede perder.
 *  · Retirar no estrena mutación: la casilla abre el MISMO modal de permisos que el botón
 *    de la ficha. Un solo sitio donde se consiente, dos caminos hasta él.
 */
/** Una fila de la matriz: QUIÉN, y CUÁL de sus concesiones se está mirando. */
interface MatrixRowData {
  coach: Coach;
  grant: CoachGrant;
  /**
   * Primera vez que esta persona aparece en la tabla. Sólo ahí se ofrece «dar acceso a
   * otra temporada»: quien tiene tres ámbitos sale en tres secciones, y repetirle el
   * mismo botón tres veces sugiere tres acciones distintas cuando es una.
   */
  firstForCoach: boolean;
}

interface MatrixSection {
  key: string;
  title: string;
  hint: string;
  rows: MatrixRowData[];
}

/**
 * La tabla, partida POR ÁMBITO.
 *
 * EL ERROR QUE CORRIGE. Antes había una fila por persona con cuatro casillas, y la
 * pantalla no decía sobre qué alcanzaban: un preparador invitado a UNA temporada se leía
 * exactamente igual que el entrenador principal, que las ve todas. En una pantalla de
 * consentimiento eso no es una imprecisión, es decirle al atleta que ha cedido más de lo
 * que cedió.
 *
 * El permiso es (persona × ámbito × recurso), así que la unidad de la tabla es la
 * CONCESIÓN, no la persona. Quien tiene dos aparece dos veces, bajo dos cabeceras, con
 * los permisos que le corresponden en cada una — y se retiran por separado, que es lo que
 * hace falta para poder sacar a alguien de una temporada sin sacarlo de las demás.
 *
 * ORDEN: primero lo que más alcanza. «Todo tu entrenamiento» arriba porque es la cesión
 * más amplia y la que hay que revisar antes; después una sección por temporada; y al
 * final quien no ve nada, que se enseña en vez de omitirse porque «no aparece en la
 * tabla» y «no ve nada» tienen que poder distinguirse.
 */
function matrixSections(people: Coach[], t: Dict): MatrixSection[] {
  const all: MatrixRowData[] = [];
  const none: MatrixRowData[] = [];
  const bySeason = new Map<string, { name: string; rows: MatrixRowData[] }>();

  for (const coach of people) {
    if (coach.grants.length === 0) {
      // Sin concesión no hay `grant` que enseñar, pero la persona sí existe. Se fabrica
      // una fila vacía para que la tabla pueda decir «no ve nada» con todas sus casillas
      // en «No», que es información, y no dejarla fuera, que parecería un olvido.
      none.push({
        coach,
        firstForCoach: false,
        grant: {
          id: `${coach.id}-sin-acceso`,
          target: { kind: 'coaching', seasonId: null, seasonName: null },
          access: { plan: false, activities: false, health: false, metrics: false },
        },
      });
      continue;
    }
    for (const grant of coach.grants) {
      if (grant.target.kind === 'coaching' || !grant.target.seasonId) {
        all.push({ coach, grant, firstForCoach: false });
        continue;
      }
      const id = grant.target.seasonId;
      const entry = bySeason.get(id) ?? { name: grant.target.seasonName ?? id, rows: [] };
      entry.rows.push({ coach, grant, firstForCoach: false });
      bySeason.set(id, entry);
    }
  }

  const sections: MatrixSection[] = [];
  if (all.length > 0) {
    sections.push({
      key: 'all',
      title: t.matrix.section_all,
      hint: t.matrix.section_all_hint,
      rows: all,
    });
  }
  for (const [id, entry] of bySeason) {
    sections.push({
      key: `season-${id}`,
      title: entry.name,
      hint: t.matrix.section_season_hint,
      rows: entry.rows,
    });
  }
  if (none.length > 0) {
    sections.push({
      key: 'none',
      title: t.matrix.section_none,
      hint: t.matrix.section_none_hint,
      rows: none,
    });
  }
  // Se marca la PRIMERA aparición de cada persona recorriendo las secciones en el mismo
  // orden en que se pintan. No se puede decidir al construir cada fila: «primera» depende
  // del orden final de las secciones, que se fija justo aquí arriba.
  const vistos = new Set<string>();
  for (const section of sections) {
    for (const row of section.rows) {
      if (!vistos.has(row.coach.id)) {
        row.firstForCoach = true;
        vistos.add(row.coach.id);
      }
    }
  }
  return sections;
}

function AccessMatrix({
  coaches,
  t,
  onOpenAccess,
  onAddGrant,
}: {
  coaches: Coach[];
  t: Dict;
  onOpenAccess: (coachId: string, grantId: string) => void;
  onAddGrant: (coachId: string) => void;
}) {
  // Sólo relación VIVA. Lo que "vería" quien ya se fue no es un permiso vigente sino
  // historial, y en una tabla de consentimiento actual sólo puede confundir.
  const people = coaches.filter((c) => c.relationship !== 'past');

  const labels: Record<MatrixScope, string> = {
    plan: t.access_plan,
    activities: t.access_activities,
    metrics: t.access_metrics,
    health: t.access_health,
  };

  const sections = matrixSections(people, t);

  // Una invitación pendiente lleva el acceso que se le OFRECE, no el que ya tiene.
  // Sumarla al recuento contestaría mal justo la pregunta que trae aquí a la gente, así
  // que va en su propia frase — y su casilla dice «al aceptar» en vez de «sí».
  //
  // Se cuentan CONCESIONES, no personas: quien ve tu salud en dos temporadas sale una vez
  // por cada una, porque son dos permisos distintos y se retiran por separado.
  const healthRows = sections.flatMap((section) =>
    section.rows
      .filter((row) => row.grant.access.health)
      .map((row) => ({ ...row, scopeName: section.title })),
  );
  const seeHealth = healthRows.filter((row) => row.coach.relationship === 'active');
  const willSeeHealth = healthRows.filter((row) => row.coach.relationship === 'invited');

  if (people.length === 0) return <EmptyHint>{t.matrix.empty}</EmptyHint>;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <Text as="h3" size="sm" weight="semibold" tone="strong">
          {t.matrix.title}
        </Text>
        <Text as="p" size="xs" tone="faint">
          {t.matrix.subtitle}
        </Text>
      </div>

      {/* El titular de la pantalla, antes de la tabla: quién ve tu salud, por su nombre.
          Va arriba y no como pie porque es la razón por la que se abre esta pestaña. */}
      <div className="flex max-w-[880px] flex-col gap-1 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-inset)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Icon name="shield" size={14} aria-hidden />
          <Text as="p" size="sm" weight="semibold" tone="strong">
            {seeHealth.length === 0
              ? t.matrix.health_none
              : plural(seeHealth.length, t.matrix.health_some_one, t.matrix.health_some)}
          </Text>
          {seeHealth.length > 0 && (
            // Cada nombre con SU ámbito entre paréntesis. Sin eso, la frase que resume la
            // pantalla —«2 personas ven tu salud»— seguía sin decir dónde, que es
            // justamente lo que había que arreglar.
            <Text as="span" size="sm" tone="muted">
              {seeHealth
                .map((row) =>
                  interpolate(t.matrix.health_where, {
                    name: row.coach.name,
                    scopeName: row.scopeName,
                  }),
                )
                .join(' · ')}
            </Text>
          )}
        </div>
        <Text as="p" size="xs" tone="faint">
          {willSeeHealth.length > 0
            ? `${t.matrix.health_flag} · ${interpolate(t.matrix.health_pending, {
                count: willSeeHealth.length,
              })}`
            : t.matrix.health_flag}
        </Text>
      </div>

      {/* La tabla se desplaza sola en pantalla estrecha: partirla en tarjetas devolvería
          la lectura persona a persona, que es exactamente lo que la matriz viene a evitar.
          Y se le pone TECHO de ancho: estirada a toda la pantalla, el nombre queda a medio
          metro de sus casillas y recorrer una fila deja de ser un vistazo. */}
      <div className="-mx-1 max-w-[880px] overflow-x-auto px-1">
        <table className="w-full min-w-[560px] border-collapse">
          <caption className="sr-only">{t.matrix.subtitle}</caption>
          <thead>
            <tr className="border-[color:var(--color-border-soft)] border-b">
              <th scope="col" className="px-3 py-2 text-left">
                <Text
                  as="span"
                  size="xs"
                  weight="semibold"
                  tone="faint"
                  className="uppercase tracking-wide"
                >
                  {t.matrix.col_person}
                </Text>
              </th>
              {MATRIX_SCOPES.map((scope) => (
                <th
                  key={scope}
                  scope="col"
                  className={cn(
                    'px-2 py-2',
                    // La columna sensible se distingue por un fondo propio y un icono, no
                    // por un color de alarma: no está mal concedida, está sujeta a otras
                    // reglas.
                    scope === 'health' &&
                      'rounded-t-[var(--radius-md)] bg-[color:var(--color-surface-inset)]',
                  )}
                >
                  <span className="flex items-center justify-center gap-1.5">
                    {scope === 'health' && <Icon name="shield" size={12} aria-hidden />}
                    <Text
                      as="span"
                      size="xs"
                      weight="semibold"
                      tone={scope === 'health' ? 'strong' : 'faint'}
                      className="uppercase tracking-wide"
                    >
                      {labels[scope]}
                    </Text>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          {/* Un `<tbody>` por ámbito. Es lo que permite que la cabecera del grupo sea una
              fila de la propia tabla —alineada con las columnas, no flotando encima— y
              que un lector de pantalla anuncie el ámbito antes de las filas que cubre. */}
          {sections.map((section) => (
            <tbody key={section.key}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={1 + MATRIX_SCOPES.length}
                  className="px-3 pt-5 pb-1.5 text-left"
                >
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <Text as="span" size="sm" weight="semibold" tone="strong">
                      {section.title}
                    </Text>
                    <Text as="span" size="xs" tone="faint">
                      {section.hint}
                    </Text>
                  </span>
                </th>
              </tr>
              {section.rows.map((row) => (
                <MatrixRow
                  // La clave lleva las DOS mitades: la misma persona aparece en varias
                  // secciones y con el id del coach a secas React reutilizaría la fila.
                  key={`${row.coach.id}-${row.grant.id}`}
                  coach={row.coach}
                  grant={row.grant}
                  scopeName={section.title}
                  firstForCoach={row.firstForCoach}
                  labels={labels}
                  t={t}
                  onOpenAccess={onOpenAccess}
                  onAddGrant={onAddGrant}
                />
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

function MatrixRow({
  coach,
  grant,
  scopeName,
  firstForCoach,
  labels,
  t,
  onOpenAccess,
  onAddGrant,
}: {
  coach: Coach;
  /** LA CONCESIÓN de esta fila. Los permisos salen de aquí, no del coach. */
  grant: CoachGrant;
  /** Nombre del ámbito, para que la etiqueta accesible de la casilla diga dónde. */
  scopeName: string;
  labels: Record<MatrixScope, string>;
  t: Dict;
  onOpenAccess: (coachId: string, grantId: string) => void;
  onAddGrant: (coachId: string) => void;
  /** Ver `MatrixRowData.firstForCoach`. */
  firstForCoach: boolean;
}) {
  const pending = coach.relationship === 'invited';
  // Bajo el nombre, QUÉ ES esta persona —del vocabulario cerrado— porque una fila sin
  // papel obliga a recordar de memoria a quién se le está mirando el permiso. En una
  // invitación pendiente manda decir que aún no ve nada.
  const subtitle = pending
    ? t.matrix.row_pending
    : coach.professionalKind
      ? t.invite_modal.kind_options[coach.professionalKind]
      : (coach.role ?? null);

  return (
    <tr className="group border-[color:var(--color-border-soft)] border-b last:border-b-0">
      <th scope="row" className="px-3 py-2 text-left font-normal">
        <span className="flex items-center gap-2.5">
          <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={28} />
          <span className="flex min-w-0 flex-col">
            <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
              {coach.name}
            </Text>
            {subtitle && (
              <Text as="span" size="xs" tone="faint" truncate>
                {subtitle}
              </Text>
            )}
            {/* DAR acceso a otra temporada, desde la propia matriz.
                Aquí es donde se contesta «¿quién ve qué?», así que aquí es donde hay que
                poder cambiarlo: mandar al usuario a la otra pestaña para ampliar el
                alcance rompe la revisión por la mitad. Va bajo el nombre y no en una
                columna nueva porque es una acción sobre la PERSONA, no sobre un ámbito.
                Se retira desde la línea del ámbito, que es la que sabe cuál. */}
            {firstForCoach && (
              <Button
                eventId="planning.coaches.grant.open"
                variant="ghost"
                size="sm"
                eventProps={{ coachId: coach.id }}
                onClick={() => onAddGrant(coach.id)}
                className="h-auto w-fit rounded-[var(--radius-sm)] px-1 py-0 normal-case"
              >
                <Icon name="plus" size={11} aria-hidden />
                {t.add_grant_modal.open}
              </Button>
            )}
          </span>
        </span>
      </th>
      {MATRIX_SCOPES.map((scope) => (
        <td
          key={scope}
          className={cn(
            'px-2 py-2 text-center',
            // La banda de la columna sensible se cierra en la última fila: si no, parece
            // cortada y el fondo deja de leerse como una sola columna.
            scope === 'health' &&
              'bg-[color:var(--color-surface-inset)] group-last:rounded-b-[var(--radius-md)]',
          )}
        >
          <MatrixCell
            granted={grant.access[scope]}
            pending={pending}
            scope={scope}
            label={labels[scope]}
            coach={coach}
            grant={grant}
            scopeName={scopeName}
            t={t}
            onOpenAccess={onOpenAccess}
          />
        </td>
      ))}
    </tr>
  );
}

/**
 * La casilla. Concedida es un BOTÓN —el permiso se retira desde donde se ve, sin buscar
 * la fila en la otra pestaña—; retirada es texto plano, porque conceder desde una tabla,
 * sin la frase que explica qué implica cada ámbito, es demasiado barato para lo que
 * cuesta deshacerlo. Para eso está el modal, que sí lo explica.
 */
function MatrixCell({
  granted,
  pending,
  scope,
  label,
  coach,
  grant,
  scopeName,
  t,
  onOpenAccess,
}: {
  granted: boolean;
  pending: boolean;
  scope: MatrixScope;
  label: string;
  coach: Coach;
  grant: CoachGrant;
  scopeName: string;
  t: Dict;
  onOpenAccess: (coachId: string, grantId: string) => void;
}) {
  if (!granted) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Icon name="x" size={12} aria-hidden className="text-[color:var(--color-text-faint)]" />
        <Text as="span" size="xs" tone="faint">
          {t.matrix.no}
        </Text>
      </span>
    );
  }

  return (
    <Button
      eventId="planning.coaches.matrix.cell.open"
      eventProps={{ coachId: coach.id, grantId: grant.id, scope }}
      variant="ghost"
      size="sm"
      aria-label={interpolate(t.matrix.cell_revoke, {
        scope: label,
        name: coach.name,
        scopeName,
      })}
      onClick={() => onOpenAccess(coach.id, grant.id)}
      className="h-auto gap-1.5 rounded-[var(--radius-sm)] px-2 py-1 normal-case"
    >
      <Icon name={pending ? 'clock' : 'check'} size={12} aria-hidden />
      <Text as="span" size="xs" weight="semibold" tone="strong">
        {pending ? t.matrix.pending : t.matrix.yes}
      </Text>
    </Button>
  );
}

// ─── Secciones ───────────────────────────────────────────────────────────────

/**
 * Sección de ÁMBITO: el título dice a qué te tocan y el pie dice qué significa eso. La
 * consecuencia va escrita —«te ven en todas tus temporadas»— porque sin ella el título es
 * una etiqueta y con ella es una frase que se puede comprobar.
 */
function ScopeSection({
  group,
  warn,
  children,
}: {
  group: ScopeGroup;
  /** Marca «sin ámbito declarado»: no es un error, pero tiene que incomodar. */
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          {warn && (
            <span aria-hidden className="h-4 w-1 rounded-full bg-[color:var(--color-text-faint)]" />
          )}
          <Text as="h3" size="sm" weight="semibold" tone="strong">
            {group.title}
          </Text>
          <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
            {group.coaches.length}
          </Text>
        </div>
        <Text as="p" size="xs" tone="faint">
          {group.hint}
        </Text>
      </div>
      <ul className="flex flex-col gap-3">
        {group.coaches.map((coach, i) => (
          <li key={coach.id}>{(children as React.ReactNode[])[i]}</li>
        ))}
      </ul>
    </section>
  );
}

function Section({
  title,
  count,
  accent,
  children,
}: {
  title: string;
  count: number;
  /** Marca la sección que pide una decisión. Un solo acento en toda la pantalla. */
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {accent && (
          <span aria-hidden className="h-4 w-1 rounded-full bg-[color:var(--color-primary)]" />
        )}
        <Text as="h3" size="sm" weight="semibold" tone="strong">
          {title}
        </Text>
        <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
          {count}
        </Text>
      </div>
      {children}
    </section>
  );
}

// ─── Solicitud entrante ──────────────────────────────────────────────────────

function RequestCard({
  request,
  t,
  now,
  busy,
  onDecide,
}: {
  request: CoachRequest;
  t: Dict;
  now: Date;
  busy: boolean;
  onDecide: (requestId: string, decision: 'accept' | 'reject') => void;
}) {
  // Las señales que de verdad se leen antes de aceptar a un desconocido: a cuánta
  // gente entrena, cuántos conocidos tenéis en común y si está en tu ciudad.
  const facts = [
    plural(request.athleteCount, t.request_athletes_one, t.request_athletes),
    request.mutualCount > 0 ? interpolate(t.request_mutuals, { count: request.mutualCount }) : null,
    request.city,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none" className="overflow-hidden">
      <CardBody className="gap-4 px-5 py-4">
        <div className="flex items-start gap-4">
          <Avatar name={request.name} avatarUrl={request.avatarUrl ?? undefined} size={44} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {request.name}
              </Text>
              <Text as="span" size="xs" tone="muted">
                {t.request_wants}
              </Text>
              <Text as="span" size="xs" tone="faint" className="ml-auto">
                {formatRelative(request.createdAtUtc, now)}
              </Text>
            </div>
            <SportRow sports={request.sports} labels={request.sportLabels} />
            <Text as="p" size="xs" tone="muted">
              {facts.join(' · ')}
            </Text>
          </div>
        </div>

        {request.message && (
          // La nota va en su propio bloque y no como una línea más: es lo que más se
          // lee antes de decidir, y apretada entre metadatos no se lee.
          <Text
            as="p"
            size="sm"
            tone="muted"
            className="rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] px-4 py-3 leading-relaxed"
          >
            {request.message}
          </Text>
        )}

        <div className="flex justify-end gap-2">
          <Button
            eventId="planning.coaches.request.reject"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onDecide(request.id, 'reject')}
          >
            {t.request_reject}
          </Button>
          <Button
            eventId="planning.coaches.request.accept"
            size="sm"
            loading={busy}
            onClick={() => onDecide(request.id, 'accept')}
          >
            {t.request_accept}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── Coach activo ────────────────────────────────────────────────────────────

function ActiveCoachCard({
  coach,
  t,
  now,
  onMessageCoach,
  messagingBusy,
  busy,
  onOpenAccess,
  onAddGrant,
  onRemoveGrant,
  onOpenPerson,
  onEnd,
}: {
  coach: Coach;
  t: Dict;
  now: Date;
  onMessageCoach: (coachId: string) => void;
  messagingBusy: boolean;
  busy: boolean;
  onOpenAccess: (coachId: string, grantId: string) => void;
  onAddGrant: (coachId: string) => void;
  onRemoveGrant: (coachId: string, grantId: string) => void;
  onOpenPerson: (coachId: string) => void;
  onEnd: (coachId: string) => void;
}) {
  const span = formatSpan(coach.since, undefined);
  const meta = [
    coach.since ? interpolate(t.since, { date: formatMonthYear(coach.since) }) : null,
    span ? interpolate(t.span, { span }) : null,
    plural(coach.sessionsPlanned, t.sessions_planned_one, t.sessions_planned),
    coach.lastActivityAtUtc
      ? interpolate(t.last_activity, { when: formatRelative(coach.lastActivityAtUtc, now) })
      : t.never_active,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none">
      <CardBody className="gap-3.5 px-5 py-4">
        {/* LA CABECERA ES EL BOTÓN que abre la ficha, no un enlace escondido al final de
            la tarjeta: lo que se quiere abrir es a la PERSONA, y el sitio donde la gente
            pulsa para eso es su nombre y su cara. Los permisos y las acciones se quedan
            fuera del botón para que nada quede anidado dentro de otro control. */}
        <Button
          eventId="planning.coaches.person.open"
          eventProps={{ coachId: coach.id }}
          variant="ghost"
          size="sm"
          aria-label={interpolate(t.person_panel.open_aria, { name: coach.name })}
          onClick={() => onOpenPerson(coach.id)}
          className="-mx-2 h-auto w-auto items-start justify-start gap-4 whitespace-normal rounded-[var(--radius-lg)] px-2 py-2 text-left"
        >
          <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={44} />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {coach.name}
              </Text>
              {/* QUÉ ES, del vocabulario cerrado, y sólo después el matiz en texto libre.
                  «Fisioterapeuta» contesta «¿a quién llamo?»; «Técnica de nado» afina. */}
              {coach.professionalKind && (
                <Text as="span" size="xs" weight="medium" tone="muted">
                  {t.invite_modal.kind_options[coach.professionalKind]}
                </Text>
              )}
              {coach.role &&
                coach.role !== t.invite_modal.kind_options[coach.professionalKind ?? 'other'] && (
                  <Text as="span" size="xs" tone="faint">
                    {coach.role}
                  </Text>
                )}
            </span>
            <SportRow sports={coach.sports} labels={coach.sportLabels} />
            <Text as="span" size="xs" tone="muted" className="block">
              {meta.join(' · ')}
            </Text>
          </span>
          <Icon name="chevron-right" size={16} aria-hidden className="mt-3 shrink-0" />
        </Button>

        <AccessRow
          grants={coach.grants}
          t={t}
          coachId={coach.id}
          onOpenAccess={onOpenAccess}
          onAddGrant={onAddGrant}
          onRemoveGrant={onRemoveGrant}
          disabled={busy}
        />

        <div className="flex flex-wrap justify-end gap-2">
          {/* Abre el hilo CON esta persona, no la bandeja entera. Deja de ser un enlace y
              pasa a ser un botón porque el destino no se conoce hasta que el servidor
              devuelve (o crea) el hilo. */}
          <Button
            eventId="planning.coaches.message"
            variant="secondary"
            size="sm"
            disabled={messagingBusy}
            eventProps={{ coachId: coach.id }}
            onClick={() => onMessageCoach(coach.id)}
          >
            <Icon name="message" size={14} aria-hidden />
            {t.action_message}
          </Button>
          {/* El botón de permisos ya NO vive aquí: vive en cada línea de `AccessRow`,
              junto al ámbito al que cambia. Uno solo en el pie de la tarjeta tendría que
              adivinar cuál de las concesiones abre. */}
          <Button
            eventId="planning.coaches.end.open"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onEnd(coach.id)}
          >
            {t.action_end}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * "Ve de ti: Plan · Actividades · Métricas · Salud" con lo concedido en negro y lo
 * retirado tachado en gris. Enseñar SÓLO lo concedido escondería la mitad de la
 * información que importa: lo que un coach NO ve es tan tranquilizador como lo que ve.
 */
export function AccessRow({
  grants,
  t,
  coachId,
  onOpenAccess,
  onAddGrant,
  onRemoveGrant,
  disabled,
}: {
  grants: CoachGrant[];
  t: Dict;
  /**
   * Con estos dos, cada línea lleva su propio «Cambiar». Sin ellos la fila es de sólo
   * lectura, que es como la usa la ficha de persona.
   *
   * El botón va POR ÁMBITO y no uno por tarjeta a propósito: uno solo tendría que elegir
   * en silencio cuál de las concesiones abre, y elegiría mal en cuanto haya dos.
   */
  coachId?: string;
  onOpenAccess?: (coachId: string, grantId: string) => void;
  /** Abre el diálogo de DAR acceso a otra temporada. */
  onAddGrant?: (coachId: string) => void;
  /** Retira UNA temporada sin terminar la relación. */
  onRemoveGrant?: (coachId: string, grantId: string) => void;
  disabled?: boolean;
}) {
  if (grants.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
        <Text
          as="span"
          size="xs"
          weight="semibold"
          tone="faint"
          className="uppercase tracking-wide"
        >
          {t.access_title}
        </Text>
        <Text as="span" size="xs" tone="muted">
          {t.access_none}
        </Text>
        {/* Sin ningún ámbito TAMBIÉN se puede dar acceso: si no, a quien se le retiró
            todo no habría forma de devolverle nada sin volver a invitarlo. */}
        {coachId && onAddGrant && (
          <Button
            eventId="planning.coaches.grant.open"
            variant="ghost"
            size="sm"
            disabled={disabled}
            eventProps={{ coachId }}
            onClick={() => onAddGrant(coachId)}
            className="h-auto rounded-[var(--radius-sm)] px-2 py-0.5 normal-case"
          >
            <Icon name="plus" size={12} aria-hidden />
            {t.add_grant_modal.open}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
      {grants.map((grant) => (
        <div key={grant.id} className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {/* El ÁMBITO va delante de las chapas, no después: leído de izquierda a derecha
              la línea dice «en esta temporada, ve esto». Con las chapas primero, cada
              permiso se leía como universal hasta llegar al final de la línea. */}
          <Text
            as="span"
            size="xs"
            weight="semibold"
            tone="faint"
            className="uppercase tracking-wide"
          >
            {grant.target.kind === 'coaching'
              ? t.scope_all
              : (grant.target.seasonName ?? t.scope_undeclared)}
          </Text>
          {accessItems(grant.access, t).map((item) => (
            <span
              key={item.label}
              className={cn(
                'inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs',
                item.granted
                  ? 'bg-[color:var(--color-surface-inset)] font-semibold text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-text-faint)] line-through',
              )}
            >
              {item.granted && <Icon name="check" size={12} aria-hidden />}
              {item.label}
            </span>
          ))}
          {coachId && onOpenAccess && (
            <Button
              eventId="planning.coaches.access.open"
              variant="ghost"
              size="sm"
              disabled={disabled}
              eventProps={{ coachId, grantId: grant.id }}
              onClick={() => onOpenAccess(coachId, grant.id)}
              className="h-auto rounded-[var(--radius-sm)] px-2 py-0.5 normal-case"
            >
              <Icon name="shield" size={12} aria-hidden />
              {t.action_access}
            </Button>
          )}
          {/* QUITAR ese ámbito. No es lo mismo que apagarle los cuatro permisos: cuatro
              `false` dejan la concesión viva y se pueden volver a encender por descuido;
              retirarla lo saca de esa temporada. Y no toca la relación: sigue estando. */}
          {coachId && onRemoveGrant && (
            <Button
              eventId="planning.coaches.grant.remove"
              variant="ghost"
              size="sm"
              disabled={disabled}
              eventProps={{ coachId, grantId: grant.id }}
              aria-label={interpolate(t.add_grant_modal.remove_aria, {
                name: '',
                scopeName:
                  grant.target.kind === 'coaching'
                    ? t.scope_all
                    : (grant.target.seasonName ?? t.scope_undeclared),
              })}
              onClick={() => onRemoveGrant(coachId, grant.id)}
              className="h-auto rounded-[var(--radius-sm)] px-2 py-0.5 normal-case"
            >
              {t.add_grant_modal.remove}
            </Button>
          )}
        </div>
      ))}

      {/* ELEGIR a qué más entra. Va al final de la lista de ámbitos porque amplía
          justamente eso: lo que hay encima. */}
      {coachId && onAddGrant && (
        <Button
          eventId="planning.coaches.grant.open"
          variant="ghost"
          size="sm"
          disabled={disabled}
          eventProps={{ coachId }}
          onClick={() => onAddGrant(coachId)}
          className="h-auto w-fit rounded-[var(--radius-sm)] px-2 py-0.5 normal-case"
        >
          <Icon name="plus" size={12} aria-hidden />
          {t.add_grant_modal.open}
        </Button>
      )}
    </div>
  );
}

/** Los cuatro recursos en su orden fijo. Se enseñan SIEMPRE los cuatro: lo que alguien
 *  NO ve es tan tranquilizador como lo que ve, y esconderlo dejaría la mitad sin contar. */
function accessItems(access: CoachAccess, t: Dict) {
  return [
    { granted: access.plan, label: t.access_plan },
    { granted: access.activities, label: t.access_activities },
    { granted: access.metrics, label: t.access_metrics },
    { granted: access.health, label: t.access_health },
  ];
}

// ─── Invitación enviada ──────────────────────────────────────────────────────

function InvitedCoachRow({
  coach,
  t,
  now,
  busy,
  onResend,
  onCancel,
}: {
  coach: Coach;
  t: Dict;
  now: Date;
  busy: boolean;
  onResend: (coachId: string) => void;
  onCancel: (coachId: string) => void;
}) {
  const days = daysUntil(coach.expiresAtUtc, now);
  // Una invitación sin caducidad visible no se puede gestionar: no sabes si reenviarla
  // o si ya no sirve de nada.
  const expiry =
    days === null
      ? null
      : days < 0
        ? { label: t.expired, urgent: true }
        : days === 0
          ? { label: t.expires_today, urgent: true }
          : { label: interpolate(t.expires_in, { days }), urgent: days <= EXPIRY_WARNING_DAYS };

  return (
    <Card padding="none">
      <CardBody className="flex-row flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
              {coach.name}
            </Text>
            {coach.email && (
              <Text as="span" size="xs" tone="faint" truncate>
                {coach.email}
              </Text>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <SportRow sports={coach.sports} labels={coach.sportLabels} compact />
            <Text as="span" size="xs" tone="muted">
              {interpolate(t.invited_on, { date: formatDayMonth(coach.invitedAtUtc, now) })}
            </Text>
            {expiry && (
              <Text
                as="span"
                size="xs"
                weight={expiry.urgent ? 'semibold' : 'regular'}
                tone={expiry.urgent ? 'danger' : 'muted'}
              >
                {expiry.label}
              </Text>
            )}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            eventId="planning.coaches.invite.resend"
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => onResend(coach.id)}
          >
            {t.action_resend}
          </Button>
          <Button
            eventId="planning.coaches.end.open"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onCancel(coach.id)}
          >
            {t.action_cancel}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── Relación pasada ─────────────────────────────────────────────────────────

function PastCoachRow({
  coach,
  t,
  onReinvite,
  onOpenPerson,
}: {
  coach: Coach;
  t: Dict;
  onReinvite: () => void;
  onOpenPerson: (coachId: string) => void;
}) {
  const span = formatSpan(coach.since, coach.endedAtUtc);
  const meta = [
    coach.endedAtUtc ? interpolate(t.ended_on, { date: formatMonthYear(coach.endedAtUtc) }) : null,
    span,
    plural(coach.sessionsPlanned, t.sessions_planned_one, t.sessions_planned),
  ].filter(Boolean) as string[];

  return (
    // Historial: el mismo contenido, con menos peso. Sin fondo propio ni sombra, para
    // que no compita con lo que sí pide gestión.
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] px-4 py-3">
      <Avatar
        name={coach.name}
        avatarUrl={coach.avatarUrl ?? undefined}
        size={32}
        className="opacity-70"
      />
      <div className="min-w-0 flex-1">
        <Text as="span" size="sm" weight="semibold" tone="muted" truncate>
          {coach.name}
        </Text>
        <Text as="p" size="xs" tone="faint" className="mt-0.5">
          {[coach.sportLabels.join(' · '), ...meta].filter(Boolean).join(' · ')}
        </Text>
      </div>
      {/* La ficha de quien ya se fue SIGUE ABIERTA: sus 212 sesiones planificadas son la
          única explicación de por qué tu plan es como es, y lo que miró de ti no deja de
          haber pasado porque la relación termine. */}
      <Button
        eventId="planning.coaches.person.open"
        eventProps={{ coachId: coach.id }}
        variant="ghost"
        size="sm"
        onClick={() => onOpenPerson(coach.id)}
      >
        {t.person_panel.open}
      </Button>
      <Button eventId="planning.coaches.invite" variant="link" size="sm" onClick={onReinvite}>
        {t.action_reinvite}
      </Button>
    </div>
  );
}

// ─── Piezas compartidas ──────────────────────────────────────────────────────
//
// `SportRow`, `Avatar` y `AccessRow` se EXPORTAN para que la ficha
// (`person-detail-panel.tsx`) pinte a la persona exactamente igual que su fila. Copiarlas
// allí era la vía rápida a que la lista y la ficha acabaran diciendo cosas distintas del
// mismo permiso — y de todo lo que hay aquí, `access` es lo que menos se puede permitir
// dos versiones. Mismo precedente que `AccessToggle` en `invite-coach-modal.tsx`.

/** Baldosas del catálogo + nombres YA traducidos. El `code` no se enseña nunca. */
export function SportRow({
  sports,
  labels,
  compact,
}: {
  sports: string[];
  labels: string[];
  compact?: boolean;
}) {
  if (sports.length === 0) return null;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {sports.map((sport, i) => (
        <SportTile key={sport} sport={sport} size={compact ? 18 : 22} label={labels[i] ?? sport} />
      ))}
      <Text as="span" size="xs" weight="medium" tone="muted" truncate>
        {labels.join(' · ')}
      </Text>
    </span>
  );
}

export function Avatar({
  name,
  avatarUrl,
  size = 40,
  className,
}: {
  name: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]',
        className,
      )}
    >
      {avatarUrl && !broken ? (
        // Un avatar que no carga (CDN caída, foto borrada) dejaba un círculo gris
        // VACÍO: peor que no tener foto, porque la fila pierde la única marca que
        // distingue a una persona de otra de un vistazo. Al fallar, iniciales.
        // eslint-disable-next-line @next/next/no-img-element -- avatar remoto de CDN, sin optimizar
        <img
          src={avatarUrl}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <Text as="span" size="xs" weight="semibold" tone="strong">
          {initials}
        </Text>
      )}
    </span>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {children}
      </Text>
    </div>
  );
}

/**
 * Un error de carga es un ESTADO, no una excepción: la pantalla sigue en pie y ofrece
 * la única salida útil, reintentar (CLAUDE.md §3 — un 500 no debe tumbar la pantalla).
 */
function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {message}
      </Text>
      <Button eventId="planning.coaches.retry" variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

function CoachesSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[132px] animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
