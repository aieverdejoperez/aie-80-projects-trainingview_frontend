// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { Text } from '@/shared/ui';
import type { HomeViewProps } from '../home-view-props';
import { Avatar, CTA_PRIMARY } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Hero + SIKU ──────────────────────────────────────────────────────────

// «NUEVA SESIÓN» VUELVE, y «Personalizar» no. No es el mismo caso.
//
// Aquí ponía que los dos sobraban porque «"Nueva sesión" ya está en la tarjeta de la sesión
// de hoy». Medido: esa tarjeta ofrece «Iniciar sesión» y «Ver detalles», que son otra cosa
// —arrancar la sesión que YA tienes, no crear una—, y además sólo se pinta si hay sesión
// hoy. Un día en blanco, que es justo cuando querrías crear una, no había ni tarjeta ni
// botón. Y `onNewSession` llevaba desde entonces siendo una prop obligatoria que el
// container rellenaba y que la vista NO invocaba en ningún sitio: un gesto muerto.
//
// «Personalizar» sí se queda fuera, y por su propia razón: no existe. Barrido en el
// repositorio, cero resultados fuera del banner de cookies y del alta. Un botón que no
// hace nada es peor que no tenerlo.
export function Hero({ dashboard, onNewSession }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  if (!dashboard) return null;
  return (
    <header className="flex flex-wrap items-center gap-4">
      <Avatar initials={dashboard.initials} size={46} className="text-base" />
      <div className="flex min-w-0 flex-col">
        <Text
          as="h1"
          size="2xl"
          weight="bold"
          tone="strong"
          family="display"
          className="leading-tight tracking-[-0.4px]"
        >
          {dashboard.greeting.title}
        </Text>
        <Text as="p" size="xs" className="text-[color:var(--color-label)]">
          {dashboard.greeting.dateLabel}
        </Text>
      </div>

      {/* El filete que empuja el botón al canto, como en el nodo 19681:28079. `ml-auto`
          en el botón bastaría, pero entonces a 360 px el botón se pega al saludo sin
          nada que los separe; el filete se encoge a cero y sigue habiendo aire. */}
      <span
        className="ml-auto hidden h-px min-w-4 flex-1 bg-[color:var(--color-card-border)] sm:block"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={onNewSession}
        data-event-id="home.session.new"
        className={`${CTA_PRIMARY} ml-auto sm:ml-0`}
      >
        {t.action_new_session}
      </button>
    </header>
  );
}

/**
 * El siku-service devuelve a veces una frase entera como `ctaWhy` en vez de una
 * etiqueta ("Tu Readiness está en -13, zona de fatiga moderada — …"). Metida en un botón
 * revienta la barra, así que por encima de este largo el botón usa la etiqueta corta
 * del diseño y la frase baja al detalle desplegable, donde sí se lee.
 */
const LONG_CTA = 22;
