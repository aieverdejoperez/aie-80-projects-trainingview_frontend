'use client';

// figma-frame: /business/clients
// clients-view.tsx — visual PURO de la CARTERA de clientes. Recibe ClientsViewProps;
// NO importa runtime de api/ (B8, sólo type-only del contrato).
//
// QUÉ PREGUNTA CONTESTA LA PANTALLA
//
// La versión anterior era una lista plana: nombre, plan, estado, fecha de alta. Con eso
// sólo se podía contestar «¿a quién tengo?», que es la pregunta que menos importa —esa ya
// te la sabes. Un entrenador abre su cartera para contestar otras dos:
//
//   · ¿A QUIÉN VOY A PERDER?  → riesgo de fuga, sesiones de los últimos 30 días,
//     antigüedad y fecha de renovación. Todo junto en la misma fila, porque el juicio se
//     hace comparando esas cuatro cosas y no una por una.
//   · ¿A QUIÉN PUEDO SUBIR DE PLAN? → quien entrena mucho más de lo que paga (regla en
//     lib/client-lifecycle.ts) sale marcado en su plan.
//
// Y le faltaba el CICLO DE VIDA entero: sólo existían activo / pausa / lead, así que la
// prueba y la baja eran invisibles. Ahora el embudo (lead → prueba → activo → pausa →
// baja) preside la pantalla, dice cuántos hay en cada paso Y filtra la tabla.
//
// COLOR: el punto de estado y el riesgo son lo único teñido, y sólo cuando significan
// algo (verde activo, ámbar pausa, rojo baja/riesgo alto). El lima aparece únicamente en
// el CTA de alta y en el paso del embudo seleccionado — marca y acción, nunca dato.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button, KpiStrip, TabBar, Text, tabPanelProps } from '@/shared/ui';
import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  BillingCycle,
  BusinessClient,
  ClientRisk,
  ClientStatus,
} from '../api/contracts/business-clients.contract';
import {
  LIFECYCLE_ORDER,
  RISK_COLOR,
  RISK_WEIGHT,
  STATUS_DOT,
  isUpsellCandidate,
  seniorityMonths,
  visibleRisk,
} from '../lib/client-lifecycle';
import type { ClientSort, ClientsViewProps } from './clients-view-props';

type ClientsDict = BusinessDict['clients'];

const SORTS: ClientSort[] = ['risk', 'ltv', 'renewal', 'name'];
/**
 * Clave de la pestaña «todas». El filtro por dentro es `ClientStatus | null`, pero una
 * pestaña necesita una clave de texto: se nombra aquí una vez para que el `null` no acabe
 * escrito como `'all'` suelto en tres sitios que puedan separarse.
 */
const ALL_STAGES = 'all';
/** Guion largo para las celdas sin dato. Constante para que no sea copy suelta en el JSX. */
const EMPTY_CELL = '—';

/**
 * Rejilla de la tabla, declarada UNA vez y compartida por la cabecera y todas las filas.
 * Si cada fila repartiera su ancho, la columna de cifras dejaría de estar en columna y la
 * tabla dejaría de servir para comparar, que es para lo único que existe una tabla.
 */
const ROW_GRID =
  'grid grid-cols-[minmax(180px,1.5fr)_96px_minmax(150px,1.2fr)_92px_100px_112px_76px_84px_72px] gap-3 items-center';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

function statusLabel(status: ClientStatus, t: ClientsDict): string {
  if (status === 'lead') return t.status_lead;
  if (status === 'trial') return t.status_trial;
  if (status === 'active') return t.status_active;
  if (status === 'paused') return t.status_paused;
  return t.status_churned;
}

function stageLabel(status: ClientStatus, t: ClientsDict): string {
  if (status === 'lead') return t.stage_lead;
  if (status === 'trial') return t.stage_trial;
  if (status === 'active') return t.stage_active;
  if (status === 'paused') return t.stage_paused;
  return t.stage_churned;
}

function riskLabel(risk: ClientRisk, t: ClientsDict): string {
  if (risk === 'high') return t.risk_high;
  if (risk === 'medium') return t.risk_medium;
  return t.risk_low;
}

function cycleLabel(cycle: BillingCycle, t: ClientsDict): string {
  if (cycle === 'monthly') return t.cycle_monthly;
  if (cycle === 'quarterly') return t.cycle_quarterly;
  if (cycle === 'yearly') return t.cycle_yearly;
  return t.cycle_one_off;
}

function sortLabel(sort: ClientSort, t: ClientsDict): string {
  if (sort === 'ltv') return t.sort_ltv;
  if (sort === 'renewal') return t.sort_renewal;
  if (sort === 'name') return t.sort_name;
  return t.sort_risk;
}

/**
 * Antigüedad compacta: «1a 7m». Sin espacio entre la cifra y la unidad — con él («1 a 7 m»)
 * la «a» de año se lee como preposición y la celda deja de entenderse de un vistazo.
 */
function seniorityLabel(joinedAtUtc: string, now: Date, t: ClientsDict): string {
  const months = seniorityMonths(joinedAtUtc, now);
  if (months < 12) return `${months}${t.months_abbr}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest === 0 ? `${years}${t.years_abbr}` : `${years}${t.years_abbr} ${rest}${t.months_abbr}`;
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ClientsView({
  clients,
  summary,
  currency,
  loading,
  error,
  onOpen,
  onCreate,
}: ClientsViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).clients;
  // Reloj congelado al montar: todas las antigüedades de la tabla se miden con la misma vara.
  const [now] = useState(() => new Date());
  const [stage, setStage] = useState<ClientStatus | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ClientSort>('risk');

  /** Valor acumulado de la cartera y candidatos a subida: derivados, no vienen del backend. */
  const totalLtvCents = useMemo(
    () => clients.reduce((acc, c) => acc + c.lifetimeValueCents, 0),
    [clients],
  );
  const upsellCount = useMemo(() => clients.filter(isUpsellCandidate).length, [clients]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = clients.filter((client) => {
      if (stage !== null && client.status !== stage) return false;
      if (needle === '') return true;
      return (
        client.name.toLowerCase().includes(needle) ||
        client.email.toLowerCase().includes(needle) ||
        (client.plan ?? '').toLowerCase().includes(needle)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'ltv') return b.lifetimeValueCents - a.lifetimeValueCents;
      if (sort === 'name') return a.name.localeCompare(b.name, 'es');
      if (sort === 'renewal') {
        // Sin fecha de renovación no hay nada que vigilar: al final de la lista.
        const av = a.renewsOnUtc === null ? Number.POSITIVE_INFINITY : Date.parse(a.renewsOnUtc);
        const bv = b.renewsOnUtc === null ? Number.POSITIVE_INFINITY : Date.parse(b.renewsOnUtc);
        return av - bv;
      }
      // Orden por defecto: primero el riesgo alto y, a igualdad, el cliente más valioso.
      const weight = RISK_WEIGHT[a.churnRisk] - RISK_WEIGHT[b.churnRisk];
      return weight !== 0 ? weight : b.lifetimeValueCents - a.lifetimeValueCents;
    });
  }, [clients, stage, query, sort]);

  return (
    <div
      data-page-id="PAGE-R030-business-clients"
      data-figma-frame="R030"
      className="mx-auto flex w-full max-w-[1440px] flex-col gap-4"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <Text size="sm" tone="muted">
            {t.subtitle}
          </Text>
        </div>
        <Button eventId="business.clients.new" variant="primary" size="sm" onClick={onCreate}>
          {t.new_client}
        </Button>
      </header>

      {loading ? (
        <ClientsSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : clients.length === 0 ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          {/* Las cuatro cifras que resumen la cartera. Dos miran al dinero y dos al trabajo.
              ERA una rejilla `md:grid-cols-4` de `gap-px` sobre fondo de borde: el filete lo
              dibujaba el hueco, así que por debajo de `md` las cuatro celdas se partían en dos
              filas de dos y la última quedaba estirada a media pantalla para enseñar un número.
              La banda compartida reparte cuando caben y DESLIZA cuando no, así que nunca hay
              fila huérfana; y el marco deja de vivir en el hueco, que era un filete que sólo
              existía por accidente del `gap`. */}
          <KpiStrip
            ariaLabel={t.title}
            items={[
              {
                key: 'mrr',
                label: t.summary_mrr,
                value: formatMoney(summary?.mrrCents ?? 0, currency),
              },
              {
                key: 'ltv',
                label: t.summary_ltv,
                value: formatMoney(totalLtvCents, currency),
              },
              {
                key: 'at_risk',
                label: t.summary_at_risk,
                // El rojo sobrevive a la migración porque es la ÚNICA mala noticia de la
                // banda y es sobre la que hay que actuar hoy; el criterio de la pieza es
                // exactamente ese («sólo se tiñe la mala noticia»).
                value:
                  (summary?.atRisk ?? 0) > 0 ? (
                    <span style={{ color: 'var(--color-danger)' }}>{summary?.atRisk ?? 0}</span>
                  ) : (
                    String(summary?.atRisk ?? 0)
                  ),
              },
              {
                key: 'upsell',
                label: t.summary_upsell,
                value: String(upsellCount),
              },
            ]}
          />

          {/* El embudo. Además de contar, FILTRA: es el índice de la tabla de abajo — y eso
              es justo lo que hace una pestaña, no un filtro (uno solo a la vez, y el bloque
              de debajo cambia entero).
              ERAN píldoras de borde lima con `bg-primary-soft`: gastaban el color de MARCA
              en decir «estás aquí», que es lo que el relieve de la cápsula ya dice, y en esta
              pantalla el lima tiene un trabajo —el CTA de alta— con el que competía. Y el
              punto de color de cada paso se cae: el rótulo YA nombra el estado, así que el
              punto sólo repetía en color lo que la palabra dice mejor. */}
          <section className="flex flex-col gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
                  {t.funnel_title}
                </span>
                <TabBar
                  id="clients"
                  ariaLabel={t.funnel_title}
                  eventId="business.clients.tab.select"
                  value={stage ?? ALL_STAGES}
                  onChange={(key) => setStage(key === ALL_STAGES ? null : key)}
                  tabs={[
                    {
                      key: ALL_STAGES,
                      label: t.funnel_all,
                      count: summary?.total ?? clients.length,
                    },
                    ...LIFECYCLE_ORDER.map((status) => ({
                      key: status,
                      label: stageLabel(status, t),
                      count: summary
                        ? summary[status]
                        : clients.filter((c) => c.status === status).length,
                    })),
                  ]}
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="flex h-8 items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-3">
                  <Search size={13} className="text-[color:var(--color-label)]" aria-hidden />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t.search_placeholder}
                    aria-label={t.search_label}
                    className="w-[210px] bg-transparent text-xs text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)]"
                  />
                </label>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as ClientSort)}
                  aria-label={t.sort_label}
                  className="h-8 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-xs font-semibold text-[color:var(--color-text-strong)] outline-none"
                >
                  {SORTS.map((option) => (
                    <option key={option} value={option}>
                      {sortLabel(option, t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* La tabla ES el panel del embudo: cambiar de paso la cambia entera. Sin este par
              declarado, un lector de pantalla anuncia «pestaña 2 de 6» y luego no puede decir
              qué región acabó de cambiar. */}
          <section
            {...tabPanelProps('clients', stage ?? ALL_STAGES)}
            className="overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
          >
            <div className="overflow-x-auto">
              <div className="min-w-[1080px]">
                <div
                  className={cn(
                    ROW_GRID,
                    'border-b border-[color:var(--color-border)] px-4 py-2 font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]',
                  )}
                >
                  <span>{t.col_client}</span>
                  <span>{t.col_status}</span>
                  <span>{t.col_plan}</span>
                  <span className="text-right">{t.col_seniority}</span>
                  <span className="text-right">{t.col_ltv}</span>
                  <span className="text-right">{t.col_renews}</span>
                  <span className="text-right">{t.col_activity}</span>
                  <span>{t.col_risk}</span>
                  <span />
                </div>

                {visible.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-[color:var(--color-text-muted)]">
                    {t.empty_filtered}
                  </p>
                ) : (
                  <ul>
                    {visible.map((client) => (
                      <ClientRow
                        key={client.id}
                        client={client}
                        currency={currency}
                        now={now}
                        t={t}
                        onOpen={onOpen}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

// ─── Piezas ────────────────────────────────────────────────────────────────

function ClientRow({
  client,
  currency,
  now,
  t,
  onOpen,
}: {
  client: BusinessClient;
  currency: string;
  now: Date;
  t: ClientsDict;
  onOpen: (client: BusinessClient) => void;
}) {
  const risk = visibleRisk(client);
  const upsell = isUpsellCandidate(client);

  return (
    <li
      className={cn(
        ROW_GRID,
        'border-b border-[color:var(--color-border-soft)] px-4 py-2 transition-colors last:border-b-0 hover:bg-[color:var(--color-surface-inset)]',
      )}
    >
      {/* Cliente */}
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-2xs font-bold text-[color:var(--color-text-strong)]"
        >
          {initials(client.name)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
            {client.name}
          </span>
          <span className="truncate text-2xs leading-tight text-[color:var(--color-text-muted)]">
            {client.email}
          </span>
        </span>
      </span>

      {/* Estado */}
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2 py-1 text-3xs font-bold text-[color:var(--color-text-strong)]">
        <span
          aria-hidden
          className="size-1.5 rounded-full"
          style={{ background: STATUS_DOT[client.status] }}
        />
        {statusLabel(client.status, t)}
      </span>

      {/* Plan + precio normalizado. El upsell se marca aquí, que es donde se decide. */}
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-xs font-semibold text-[color:var(--color-text-strong)]">
            {client.plan ?? t.no_plan}
          </span>
          {upsell && (
            <ArrowUpRight
              size={12}
              aria-label={t.upsell_label}
              style={{ color: 'var(--color-success)' }}
              className="shrink-0"
            />
          )}
        </span>
        {client.planPriceCents !== null && client.billingCycle !== null && (
          <span className="truncate text-2xs text-[color:var(--color-text-muted)]">
            {`${formatMoney(client.planPriceCents, currency)} ${cycleLabel(client.billingCycle, t)}`}
          </span>
        )}
      </span>

      {/* Antigüedad */}
      <span className="text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
        {seniorityLabel(client.joinedAtUtc, now, t)}
      </span>

      {/* Valor total (LTV) — la cifra por la que se ordena la cartera cuando toca vender. */}
      <span className="text-right text-[13px] font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
        {client.lifetimeValueCents > 0
          ? formatMoney(client.lifetimeValueCents, currency)
          : EMPTY_CELL}
      </span>

      {/* Renovación */}
      <span className="text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
        {client.renewsOnUtc === null ? EMPTY_CELL : shortDate(client.renewsOnUtc)}
      </span>

      {/* Sesiones últimos 30 días: la evidencia detrás del riesgo. */}
      <span
        className="text-right text-xs font-semibold tabular-nums"
        style={{
          // Cero sesiones en un mes en un cliente vivo es la señal más barata de fuga.
          color:
            client.sessionsLast30 === 0 &&
            (client.status === 'active' || client.status === 'paused')
              ? 'var(--color-danger)'
              : 'var(--color-text-muted)',
        }}
      >
        {client.sessionsLast30}
      </span>

      {/* Riesgo de fuga */}
      <span className="flex items-center gap-1.5 text-2xs font-semibold">
        {risk === null ? (
          <span className="text-[color:var(--color-label)]">{EMPTY_CELL}</span>
        ) : (
          <>
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ background: RISK_COLOR[risk] }}
            />
            <span
              style={{
                color: risk === 'low' ? 'var(--color-text-muted)' : RISK_COLOR[risk],
              }}
            >
              {riskLabel(risk, t)}
            </span>
          </>
        )}
      </span>

      <Button
        eventId="business.clients.open"
        eventProps={{ clientId: client.id }}
        variant="ghost"
        size="sm"
        onClick={() => onOpen(client)}
        className="justify-self-end"
      >
        {t.open}
      </Button>
    </li>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ClientsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-[74px] animate-pulse rounded-[14px] bg-[color:var(--color-surface-inset)]" />
      <div className="h-[56px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
      <div className="flex flex-col gap-px overflow-hidden rounded-[16px] border border-[color:var(--color-border)]">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="h-[52px] animate-pulse bg-[color:var(--color-surface-inset)]" />
        ))}
      </div>
    </div>
  );
}
