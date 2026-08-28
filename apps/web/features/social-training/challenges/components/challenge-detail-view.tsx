'use client';

// Detalle de un reto — Figma S8 (`19151:7807`).
//
// ─────────────────────────────────────────────────────────────────────────────
// EL AGUJERO QUE TAPA
//
// NO EXISTÍA. La lista de retos no tenía un solo enlace: pulsar un reto no llevaba a
// ninguna parte, así que la única forma de saber algo más de uno era no saberlo. Esta es
// la pantalla a la que ahora lleva.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA CIFRA QUE DE VERDAD IMPORTA, Y QUE SALE DE LOS DATOS QUE YA HAY
//
// Quien abre un reto viene a preguntar UNA cosa: «¿llego?». El S8 la contesta con «te
// faltan 144 km» y «Necesitas 12 km/día», y ninguna de las dos necesita un campo nuevo:
// lo que falta es `goal - progress`, y el ritmo es eso entre los días que quedan
// (`endAtUtc`). Está en `lib/reto.ts` con sus tres casos en los que NO se dice nada
// —sin avance informado, ya conseguido, o plazo terminado—, porque un «necesitas 12
// km/día» sobre un reto que acabó ayer es peor que no decir nada.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE EL S8 TIENE Y AQUÍ NO ESTÁ, CON SU MOTIVO
//
// `TrainingChallenge` es `{ id, name, metric, goal, unit, participantCount, joined,
// startAtUtc, endAtUtc, progress }`. Diez campos. Todo lo demás del S8 necesita datos que
// no existen en ningún contrato ni endpoint (barrido hecho sobre `Endpoints/`):
//
//   · «Vas 4º de 22» — hay participantes, NO hay puesto. Se dice cuántos participan, que
//     es lo que sí se sabe; inventar el puesto es la mentira más fácil de esta pantalla.
//   · «TU RITMO DÍA A DÍA» (18 barras) — no hay avance por día, sólo el acumulado.
//   · «CÓMO VAN LOS QUE SIGUES» — no hay clasificación ni avance de otras personas.
//   · «LO QUE ESTÁ PASANDO EN EL RETO» — no hay actividad por reto.
//   · «FOTOS QUE HA SUBIDO LA GENTE» — no hay fotos en ningún contrato del módulo.
//   · PREMIOS, REGLAS, TU EQUIPO e INVITAR — ni premios, ni reglas, ni equipos, ni
//     invitación a un reto. Cuatro bloques, cero campos.
//   · «Estás dentro · salir» — `POST challenges/{id}/join` existe; NO existe salir. El
//     botón dice que ya estás dentro y no promete una puerta que no hay.

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, CardBody, Text, WidgetVacio } from '@/shared/ui';
import {
  ICONO_METRICA,
  cantidad,
  colorBarra,
  miles,
  plazoHasta,
  porcentaje,
  ritmoNecesario,
} from '../lib/reto';
import type { ChallengeDetailViewProps } from './challenge-detail-view-props';

export function ChallengeDetailView({
  reto,
  loading,
  error,
  noEncontrado,
  uniendose,
  onUnirse,
  onRetry,
}: ChallengeDetailViewProps) {
  if (loading) return <Esqueleto />;

  // «No existe» y «no ha cargado» piden cosas distintas: volver a la lista o reintentar.
  // Con un solo estado, la pantalla ofrecería el botón equivocado la mitad de las veces.
  if (noEncontrado) {
    return (
      <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
        <WidgetVacio
          icono="trophy"
          titulo="Este reto ya no está"
          instruccion="Puede que haya terminado o que quien lo organizaba lo haya quitado. En la lista de retos verás los que siguen abiertos."
          accion="Ver los retos"
          href={ROUTES.app.socialTraining.challenges()}
        />
      </div>
    );
  }

  if (error || !reto) return <Averia onRetry={onRetry} />;

  const pct = porcentaje(reto.progress, reto.goal);
  const plazo = plazoHasta(reto.endAtUtc);
  const ritmo = ritmoNecesario(reto.progress, reto.goal, reto.endAtUtc);
  const terminado = plazo === 'Terminado';

  return (
    <div
      data-page-id="PAGE-social-training-challenge-detail"
      data-figma-frame="19151:7807"
      className="flex flex-col gap-3.5"
    >
      <Volver />

      {/* ── Cabecera oscura, como el S8 ────────────────────────────────────── */}
      <section
        data-component-id="CMP-S8-Cabecera"
        className="flex flex-col gap-4 rounded-[var(--radius-xl)] bg-[color:var(--color-text-strong)] px-5 py-5 lg:flex-row lg:items-start"
      >
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface)]/12 text-[color:var(--color-surface)]"
          aria-hidden="true"
        >
          <Icon name={ICONO_METRICA[reto.metric]} size={22} />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <ChipOscuro tono="lima">{plazo || 'Sin fecha de fin'}</ChipOscuro>
            <ChipOscuro>{rango(reto.startAtUtc, reto.endAtUtc)}</ChipOscuro>
          </div>

          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[color:var(--color-surface)]">
            {reto.name}
          </h1>

          {/* PARTICIPANTES, NO PUESTO. El S8 pone «Vas 4º de 22»: el puesto no está
					    en el contrato y es la mentira más fácil de esta pantalla. */}
          <p className="text-xs font-medium text-[color:var(--color-surface)]/70">
            {miles(reto.participantCount)}{' '}
            {reto.participantCount === 1 ? 'persona apuntada' : 'personas apuntadas'}
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-col items-start gap-2 lg:w-[300px] lg:items-end">
          {pct === null ? (
            <p className="text-xs font-medium text-[color:var(--color-surface)]/70">
              Este reto todavía no informa de tu avance.
            </p>
          ) : (
            <>
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-extrabold leading-none text-[color:var(--color-primary)]">
                  {cantidad(reto.progress ?? 0, reto.unit)}
                </span>
                <span className="text-sm font-semibold text-[color:var(--color-surface)]/70">
                  / {cantidad(reto.goal, reto.unit)}
                </span>
              </p>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface)]/20"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Avance del reto: ${pct} %`}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: colorBarra(pct) }}
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {/* «Estás dentro» es un ESTADO, no un botón: `POST challenges/{id}/join`
						    existe, salir NO. Un botón «salir» que no sale es peor que no
						    tenerlo. */}
            {reto.joined ? (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[color:var(--color-on-primary)]">
                <Icon name="check" size={13} />
                Ya estás dentro
              </span>
            ) : (
              <Button
                eventId="social.community.challenge.join"
                eventProps={{ challengeId: reto.id }}
                variant="ghost"
                size="sm"
                loading={uniendose}
                disabled={terminado}
                title={terminado ? 'Este reto ya ha terminado' : undefined}
                onClick={() => onUnirse(reto.id)}
                className="rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] font-bold text-[color:var(--color-on-primary)]"
              >
                Apuntarme
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* ── ¿Llego? ────────────────────────────────────────────────────────── */}
      {ritmo ? (
        <Card className="border-none ring-1 ring-[color:var(--color-card-border)]">
          <CardBody className="gap-2.5 px-4 py-3.5">
            <Text
              as="h2"
              size="xs"
              weight="semibold"
              className="uppercase tracking-wide text-[color:var(--color-label)]"
            >
              Para llegar
            </Text>
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Dato valor={cantidad(ritmo.falta, reto.unit)} rotulo="Te falta" />
              <Dato
                valor={`${cantidad(Number(ritmo.porDia.toFixed(ritmo.porDia < 10 ? 1 : 0)), reto.unit)} / día`}
                rotulo="Ritmo necesario"
              />
              <Dato
                valor={`${miles(ritmo.dias)} ${ritmo.dias === 1 ? 'día' : 'días'}`}
                rotulo="Tiempo que queda"
              />
            </div>
            <Text as="p" size="xs" tone="muted">
              Sale de tu avance y de la fecha de fin. No cuenta lo que tengas planificado y todavía
              no hayas hecho.
            </Text>
          </CardBody>
        </Card>
      ) : null}

      {/* ── Lo que el S8 promete y no hay ──────────────────────────────────── */}
      <Card className="border-none ring-1 ring-[color:var(--color-card-border)]">
        <CardBody className="gap-2 px-4 py-3.5">
          <Text
            as="h2"
            size="xs"
            weight="semibold"
            className="uppercase tracking-wide text-[color:var(--color-label)]"
          >
            Todavía no disponible
          </Text>
          {/* SE DICE, no se rellena. El Figma dibuja seis bloques más —tu ritmo día a
					    día, cómo van los que sigues, la actividad del reto, las fotos, los
					    premios y las reglas— y ninguno tiene de dónde salir. Un hueco declarado
					    es información; seis bloques inventados, no. */}
          <Text as="p" size="xs" tone="muted" className="leading-relaxed">
            La clasificación, tu ritmo día a día, la actividad del reto y las fotos de quien
            participa llegarán cuando el servidor las guarde. De momento este reto sabe tu avance,
            cuánta gente hay dentro y cuándo termina.
          </Text>
        </CardBody>
      </Card>
    </div>
  );
}

// ── Piezas ───────────────────────────────────────────────────────────────────

function Volver() {
  return (
    <Link
      href={ROUTES.app.socialTraining.challenges()}
      data-event-id="social.community.challenge.open"
      className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
    >
      <Icon name="chevron" size={13} className="rotate-180" />
      Todos los retos
    </Link>
  );
}

/** «Del 1 al 30 de noviembre», la franja tal y como la escribe el S8. */
function rango(inicioIso: string, finIso: string): string {
  const inicio = new Date(inicioIso);
  const fin = new Date(finIso);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return '';

  const mismoMes =
    inicio.getMonth() === fin.getMonth() && inicio.getFullYear() === fin.getFullYear();

  const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric' });
  const diaMes = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
  });

  // Dentro del mismo mes no se repite el nombre del mes: «del 1 al 30 de noviembre», no
  // «del 1 de noviembre al 30 de noviembre».
  return mismoMes
    ? `Del ${dia.format(inicio)} al ${diaMes.format(fin)}`
    : `Del ${diaMes.format(inicio)} al ${diaMes.format(fin)}`;
}

function ChipOscuro({
  children,
  tono = 'neutro',
}: {
  children: React.ReactNode;
  tono?: 'neutro' | 'lima';
}) {
  return (
    <span
      className={
        tono === 'lima'
          ? // Lima con tinta oscura, nunca al revés.
            'inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-2.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-[color:var(--color-on-primary)]'
          : 'inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-surface)]/15 px-2.5 py-0.5 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-surface)]/80'
      }
    >
      {children}
    </span>
  );
}

function Dato({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-display text-lg font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
        {valor}
      </span>
      <span className="text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
        {rotulo}
      </span>
    </div>
  );
}

function Averia({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-10 text-center">
      <span
        className="flex size-11 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]"
        aria-hidden="true"
      >
        <Icon name="alert-triangle" size={20} />
      </span>
      <Text as="p" size="sm" weight="bold" tone="strong" family="display">
        El reto no ha cargado
      </Text>
      <Button variant="ghost" size="sm" eventId="social.community.scope" onClick={onRetry}>
        <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-on-primary)]">
          Reintentar
        </span>
      </Button>
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden="true">
      <div className="h-[170px] animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]" />
      <div className="h-[110px] animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]" />
    </div>
  );
}
