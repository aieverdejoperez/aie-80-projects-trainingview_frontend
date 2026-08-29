'use client';

// figma-frame: /social-training
//
// «Descubrir» — Figma S5 (19147:10106).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ ERA ESTO ANTES
//
// Un listado plano titulado «Mi Tribu» con tres encabezados de tamaños distintos, las
// secciones desapareciendo cuando venían vacías, «Grupos y Locker Rooms» medio en inglés y
// las tarjetas de reto pintadas de AZUL —el color de planificación en este producto—.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE HA CONSTRUIDO DEL FIGMA, Y QUÉ NO
//
// El S5 tiene cuatro bloques: buscador con filtros, «Gente que entrena como tú», «Clubes y
// grupetas cerca de ti» y «Retos abiertos que te pegan».
//
//   · BUSCADOR — SÍ, y filtra de verdad: sobre lo que ya está cargado, en el cliente. No
//     hay endpoint de búsqueda, así que buscar en el servidor sería un campo que no busca.
//     Lo que hace se dice en su propio texto de ayuda.
//   · CLUBES — SÍ, con datos reales (`sport`, `memberCount`, `coverUrl`, `description`,
//     `isMember`).
//   · RETOS — SÍ, con datos reales.
//   · QUEDADAS — SÍ. No está en el S5 pero sí en el 5i, y el dato existe.
//   · GENTE QUE ENTRENA COMO TÚ — NO. No hay ningún endpoint de sugerencias de personas.
//     Se declara el hueco con su estado vacío en vez de rellenarlo con gente inventada.
//   · «Cambiar mi zona: Mallorca» y los filtros de deporte/distancia/nivel — NO. No hay
//     zona, ni distancia, ni nivel en ningún contrato. Tres filtros que no filtran son
//     tres mentiras.
//
// ─────────────────────────────────────────────────────────────────────────────
// UN FALLO QUE SE ARREGLA AQUÍ
//
// El error tapaba el hub ENTERO en cuanto UNA de las cuatro consultas fallaba (`isError`
// con `||`). Ahora hacen falta las cuatro; si cargan tres, se ven las tres y la que falta
// cae en su propio vacío. Es lo que el Figma separa en el 5m: «lo social falló» no es «la
// pantalla falló».

import { useId, useMemo, useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { ROUTES } from '@/lib/routes/gen';
import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import type { CommunityViewProps } from './community-view-props';
import { TarjetaClub, TarjetaQuedada, TarjetaReto } from './tarjetas-descubrir';

/** Normaliza para buscar sin depender de tildes ni de mayúsculas. */
function plano(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function CommunityView({
  challenges,
  groups,
  events,
  gamification,
  loading,
  error,
  onJoinChallenge,
  onToggleGroup,
  onRsvpEvent,
  onRetry,
}: CommunityViewProps) {
  const campoId = useId();
  const [busqueda, setBusqueda] = useState('');

  const q = plano(busqueda.trim());
  const filtrados = useMemo(() => {
    if (!q) return { groups, challenges, events };
    const casa = (texto: string) => plano(texto).includes(q);
    return {
      groups: groups.filter((g) => casa(g.name) || casa(g.description ?? '') || casa(g.sport)),
      challenges: challenges.filter((c) => casa(c.name) || casa(c.metric)),
      events: events.filter((e) => casa(e.name) || casa(e.location ?? '') || casa(e.sport)),
    };
  }, [q, groups, challenges, events]);

  const totalFiltrado =
    filtrados.groups.length + filtrados.challenges.length + filtrados.events.length;

  return (
    <div
      data-page-id="PAGE-R023-social-training"
      data-figma-frame="S5"
      className="flex flex-col gap-7"
    >
      <Cabecera nivel={gamification?.level ?? null} />

      <Buscador
        campoId={campoId}
        valor={busqueda}
        onChange={setBusqueda}
        hayBusqueda={q.length > 0}
        encontrados={totalFiltrado}
      />

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Averia onRetry={onRetry} />
      ) : (
        <>
          <Seccion
            titulo="Clubes y grupetas"
            accionRotulo="Ver todos"
            accionHref={ROUTES.app.socialTraining.groups()}
            vacio={{
              icono: 'group',
              titulo: q ? 'Ningún club casa con lo que buscas' : 'Todavía no hay clubes',
              instruccion: q
                ? 'Prueba con otra palabra: se busca por nombre, deporte y descripción.'
                : 'Un club es gente que entrena parecido a ti y comparte salidas y rutas. Cuando haya alguno abierto aparecerá aquí.',
            }}
            items={filtrados.groups}
          >
            {filtrados.groups.map((g) => (
              <TarjetaClub key={g.id} grupo={g} onToggle={onToggleGroup} />
            ))}
          </Seccion>

          <Seccion
            titulo="Retos abiertos"
            accionRotulo="Ver todos"
            accionHref={ROUTES.app.socialTraining.challenges()}
            vacio={{
              icono: 'trophy',
              titulo: q ? 'Ningún reto casa con lo que buscas' : 'No hay ningún reto en marcha',
              instruccion: q
                ? 'Prueba con otra palabra.'
                : 'Un reto es una meta medible con fecha de fin: kilómetros en un mes, desnivel acumulado, días seguidos.',
            }}
            items={filtrados.challenges}
          >
            {filtrados.challenges.map((c) => (
              <TarjetaReto key={c.id} reto={c} onUnirse={onJoinChallenge} />
            ))}
          </Seccion>

          <Seccion
            titulo="Próximas quedadas"
            accionRotulo="Ver todas"
            accionHref={ROUTES.app.socialTraining.events()}
            vacio={{
              icono: 'calendar',
              titulo: q
                ? 'Ninguna quedada casa con lo que buscas'
                : 'No hay ninguna quedada prevista',
              instruccion: q
                ? 'Se busca por nombre, lugar y deporte.'
                : 'Cuando alguien organice una salida, una carrera o un entreno en grupo lo verás aquí con su fecha y quién se ha apuntado.',
            }}
            items={filtrados.events}
          >
            {filtrados.events.map((e) => (
              <TarjetaQuedada key={e.id} quedada={e} onApuntarse={onRsvpEvent} />
            ))}
          </Seccion>

          <GenteSugerida />
        </>
      )}
    </div>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ nivel }: { nivel: number | null }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <Text
          as="h1"
          size="3xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          Descubrir
        </Text>
        {/* La frase del Figma, literal, y es la más importante de la pantalla: dice lo que
            esta sección NO hace. Competir es opcional y nada de esto toca tu plan. */}
        <Text as="p" size="sm" tone="muted" className="max-w-[62ch]">
          Gente que entrena como tú, clubes de tu zona y retos abiertos. Nada de esto ve tu plan de
          entrenamiento, y salir de un reto no lo cambia.
        </Text>
      </div>
      {nivel !== null ? (
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-on-primary)]">
          <Icon name="trophy" size={14} />
          Nivel {nivel}
        </span>
      ) : null}
    </header>
  );
}

// ── Buscador ─────────────────────────────────────────────────────────────────

function Buscador({
  campoId,
  valor,
  onChange,
  hayBusqueda,
  encontrados,
}: {
  campoId: string;
  valor: string;
  onChange: (v: string) => void;
  hayBusqueda: boolean;
  encontrados: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={campoId} className="sr-only">
        Buscar clubes, retos y quedadas
      </label>
      <div className="flex items-center gap-2.5 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 focus-within:border-[color:var(--color-primary)]">
        <Icon name="search" size={16} className="shrink-0 text-[color:var(--color-label)]" />
        <input
          id={campoId}
          type="search"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          placeholder={'Busca un club, un reto o una quedada'}
          className="min-w-0 flex-1 bg-transparent text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)]"
        />
      </div>
      {/* Se dice EXACTAMENTE qué busca. El Figma promete buscar personas, rutas y
          etiquetas; de esas tres no hay endpoint de ninguna, y un campo que dice buscar
          personas y no las busca es peor que uno que dice lo que hace. */}
      <Text as="p" size="xs" tone="muted" className="px-4">
        {hayBusqueda
          ? `${encontrados} ${encontrados === 1 ? 'resultado' : 'resultados'} entre lo que hay cargado.`
          : 'Filtra por nombre, deporte o lugar entre lo que ves en esta página.'}
      </Text>
    </div>
  );
}

// ── Sección con su vacío declarado ───────────────────────────────────────────

function Seccion({
  titulo,
  accionRotulo,
  accionHref,
  items,
  vacio,
  children,
}: {
  titulo: string;
  accionRotulo: string;
  accionHref: string;
  items: readonly unknown[];
  vacio: {
    icono: 'group' | 'trophy' | 'calendar';
    titulo: string;
    instruccion: string;
  };
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <EncabezadoSeccion
        titulo={titulo}
        accion={
          <a
            href={accionHref}
            className="text-xs font-semibold text-[color:var(--color-olive)] hover:underline"
          >
            {accionRotulo}
          </a>
        }
      />
      {items.length === 0 ? (
        // El rótulo se QUEDA aunque no haya nada dentro: es lo que hace que alguien que
        // entra el primer día se entere de que existen clubes, retos y quedadas. Antes las
        // secciones se evaporaban y la página quedaba en blanco.
        <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
          <WidgetVacio icono={vacio.icono} titulo={vacio.titulo} instruccion={vacio.instruccion} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
      )}
    </section>
  );
}

// ── Gente sugerida: el hueco declarado ───────────────────────────────────────

function GenteSugerida() {
  return (
    <section className="flex flex-col gap-3">
      <EncabezadoSeccion titulo="Gente que entrena como tú" />
      <div className="rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-6">
        <WidgetVacio
          icono="users"
          titulo="Todavía no sugerimos gente"
          instruccion="El Figma de esta sección propone atletas con tu ritmo, de tu zona y de tus rutas. Hoy no hay de dónde sacarlo, así que preferimos decirlo a inventarnos una lista. Mientras tanto, únete a un club: es la vía más rápida para encontrar a alguien que entrene como tú."
          accion="Ver clubes"
          href={ROUTES.app.socialTraining.groups()}
        />
      </div>
    </section>
  );
}

// ── Estados ──────────────────────────────────────────────────────────────────

function Averia({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      <WidgetVacio
        icono="alert-triangle"
        titulo="Esto no ha cargado"
        instruccion="No hemos podido traer los clubes, los retos ni las quedadas. No se ha perdido nada: vuelve a intentarlo."
        accion="Reintentar"
        onClick={onRetry}
      />
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="flex flex-col gap-7" aria-hidden="true">
      {[0, 1].map((s) => (
        <div key={s} className="flex flex-col gap-3">
          <span className="h-4 w-40 animate-pulse rounded-full bg-[color:var(--color-surface-inset)]" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-40 animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
