'use client';

// Las tarjetas de «Descubrir» — Figma S5 (19147:10106).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE PINTA Y QUÉ NO, CAMPO A CAMPO
//
// El Figma dibuja tres tipos de tarjeta —club, reto y quedada— y una cuarta de personas
// sugeridas. Aquí están las TRES que tienen datos de verdad. La de personas no: no existe
// ningún endpoint de sugerencias, y una rejilla de gente inventada es exactamente lo que
// no se pide.
//
// De cada tarjeta se cae lo que el contrato no trae, y se dice cuál:
//
//   CLUB      · Figma: «128 miembros · 14 salidas esta semana» + pila de avatares con
//               «4 que sigues». El contrato trae `memberCount`, `sport`, `coverUrl`,
//               `description` e `isMember`. NO trae salidas por semana ni a quién sigues,
//               así que la segunda mitad de esa línea y la pila de avatares no se pintan.
//   RETO      · Figma: participantes + «Quedan 12 días» + pila de avatares. El contrato
//               trae `participantCount`, `endAtUtc`, `goal`, `unit`, `metric` y `joined`:
//               todo menos la pila.
//   QUEDADA   · Figma 5i. El contrato trae `startAtUtc`, `location`, `attendeeCount`,
//               `attending`, `type` y `sport`.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA REGLA DEL VERDE
//
// Fondo lima ⇒ tinta `--color-on-primary`. Los `-soft` son INVARIANTES en los 19 temas
// mientras `--color-text-strong` se vuelve blanco en los cuatro oscuros: escribir con la
// tinta del tema sobre lima da texto invisible.

import { useState } from 'react';

import { Icon, type IconName } from '@/components/ui/icon';
import { defaultSportColor } from '@/shared/sports-catalog';
import { Button, Card, CardBody, SportTile, Text } from '@/shared/ui';
import type { TrainingChallenge } from '../challenges/api/contracts/challenges.contract';
import type { TrainingEvent } from '../events/api/contracts/events.contract';
import type { TrainingGroup } from '../groups/api/contracts/groups.contract';
import type { SharedRoute } from '../routes/api/contracts/routes.contract';

// ── Piezas comunes ───────────────────────────────────────────────────────────

/** Chip de dato. `tono="aviso"` para los plazos, como el «Quedan 12 días» del Figma. */
function Chip({
  children,
  tono = 'neutro',
}: { children: React.ReactNode; tono?: 'neutro' | 'aviso' }) {
  const estilo =
    tono === 'aviso'
      ? 'bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]'
      : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]';
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium ${estilo}`}
    >
      {children}
    </span>
  );
}

/** 1240 → «1.240». El separador de miles en español es el punto. */
function miles(n: number): string {
  return n.toLocaleString('es-ES');
}

/** «Quedan 12 días» · «Último día» · «Terminado». «0 días» no dice nada. */
export function plazoHasta(iso: string, ahora: Date = new Date()): string {
  const fin = new Date(iso).getTime();
  if (Number.isNaN(fin)) return '';
  const dias = Math.ceil((fin - ahora.getTime()) / 86_400_000);
  if (dias <= 0) return 'Terminado';
  if (dias === 1) return 'Último día';
  return `Quedan ${dias} días`;
}

// ── Club ─────────────────────────────────────────────────────────────────────

const ESTADO_CLUB = {
  miembro: { rotulo: 'Ya eres miembro', accion: 'Salir del club' },
  fuera: { rotulo: 'Abierto', accion: 'Unirme' },
} as const;

export function TarjetaClub({
  grupo,
  onToggle,
  ocupado = false,
}: {
  grupo: TrainingGroup;
  onToggle: (id: string, esMiembro: boolean) => void;
  /** `true` mientras la peticion de unirse o salir esta en vuelo. */
  ocupado?: boolean;
}) {
  const estado = grupo.isMember ? ESTADO_CLUB.miembro : ESTADO_CLUB.fuera;
  // Una portada rota no se deja rota. `coverUrl` puede apuntar a un CDN que no responde
  // —en el mock apunta a un dominio inventado— y el navegador pinta entonces su icono de
  // imagen partida dentro de la tarjeta. Al primer fallo se cae al degradado del deporte.
  const [portadaRota, setPortadaRota] = useState(false);
  const hayPortada = Boolean(grupo.coverUrl) && !portadaRota;
  const color = defaultSportColor(grupo.sport);

  return (
    <Card className="overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      {/* Portada. Si el club no tiene imagen se pinta el color de su deporte, que SÍ es
          dato del catálogo — nunca una foto de archivo que no es suya. */}
      <div
        className="relative h-24 w-full overflow-hidden"
        style={
          hayPortada
            ? undefined
            : // Sin foto, el color DEL DEPORTE del club, en degradado suave. Es dato real
              // del catálogo, no una foto de archivo que no es suya.
              {
                backgroundImage: `linear-gradient(135deg, ${color} 0%, ${color}00 130%)`,
              }
        }
      >
        {hayPortada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={grupo.coverUrl ?? ''}
            alt=""
            className="size-full object-cover"
            loading="lazy"
            onError={() => setPortadaRota(true)}
          />
        ) : null}
        <span className="absolute left-3 top-3">
          <SportTile sport={grupo.sport} nombre={grupo.sport} size={28} />
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-surface)]/90 px-2.5 py-1 text-xs font-semibold text-[color:var(--color-text-strong)]">
          {estado.rotulo}
        </span>
      </div>

      <CardBody className="gap-2.5 px-4 py-4">
        <Text as="h3" size="base" weight="bold" tone="strong" family="display" truncate>
          {grupo.name}
        </Text>
        <Text as="p" size="xs" tone="muted">
          {miles(grupo.memberCount)} {grupo.memberCount === 1 ? 'miembro' : 'miembros'}
        </Text>
        {grupo.description ? (
          <Text as="p" size="xs" tone="muted" className="line-clamp-2 leading-relaxed">
            {grupo.description}
          </Text>
        ) : null}

        <Button
          eventId="social.community.group.toggle"
          size="sm"
          variant={grupo.isMember ? 'secondary' : 'primary'}
          className="mt-1 w-full normal-case"
          loading={ocupado}
          onClick={() => onToggle(grupo.id, grupo.isMember)}
        >
          {grupo.isMember ? estado.accion : ESTADO_CLUB.fuera.accion}
        </Button>
      </CardBody>
    </Card>
  );
}

// ── Reto ─────────────────────────────────────────────────────────────────────

const ICONO_METRICA: Record<string, IconName> = {
  distance: 'flag',
  elevation: 'trophy',
  sessions: 'flame',
};

/** «200000 m» → «200 km». Nadie lee su reto en metros y el backend los manda así. */
function cantidad(valor: number, unit: string): string {
  if (unit === 'm' && Math.abs(valor) >= 1000) {
    const km = valor / 1000;
    return `${miles(Number(km.toFixed(km >= 100 ? 0 : 1)))} km`;
  }
  if (unit === 'sessions') return `${miles(valor)} ${valor === 1 ? 'sesión' : 'sesiones'}`;
  return `${miles(valor)} ${unit}`;
}

export function TarjetaReto({
  reto,
  onUnirse,
}: {
  reto: TrainingChallenge;
  onUnirse: (id: string) => void;
}) {
  const plazo = plazoHasta(reto.endAtUtc);
  const terminado = plazo === 'Terminado';

  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-start gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
            aria-hidden="true"
          >
            <Icon name={ICONO_METRICA[reto.metric] ?? 'trophy'} size={18} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Text as="h3" size="base" weight="bold" tone="strong" family="display">
              {reto.name}
            </Text>
            <Text as="p" size="xs" tone="muted">
              La meta son {cantidad(reto.goal, reto.unit)}.
            </Text>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip>
            {miles(reto.participantCount)}{' '}
            {reto.participantCount === 1 ? 'participante' : 'participantes'}
          </Chip>
          {plazo ? <Chip tono={terminado ? 'neutro' : 'aviso'}>{plazo}</Chip> : null}
        </div>

        {reto.joined ? (
          <span className="inline-flex items-center gap-1.5 text-[color:var(--color-success-strong)]">
            <Icon name="check" size={14} />
            <Text
              as="span"
              size="sm"
              weight="bold"
              className="text-[color:var(--color-success-strong)]"
            >
              Ya estás dentro
            </Text>
          </span>
        ) : (
          <Button
            eventId="social.challenge.join"
            size="sm"
            className="w-full normal-case"
            disabled={terminado}
            onClick={() => onUnirse(reto.id)}
          >
            Apuntarme
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

// ── Quedada ──────────────────────────────────────────────────────────────────

/** «sáb 9 · 8:00». El Figma fecha las quedadas en corto, no con la fecha completa. */
function cuando(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dia = d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
  });
  const hora = d.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${dia} · ${hora}`;
}

const TIPO_QUEDADA: Record<string, string> = {
  race: 'Carrera',
  group_session: 'Salida de grupo',
  clinic: 'Clínica',
};

/** La cápsula «DOM 8» del Figma: dice el día sin tener que leer la fecha entera. */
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

export function TarjetaQuedada({
  quedada,
  onApuntarse,
  ocupado = false,
  soloLectura = false,
}: {
  quedada: TrainingEvent;
  onApuntarse: (id: string) => void;
  /** `true` mientras la peticion de apuntarse esta en vuelo. */
  ocupado?: boolean;
  /**
   * Sin accion. Se usa en las quedadas YA PASADAS: un «Me apunto» al lado de algo que ya
   * ocurrio es una promesa falsa, y ademas el backend lo rechazaria.
   */
  soloLectura?: boolean;
}) {
  return (
    <Card className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <CardBody className="gap-3 px-4 py-4">
        <div className="flex items-start gap-3">
          <CapsulaDeFecha iso={quedada.startAtUtc} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Text as="h3" size="base" weight="bold" tone="strong" family="display" truncate>
              {quedada.name}
            </Text>
            <Text as="p" size="xs" tone="muted" truncate>
              {[cuando(quedada.startAtUtc), quedada.location].filter(Boolean).join(' · ')}
            </Text>
            <Text as="p" size="xs" tone="muted">
              {TIPO_QUEDADA[quedada.type] ?? quedada.type}
            </Text>
          </div>
          <span className="shrink-0">
            <SportTile sport={quedada.sport} nombre={quedada.sport} size={28} />
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Chip>
            {miles(quedada.attendeeCount)} {quedada.attendeeCount === 1 ? 'apuntado' : 'apuntados'}
          </Chip>
          {soloLectura && !quedada.attending ? (
            <Text as="span" size="xs" tone="muted">
              Ya pasó
            </Text>
          ) : quedada.attending ? (
            <span className="inline-flex items-center gap-1.5 text-[color:var(--color-success-strong)]">
              <Icon name="check" size={14} />
              <Text
                as="span"
                size="sm"
                weight="bold"
                className="text-[color:var(--color-success-strong)]"
              >
                Vas
              </Text>
            </span>
          ) : (
            <Button
              eventId="social.community.event.rsvp"
              size="sm"
              className="normal-case"
              loading={ocupado}
              onClick={() => onApuntarse(quedada.id)}
            >
              Me apunto
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

// ── Ruta ─────────────────────────────────────────────────────────────────────

const SUPERFICIE: Record<string, string> = {
  road: 'Asfalto',
  trail: 'Sendero',
  mixed: 'Mixto',
};

export function TarjetaRuta({
  ruta,
  ocupado = false,
  onGuardar,
}: {
  ruta: SharedRoute;
  ocupado?: boolean;
  onGuardar: (ruta: SharedRoute) => void;
}) {
  // La miniatura SI viaja en el contrato (`thumbnailUrl`) y la pantalla no la usaba: cada
  // ruta salia con el mismo icono generico. Si no hay imagen, o si falla, se cae al color
  // del deporte — que es dato del catalogo, no una foto de archivo.
  const [rota, setRota] = useState(false);
  const hayFoto = Boolean(ruta.thumbnailUrl) && !rota;
  const color = defaultSportColor(ruta.sport);

  return (
    <Card className="overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]">
      <div
        className="relative h-28 w-full overflow-hidden"
        style={
          hayFoto
            ? undefined
            : {
                backgroundImage: `linear-gradient(135deg, ${color} 0%, ${color}00 130%)`,
              }
        }
      >
        {hayFoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ruta.thumbnailUrl ?? ''}
            alt=""
            className="size-full object-cover"
            loading="lazy"
            onError={() => setRota(true)}
          />
        ) : null}
        <span className="absolute left-3 top-3">
          <SportTile sport={ruta.sport} nombre={ruta.sport} size={28} />
        </span>
        {ruta.surface ? (
          <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-surface)]/90 px-2.5 py-1 text-xs font-semibold text-[color:var(--color-text-strong)]">
            {SUPERFICIE[ruta.surface] ?? ruta.surface}
          </span>
        ) : null}
      </div>

      <CardBody className="gap-2.5 px-4 py-4">
        <Text as="h3" size="base" weight="bold" tone="strong" family="display" truncate>
          {ruta.name}
        </Text>

        {/* Las dos metricas como CIFRAS, no como una linea gris: son lo que decide si una
            ruta te sirve. Y en espanol el decimal es coma — «21.4 km» estaba en ingles. */}
        <dl className="flex gap-6">
          <div className="flex flex-col gap-0.5">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
              Distancia
            </dt>
            <dd className="font-display text-lg font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
              {(ruta.distanceM / 1000).toFixed(1).replace('.', ',')}
              <span className="ml-1 text-xs font-normal text-[color:var(--color-text-muted)]">
                km
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
              Desnivel
            </dt>
            <dd className="font-display text-lg font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
              {miles(ruta.elevationGainM)}
              <span className="ml-1 text-xs font-normal text-[color:var(--color-text-muted)]">
                m+
              </span>
            </dd>
          </div>
        </dl>

        <Button
          eventId="social.routes.save"
          size="sm"
          variant={ruta.savedByMe ? 'secondary' : 'primary'}
          className="mt-1 w-full normal-case"
          loading={ocupado}
          onClick={() => onGuardar(ruta)}
        >
          {ruta.savedByMe ? 'Quitar de mis rutas' : 'Guardar ruta'}
        </Button>
      </CardBody>
    </Card>
  );
}
