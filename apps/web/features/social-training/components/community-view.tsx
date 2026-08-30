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

import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { useId, useMemo, useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { ROUTES } from '@/lib/routes/gen';
import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import type { CommunityViewProps } from './community-view-props';
import { TarjetaClub, TarjetaQuedada, TarjetaReto, TarjetaRuta } from './tarjetas-descubrir';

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
  routes,
  gamification,
  loading,
  error,
  onJoinChallenge,
  onToggleGroup,
  onRsvpEvent,
  onToggleRoute,
  onRetry,
}: CommunityViewProps) {
  const campoId = useId();
  const [busqueda, setBusqueda] = useState('');
  const [ambito, setAmbito] = useState<Ambito>('todo');
  const [recientes, setRecientes] = useState<string[]>(() => leerRecientes());

  const q = plano(busqueda.trim());
  const filtrados = useMemo(() => {
    if (!q) return { groups, challenges, events, routes };
    const casa = (texto: string) => plano(texto).includes(q);
    return {
      groups: groups.filter((g) => casa(g.name) || casa(g.description ?? '') || casa(g.sport)),
      challenges: challenges.filter((c) => casa(c.name) || casa(c.metric)),
      events: events.filter((e) => casa(e.name) || casa(e.location ?? '') || casa(e.sport)),
      // Las RUTAS faltaban: eran lo unico de los cuatro bloques con datos que no se
      // podia encontrar. Se busca por nombre, deporte y superficie, que es lo unico
      // que el contrato trae en texto.
      routes: routes.filter((r) => casa(r.name) || casa(r.sport) || casa(r.surface ?? '')),
    };
  }, [q, groups, challenges, events, routes]);

  const cuentas = {
    todo:
      filtrados.groups.length +
      filtrados.challenges.length +
      filtrados.events.length +
      filtrados.routes.length,
    clubes: filtrados.groups.length,
    retos: filtrados.challenges.length,
    quedadas: filtrados.events.length,
    rutas: filtrados.routes.length,
  };
  const totalFiltrado = cuentas.todo;

  /** Un ambito se enseña si es «todo» o si es EL elegido. */
  const visible = (a: Exclude<Ambito, 'todo'>) => ambito === 'todo' || ambito === a;

  /**
   * La busqueda se guarda al DEJAR DE ESCRIBIR, no en cada tecla.
   *
   * Guardando en cada `onChange`, «sa calobra» dejaria nueve entradas —«s», «sa», «sa
   * c»…— y la lista de recientes seria basura. Se guarda cuando el campo pierde el foco
   * o al pulsar Intro, que es cuando la busqueda esta terminada.
   */
  const guardarReciente = () => {
    const limpio = busqueda.trim();
    if (limpio.length < 2) return;
    setRecientes((previas) => {
      const siguiente = [limpio, ...previas.filter((x) => plano(x) !== plano(limpio))].slice(0, 6);
      escribirRecientes(siguiente);
      return siguiente;
    });
  };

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
        onTerminar={guardarReciente}
        hayBusqueda={q.length > 0}
        encontrados={totalFiltrado}
      />

      {/* LOS CINCO AMBITOS DEL S6, con su recuento. La cifra al lado no es adorno:
			    dice si merece la pena entrar en esa pestaña ANTES de pulsarla, que es lo que
			    diferencia una barra de filtros de cinco botones. */}
      <AmbitosBar valor={ambito} cuentas={cuentas} onChange={setAmbito} />

      {/* BUSQUEDAS RECIENTES — sólo si no estás buscando ahora mismo: mientras
			    escribes estorban, y el sitio que ocupan es el de los resultados. */}
      {!q && recientes.length > 0 && (
        <Recientes
          valores={recientes}
          onElegir={setBusqueda}
          onBorrar={() => {
            setRecientes([]);
            escribirRecientes([]);
          }}
        />
      )}

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Averia onRetry={onRetry} />
      ) : (
        <>
          {visible('clubes') && (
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
          )}

          {visible('retos') && (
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
          )}

          {visible('quedadas') && (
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
          )}

          {/* RUTAS COMPARTIDAS — el cuarto bloque con datos reales
					    (`GET social-training/routes`) y el unico que no se podia buscar. El S6
					    las lista entre lo que se busca; aqui no aparecian en ninguna parte de
					    esta pantalla. */}
          {visible('rutas') && (
            <Seccion
              titulo="Rutas compartidas"
              accionRotulo="Ver todas"
              accionHref={ROUTES.app.socialTraining.routes()}
              vacio={{
                icono: 'route',
                titulo: q
                  ? 'Ninguna ruta casa con lo que buscas'
                  : 'Todavía no hay rutas compartidas',
                instruccion: q
                  ? 'Se busca por nombre, deporte y superficie.'
                  : 'Cuando alguien comparta un recorrido lo verás aquí con su distancia y su desnivel, y podrás guardarlo.',
              }}
              items={filtrados.routes}
            >
              {filtrados.routes.map((r) => (
                <TarjetaRuta key={r.id} ruta={r} onGuardar={onToggleRoute} />
              ))}
            </Seccion>
          )}

          {ambito === 'todo' && <GenteSugerida />}
        </>
      )}
    </div>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ nivel }: { nivel: number | null }) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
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
          {t.descubrir_titulo}
        </Text>
        {/* La frase del Figma, literal, y es la más importante de la pantalla: dice lo que
            esta sección NO hace. Competir es opcional y nada de esto toca tu plan. */}
        <Text as="p" size="sm" tone="muted" className="max-w-[62ch]">
          {t.descubrir_intro}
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

/**
 * Los cinco ambitos del S6 (`19148:7710`).
 *
 * SON CINCO, NO SEIS: el Figma tiene «Personas» y «Etiquetas», y de ninguna de las dos hay
 * endpoint —ni busqueda de personas ni hashtags en ningun sitio del backend, barrido
 * hecho—. Dos pestanas que no encuentran nada son dos mentiras.
 */
type Ambito = 'todo' | 'clubes' | 'retos' | 'quedadas' | 'rutas';

const CLAVE_RECIENTES = 'tv.social.busquedas-recientes';

/**
 * Las busquedas recientes viven en el NAVEGADOR de cada uno.
 *
 * No hay endpoint donde guardarlas, y tampoco hace falta: es una comodidad de quien mira,
 * no un dato del producto. Las lecturas y escrituras van en `try/catch` porque
 * `localStorage` LANZA en una ventana privada o con las cookies bloqueadas — y perder el
 * historial de busqueda no puede tumbar la pantalla.
 */
function leerRecientes(): string[] {
  try {
    const crudo = localStorage.getItem(CLAVE_RECIENTES);
    if (!crudo) return [];
    const leido: unknown = JSON.parse(crudo);
    return Array.isArray(leido)
      ? leido.filter((x): x is string => typeof x === 'string').slice(0, 6)
      : [];
  } catch {
    return [];
  }
}

function escribirRecientes(valores: string[]): void {
  try {
    localStorage.setItem(CLAVE_RECIENTES, JSON.stringify(valores));
  } catch {
    // Sin sitio donde guardar, la pantalla sigue funcionando igual: sólo se pierde el
    // historial, que es exactamente lo que puede perderse sin consecuencias.
  }
}

function Buscador({
  campoId,
  valor,
  onChange,
  onTerminar,
  hayBusqueda,
  encontrados,
}: {
  campoId: string;
  valor: string;
  onChange: (v: string) => void;
  /** Se llama cuando la búsqueda está TERMINADA (Intro o perder el foco). */
  onTerminar: () => void;
  hayBusqueda: boolean;
  encontrados: number;
}) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={campoId} className="sr-only">
        {t.buscar_placeholder}
      </label>
      <div className="flex items-center gap-2.5 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 focus-within:border-[color:var(--color-primary)]">
        <Icon name="search" size={16} className="shrink-0 text-[color:var(--color-label)]" />
        <input
          id={campoId}
          type="search"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onTerminar}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onTerminar();
          }}
          placeholder={['Busca un club, un', 'reto, una quedada o una ruta'].join(' ')}
          className="min-w-0 flex-1 bg-transparent text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)]"
        />
      </div>
      {/* Se dice EXACTAMENTE qué busca. El Figma promete buscar personas, rutas y
          etiquetas; de esas tres no hay endpoint de ninguna, y un campo que dice buscar
          personas y no las busca es peor que uno que dice lo que hace. */}
      <Text as="p" size="xs" tone="muted" className="px-4">
        {hayBusqueda
          ? `${encontrados} ${encontrados === 1 ? 'resultado' : 'resultados'} entre lo que hay cargado.`
          : 'Filtra por nombre, deporte, lugar o superficie entre lo que ves en esta página.'}
      </Text>
    </div>
  );
}

/**
 * Los cinco ámbitos del S6, con su recuento.
 *
 * La cifra al lado NO es adorno: dice si merece la pena entrar en esa pestaña antes de
 * pulsarla, que es lo que diferencia una barra de filtros de cinco botones.
 *
 * El activo va en tinta oscura maciza, no en lima: el lima de esta pantalla es la llamada
 * a la acción («Unirme», «Guardar»), y usarlo también para «estás aquí» le quita el
 * significado. Nunca verde sobre verde.
 */
function AmbitosBar({
  valor,
  cuentas,
  onChange,
}: {
  valor: Ambito;
  cuentas: Record<Ambito, number>;
  onChange: (a: Ambito) => void;
}) {
  const AMBITOS: Array<{ clave: Ambito; rotulo: string }> = [
    { clave: 'todo', rotulo: 'Todo' },
    { clave: 'clubes', rotulo: 'Clubes' },
    { clave: 'retos', rotulo: 'Retos' },
    { clave: 'quedadas', rotulo: 'Quedadas' },
    { clave: 'rutas', rotulo: 'Rutas' },
  ];

  return (
    <div
      role="tablist"
      aria-label={['Qu\u00E9', 'buscar'].join(' ')}
      data-component-id="CMP-S6-Ambitos"
      className="-mx-1 flex items-center gap-1 overflow-x-auto px-1"
    >
      {AMBITOS.map(({ clave, rotulo }) => {
        const activo = valor === clave;
        return (
          <button
            key={clave}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => onChange(clave)}
            data-event-id="social.community.scope"
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold transition-colors',
              activo
                ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                : 'border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {rotulo}
            <span
              className={cn(
                'tabular-nums',
                activo ? 'opacity-70' : 'text-[color:var(--color-label)]',
              )}
            >
              {cuentas[clave]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Búsquedas recientes — el bloque «BÚSQUEDAS RECIENTES · Borrar» del S6.
 *
 * Viven en el navegador de cada uno: no hay endpoint donde guardarlas y tampoco hace
 * falta, porque es una comodidad de quien mira y no un dato del producto.
 */
function Recientes({
  valores,
  onElegir,
  onBorrar,
}: {
  valores: string[];
  onElegir: (v: string) => void;
  onBorrar: () => void;
}) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] px-3.5 py-3">
      <div className="flex items-center gap-2">
        <Text
          as="h2"
          size="xs"
          weight="semibold"
          className="flex-1 uppercase tracking-wide text-[color:var(--color-label)]"
        >
          {t.descubrir_recientes}
        </Text>
        <button
          type="button"
          onClick={onBorrar}
          data-event-id="social.community.scope"
          className="text-xs font-semibold text-[color:var(--color-olive)] hover:underline"
        >
          {t.descubrir_borrar}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {valores.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onElegir(v)}
            data-event-id="social.community.scope"
            className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-xs font-medium text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            {v}
          </button>
        ))}
      </div>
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
    icono: 'group' | 'trophy' | 'calendar' | 'route';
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
