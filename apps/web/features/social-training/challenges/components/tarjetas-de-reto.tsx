'use client';

// LAS TARJETAS DE RETO — Figma S7, `19150:7866` (en marcha) y las de «Retos abiertos».
//
// ─────────────────────────────────────────────────────────────────────────────
// SALEN DEL VIEW PORQUE EL VIEW YA NO CABÍA
//
// La pantalla pasó de tres bloques a seis (liga, retos, patrocinados, cabecera con dos
// acciones, tabla, crear). El límite del proyecto son 400 líneas por fichero, y un fichero
// que se pasa se parte por donde tiene junta: las tarjetas son la junta.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE LA TARJETA EN MARCHA GANA RESPECTO A LO QUE HABÍA
//
// El nodo escribe tres cosas que antes no se pintaban «porque no están en el contrato».
// Ahora están, y son las tres que responden a por qué alguien mira un reto:
//
//   «4º de 22»                          → `rank`, cómo voy
//   «Racha viva»                        → `streakAlive`
//   «Insignia + dorsal para la marcha»  → `reward`, qué me llevo
//
// Los tres siguen siendo opcionales de verdad: un reto de racha NO clasifica y ahí se
// escribe «Sin clasificación», que es un estado del propio Figma, no un hueco.

import { Icon } from '@/components/ui/icon';
import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, CardBody, Text } from '@/shared/ui';
import type { ChallengeMetric, TrainingChallenge } from '../api/contracts/challenges.contract';
import { ICONO_METRICA, cantidad, colorBarra, miles, plazoHasta, porcentaje } from '../lib/reto';

export function Rejilla({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

export function Caja({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      {children}
    </div>
  );
}

export function Chip({
  children,
  tono = 'neutro',
}: {
  children: React.ReactNode;
  tono?: 'neutro' | 'aviso' | 'logro';
}) {
  const estilo =
    tono === 'aviso'
      ? 'bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]'
      : tono === 'logro'
        ? // LIMA PÁLIDO CON TINTA OLIVA. Nunca lima sobre lima.
          'bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]'
        : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]';
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium ${estilo}`}
    >
      {children}
    </span>
  );
}

function Tesela({ metrica }: { metrica: ChallengeMetric }) {
  return (
    <span
      className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
      aria-hidden="true"
    >
      <Icon name={ICONO_METRICA[metrica]} size={17} />
    </span>
  );
}

function Datos({ reto, plazo }: { reto: TrainingChallenge; plazo: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Chip>
        {miles(reto.participantCount)}{' '}
        {reto.participantCount === 1 ? 'participante' : 'participantes'}
      </Chip>
      {plazo ? <Chip tono={plazo === 'Terminado' ? 'neutro' : 'aviso'}>{plazo}</Chip> : null}
    </div>
  );
}

function enlaceAlReto(id: string): string {
  return ROUTES.app.socialTraining.challenges.byChallenge().replace('[challengeId]', id);
}

// ── Reto en marcha (`19150:7867`) ────────────────────────────────────────────

export function TarjetaEnMarcha({ reto }: { reto: TrainingChallenge }) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  const pct = porcentaje(reto.progress, reto.goal);
  const plazo = plazoHasta(reto.endAtUtc);

  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-center gap-3">
          <Tesela metrica={reto.metric} />
          <Link
            href={enlaceAlReto(reto.id)}
            data-event-id="social.community.challenge.open"
            className="min-w-0 flex-1 rounded-[var(--radius-sm)] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
          >
            <Text as="h3" size="base" weight="bold" tone="strong" family="display" truncate>
              {reto.name}
            </Text>
          </Link>
        </div>

        {pct === null ? (
          <Text as="p" size="xs" tone="muted">
            {t.retos_sin_avance}
          </Text>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {/* La meta manda la escala: si no, «0 m / 120 km». */}
                {cantidad(reto.progress ?? 0, reto.unit, reto.goal)} /{' '}
                {cantidad(reto.goal, reto.unit)}
              </Text>
              <Text as="span" size="sm" tone="muted">
                {pct}%
              </Text>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Avance del reto ${reto.name}`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out"
                style={{ width: `${pct}%`, backgroundColor: colorBarra(pct) }}
              />
            </div>
          </div>
        )}

        {/* CÓMO VOY Y CUÁNTO QUEDA (`19150:7883`). «Sin clasificación» es un estado del
				    nodo, no un hueco: hay retos que no clasifican a nadie. */}
        <div className="flex flex-wrap gap-2">
          <Chip tono={typeof reto.rank === 'number' ? 'logro' : 'neutro'}>
            {typeof reto.rank === 'number'
              ? `${reto.rank}º de ${miles(reto.participantCount)}`
              : 'Sin clasificación'}
          </Chip>
          {reto.streakAlive ? <Chip tono="logro">Racha viva</Chip> : null}
          {plazo ? <Chip tono={plazo === 'Terminado' ? 'neutro' : 'aviso'}>{plazo}</Chip> : null}
        </div>

        {/* QUÉ ME LLEVO (`19150:7887`) */}
        {reto.reward ? (
          <div className="flex items-center gap-2">
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
              aria-hidden
            >
              <Icon name="ticket" size={13} />
            </span>
            <Text as="p" size="xs" tone="muted" className="min-w-0 flex-1">
              {reto.reward}
            </Text>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

// ── Reto abierto ─────────────────────────────────────────────────────────────

export function TarjetaAbierto({
  reto,
  ocupado,
  onJoin,
}: {
  reto: TrainingChallenge;
  ocupado: boolean;
  onJoin: (reto: TrainingChallenge) => void;
}) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  const plazo = plazoHasta(reto.endAtUtc);
  const terminado = plazo === 'Terminado';

  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-start gap-3">
          <Tesela metrica={reto.metric} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Link
              href={enlaceAlReto(reto.id)}
              data-event-id="social.community.challenge.open"
              className="rounded-[var(--radius-sm)] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              <Text as="h3" size="base" weight="bold" tone="strong" family="display">
                {reto.name}
              </Text>
            </Link>
            <Text as="p" size="xs" tone="muted">
              La meta son {cantidad(reto.goal, reto.unit)}.
            </Text>
          </div>
        </div>

        <Datos reto={reto} plazo={plazo} />

        {reto.reward ? (
          <Text as="p" size="xs" tone="muted">
            Quien lo termina se lleva: {reto.reward}
          </Text>
        ) : null}

        <Button
          eventId="social.challenge.join"
          size="sm"
          className="w-full normal-case"
          loading={ocupado}
          disabled={terminado}
          onClick={() => onJoin(reto)}
        >
          {t.retos_apuntarme}
        </Button>
      </CardBody>
    </Card>
  );
}
