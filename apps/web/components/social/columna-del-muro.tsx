'use client';

// La columna derecha del muro — Figma S1 (19135:7401).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ VIVE EN `components/` Y NO EN LA FEATURE
//
// Junta DOS features: el muro es `features/feed` y lo que se pinta aquí —retos y
// quedadas— es `features/social-training`. El guard B1 prohíbe que una feature importe de
// otra, y con razón: son dos dominios. El sitio donde dos features se juntan es la capa de
// composición, que es esta. Mismo patrón que
// `components/coaches/my-coaches-with-messaging.tsx`.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FIGMA PIDE CUATRO BLOQUES. AQUÍ HAY DOS, Y SE DICE POR QUÉ
//
//   · «Sugerencias para ti» (3 personas + Seguir) — SÍ. El contrato del muro declara
//     `suggestions` (quién es, POR QUÉ se sugiere, si ya la sigo) y
//     `POST feed/suggestions/{id}/follow` alterna el seguimiento y persiste.
//   · «Tu semana en social» (ánimos · comentarios · seguidores) — SÍ. Son tres agregados
//     MÍOS y viajan en `weekInSocial`, dentro de la respuesta del muro.
//   · «Retos activos» con su barra — SÍ. `progress`, `goal`, `unit` y `joined` son reales.
//   · «Próxima quedada» — SÍ. `startAtUtc`, `location`, `attendeeCount` y `attending` son
//     reales.
//
// La columna entera desaparece SOLO si no hay ninguno de los cuatro. El corte miraba
// únicamente retos y quedadas —que vienen de OTRA feature—, así que sin retos apuntados se
// llevaba por delante las sugerencias y la semana aunque el muro ya hubiera respondido con
// las dos. Un bloque con dato que no se pinta porque otra consulta viene vacía es
// exactamente el fallo que se lee como éxito: la pantalla no da ningún error.

import { useFeedQuery, useFollowSuggestionMutation } from '@/features/feed';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { Icon } from '@/components/ui/icon';
import { AvatarPersona } from '@/features/feed/components/avatar-persona';
import { useTrainingChallengesQuery } from '@/features/social-training/challenges/api/queries/use-challenges';
import {
  useRsvpEventMutation,
  useTrainingEventsQuery,
} from '@/features/social-training/events/api/queries/use-events';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, CardBody, SportTile, Text } from '@/shared/ui';

export function ColumnaDelMuro() {
  const retos = useTrainingChallengesQuery();
  const muro = useFeedQuery();
  const semana = muro.data?.weekInSocial;
  const sugerencias = muro.data?.suggestions ?? [];
  const seguir = useFollowSuggestionMutation({
    // Se recarga el muro: sin esto el boton se pulsa, el servidor apunta el seguimiento, y
    // la fila sigue diciendo «Seguir» hasta que alguien recargue.
    onSuccess: () => clienteDeConsultas.invalidateQueries({ queryKey: ['feed'] }),
  });
  const quedadas = useTrainingEventsQuery();
  const clienteDeConsultas = useQueryClient();
  const apuntarse = useRsvpEventMutation({
    // La lista vuelve a pedirse para que «Me apunto» pase a «Vas» y el recuento suba.
    onSuccess: () =>
      clienteDeConsultas.invalidateQueries({
        queryKey: ['social-training', 'events'],
      }),
  });

  const enMarcha = useMemo(
    () => (retos.data?.items ?? []).filter((c) => c.joined && typeof c.progress === 'number'),
    [retos.data],
  );

  // La PRÓXIMA, no la primera de la lista: el orden que llega no está garantizado y
  // enseñar como «próxima» una quedada que ya pasó es de las cosas que más molestan.
  const proxima = useMemo(() => {
    const ahora = Date.now();
    return (quedadas.data?.items ?? [])
      .filter((e) => new Date(e.startAtUtc).getTime() >= ahora)
      .sort((a, b) => new Date(a.startAtUtc).getTime() - new Date(b.startAtUtc).getTime())
      .at(0);
  }, [quedadas.data]);

  if (enMarcha.length === 0 && !proxima && sugerencias.length === 0 && !semana) return null;

  return (
    // EL CARRIL ACOMPAÑA AL SCROLL.
    //
    // En el nodo S1 la barra lleva CUATRO bloques y llega casi tan abajo como la columna de
    // publicaciones. Aquí lleva los cuatro. Aun así se fija: cada bloque depende de su
    // propia consulta y cualquiera puede venir vacío, y sin fijarla la columna se queda
    // corta y debajo aparece un vacío blanco largo mientras el muro sigue bajando.
    // `top-4` respeta la cabecera pegajosa de la aplicación.
    <aside
      className="flex flex-col gap-5 lg:sticky lg:top-4 lg:self-start"
      aria-label="Tu actividad social"
    >
      {/* EL ORDEN ES EL DEL NODO (`19135:7472`), y no lo era.
			    Medido el 30-08-2026 contra el Figma: la barra va
			      1 · Sugerencias para ti (`19137:7531`)
			      2 · Tu semana en social (`19137:7559`)
			      3 · Retos activos      (`19137:7573`)
			      4 · Proxima quedada    (`19137:7595`)
			    y aqui salia con los retos los primeros. Es de las cosas que hacen que una
			    pantalla «no se parezca» aunque no falte ni una pieza: el orden es diseño. */}
      {/* «SUGERENCIAS PARA TI» (`19137:7531`) — el PRIMER bloque de la barra en el nodo.
			    No existia, y ahora existe: el contrato del muro declara `suggestions` con quien es,
			    por que se sugiere y si ya la sigo, y `POST feed/suggestions/{id}/follow` alterna el
			    seguimiento. Un boton «Seguir» que no sigue a nadie no es una sugerencia. */}
      {sugerencias.length > 0 ? (
        <BloqueDeLaBarra titulo="Sugerencias para ti">
          {sugerencias.map((s) => (
            <FilaDeSugerencia
              key={s.id}
              persona={s}
              ocupado={seguir.isPending && seguir.variables === s.id}
              onSeguir={() => seguir.mutate(s.id)}
            />
          ))}
        </BloqueDeLaBarra>
      ) : null}

      {/* «TU SEMANA EN SOCIAL» (`19137:7559`) — tres cifras de 94x52 y el pie con la mejor
			    publicacion. Aqui no estaba porque «no hay dato de seguidores»: cierto para la
			    LISTA, falso para el recuento. Son tres agregados MIOS —animos que he dado,
			    comentarios que he escrito, gente que me ha empezado a seguir— y viajan en la
			    respuesta del muro, que es la que sabe de quien lo compone.
			
			    Contarlos desde los items del muro daria los de OTRA gente: un numero distinto
			    con el mismo nombre, que es la clase de error que se lee bien y miente. */}
      {semana ? (
        <BloqueDeLaBarra titulo="Tu semana en social">
          <div className="grid grid-cols-3 gap-2">
            <CifraDeLaSemana valor={semana.kudos} rotulo="ánimos" />
            <CifraDeLaSemana valor={semana.comments} rotulo="comentarios" />
            <CifraDeLaSemana valor={semana.followers} rotulo="seguidores" />
          </div>
          {semana.topPost ? (
            <Text as="p" size="xs" tone="muted">
              Tu mejor publicación: {semana.topPost}
            </Text>
          ) : null}
        </BloqueDeLaBarra>
      ) : null}

      {enMarcha.length > 0 ? (
        <BloqueDeLaBarra
          titulo="Retos activos"
          accion={{
            rotulo: 'Ver todos',
            href: ROUTES.app.socialTraining.challenges(),
          }}
        >
          {enMarcha.slice(0, 3).map((reto) => (
            <FilaDeReto key={reto.id} reto={reto} />
          ))}
        </BloqueDeLaBarra>
      ) : null}

      {proxima ? (
        <BloqueDeLaBarra titulo="Próxima quedada">
          <div className="flex items-start gap-3">
            <CapsulaDeFecha iso={proxima.startAtUtc} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Text as="p" size="sm" weight="bold" tone="strong" family="display">
                {proxima.name}
              </Text>
              <Text as="p" size="xs" tone="muted">
                {[hora(proxima.startAtUtc), proxima.location].filter(Boolean).join(' · ')}
              </Text>
            </div>
            <SportTile sport={proxima.sport} nombre={proxima.sport} size={24} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Text as="span" size="xs" tone="muted">
              {proxima.attendeeCount} {proxima.attendeeCount === 1 ? 'apuntado' : 'apuntados'}
            </Text>
            {proxima.attending ? (
              <span className="inline-flex items-center gap-1 text-[color:var(--color-success-strong)]">
                <Icon name="check" size={13} />
                <Text
                  as="span"
                  size="xs"
                  weight="bold"
                  className="text-[color:var(--color-success-strong)]"
                >
                  Vas
                </Text>
              </span>
            ) : (
              // «ME APUNTO» (`19137:7616`), que es lo que el nodo pone aqui y aqui
              // habia un enlace a la lista. El gesto EXISTE —`POST
              // social-training/events/{id}/rsvp`, con su hook ya hecho— asi que
              // apuntarse desde el muro no necesita ir a ninguna otra pantalla.
              //
              // Al terminar se recarga la lista: sin eso el boton se pulsa, el
              // servidor apunta, y la barra sigue diciendo «Me apunto» hasta que
              // alguien recargue. Es la clase de fallo que hace pensar que no
              // funciona cuando si funciona.
              <Button
                eventId="social.events.rsvp"
                eventProps={{ eventId: proxima.id }}
                variant="primary"
                size="sm"
                disabled={apuntarse.isPending}
                onClick={() => apuntarse.mutate(proxima.id)}
              >
                {apuntarse.isPending ? 'Apuntando…' : 'Me apunto'}
              </Button>
            )}
          </div>
        </BloqueDeLaBarra>
      ) : null}
    </aside>
  );
}

// ── Piezas ───────────────────────────────────────────────────────────────────

/** Una fila de «Sugerencias para ti» — avatar de 32, nombre, motivo y «Seguir» de 55x25. */
function FilaDeSugerencia({
  persona,
  ocupado,
  onSeguir,
}: {
  persona: {
    id: string;
    name: string;
    initials: string;
    avatarUrl?: string | null;
    reason: string;
    following: boolean;
  };
  ocupado: boolean;
  onSeguir: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <AvatarPersona nombre={persona.name} semilla={persona.id} size={32} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text as="span" size="xs" weight="bold" tone="strong">
          {persona.name}
        </Text>
        <span className="text-2xs leading-snug text-[color:var(--color-text-muted)]">
          {persona.reason}
        </span>
      </div>
      {persona.following ? (
        <span className="inline-flex h-[25px] shrink-0 items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 text-2xs font-bold text-[color:var(--color-on-primary)]">
          <Icon name="check" size={12} />
          Sigues
        </span>
      ) : (
        <Button
          eventId="social.follow"
          eventProps={{ personId: persona.id }}
          variant="secondary"
          size="sm"
          disabled={ocupado}
          onClick={onSeguir}
          className="h-[25px] shrink-0"
        >
          Seguir
        </Button>
      )}
    </div>
  );
}

/** Una de las tres cajas de «Tu semana en social» — 94x52 en el nodo (`19137:7563`). */
function CifraDeLaSemana({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <span className="flex h-[52px] flex-col justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-2.5">
      <span className="font-display text-[21px] font-bold leading-none text-[color:var(--color-text-strong)]">
        {valor.toLocaleString('es-ES')}
      </span>
      <span className="mt-1 text-2xs text-[color:var(--color-text-muted)]">{rotulo}</span>
    </span>
  );
}

/**
 * Una caja de la barra derecha — Figma S1 (`19137:7531` y hermanas).
 *
 * EL RÓTULO VA DENTRO DE LA TARJETA, no encima. En el S1 las cuatro cajas de la barra
 * tienen la misma forma: tarjeta blanca, y la primera línea de dentro es el rótulo
 * pequeño en mayúsculas con su enlace a la derecha.
 *
 * Estaba puesto FUERA, con el encabezado de sección general de la aplicación —el de la
 * barrita lima a la izquierda— que es el que usan los títulos de una pantalla. Al lado
 * del muro eso daba dos jerarquías de título compitiendo en la misma pantalla: el de
 * «Tu muro» y otro del mismo peso para una caja de 250 px.
 */
function BloqueDeLaBarra({
  titulo,
  accion,
  children,
}: {
  titulo: string;
  accion?: { rotulo: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-card-border)]">
      <CardBody className="gap-2.5 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <h3 className="flex-1 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
            {titulo}
          </h3>
          {accion ? (
            <a
              href={accion.href}
              className="shrink-0 text-2xs font-semibold text-[color:var(--color-olive)] hover:underline"
            >
              {accion.rotulo}
            </a>
          ) : null}
        </div>
        {children}
      </CardBody>
    </Card>
  );
}

function FilaDeReto({
  reto,
}: {
  reto: {
    id: string;
    name: string;
    goal: number;
    unit: string;
    progress?: number | null;
  };
}) {
  const pct = Math.min(100, Math.max(0, Math.round(((reto.progress ?? 0) / reto.goal) * 100)));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Text as="span" size="xs" weight="semibold" tone="strong" truncate>
          {reto.name}
        </Text>
        <Text as="span" size="xs" tone="muted" className="shrink-0">
          {cantidad(reto.progress ?? 0, reto.unit)} / {cantidad(reto.goal, reto.unit)}
        </Text>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Avance del reto ${reto.name}`}
      >
        <div
          className="h-full rounded-full bg-[color:var(--color-primary)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** La cápsula «SÁB / 9» del Figma. Dice el día de un vistazo sin leer la fecha entera. */
function CapsulaDeFecha({ iso }: { iso: string }) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return (
    <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)]">
      <span className="text-[9px] font-semibold uppercase leading-none tracking-[0.06em]">
        {d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')}
      </span>
      <span className="font-display text-base font-bold leading-none">{d.getDate()}</span>
    </span>
  );
}

function hora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

/** «200000 m» → «200 km». Nadie lee su reto en metros y el backend los manda así. */
function cantidad(valor: number, unit: string): string {
  if (unit === 'm' && Math.abs(valor) >= 1000) {
    const km = valor / 1000;
    return `${Number(km.toFixed(km >= 100 ? 0 : 1)).toLocaleString('es-ES')} km`;
  }
  if (unit === 'sessions') return `${valor} ${valor === 1 ? 'sesión' : 'sesiones'}`;
  return `${valor.toLocaleString('es-ES')} ${unit}`;
}
