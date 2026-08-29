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

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { hace } from '@/shared/utils/hace';
import type { HomeDevice } from '../home-view-props';
import { Card, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Tira de dispositivos ─────────────────────────────────────────────────

export function DevicesStrip({
  devices,
  syncLabel,
}: { devices: HomeDevice[]; syncLabel?: string }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="mt-5 flex flex-wrap items-center gap-3 px-4 py-3">
      <Micro className="shrink-0">{t.devices_title}</Micro>
      <div className="flex flex-wrap items-center gap-2">
        {devices.map((d) => (
          <span
            key={d.id}
            title={d.detail}
            className={cn(
              // ALTO FIJO DE 31 px, que es lo que mide la pastilla en el nodo
              // (`19681:28895`). Iba por relleno (`py-1.5`) y salía a 26: cinco menos, y
              // con ella la tira entera se quedaba en 49 contra los 55 del nodo. Un alto
              // que depende del relleno cambia si cambia el cuerpo de letra; el del nodo
              // no, así que aquí tampoco.
              'inline-flex h-[31px] items-center gap-2 rounded-full border border-[color:var(--color-border)] pl-3 pr-2.5 text-2xs font-bold',
              d.connected
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-label)]',
            )}
          >
            <Icon name={d.icon} size={13} />
            {/* «garmin» y «strava» son el `provider` del backend, en minusculas: es
						    un identificador, no un nombre propio. En la tira salian escritos
						    tal cual, al lado de rotulos que si van capitalizados. */}
            {d.name.charAt(0).toUpperCase() + d.name.slice(1)}
            <span
              className={cn(
                // 7 px, los del nodo (`19681:28902`). Estaba en `size-1.5` = 6, y medido
                // en pantalla salía a 5: es el único indicador de si el reloj está
                // conectado, y a ese tamaño no se distingue del punto de puntuación de al
                // lado.
                'size-[7px] rounded-full',
                d.connected ? 'bg-[color:var(--color-success)]' : 'bg-[color:var(--color-border)]',
              )}
              aria-hidden="true"
            />
          </span>
        ))}
        <Link
          href={ROUTES.app.settings.integrations()}
          // Mismo alto que las demás: en el nodo «+ Añadir» está en la misma línea de
          // base que las pastillas de dispositivo, y con dos altos distintos la tira se ve
          // escalonada.
          className="inline-flex h-[31px] items-center gap-1 rounded-full border border-dashed border-[color:var(--color-border)] px-3 text-2xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
        >
          <Icon name="plus" size={12} /> {t.devices_add}
        </Link>
      </div>
      <span className="hidden h-px flex-1 bg-[color:var(--color-card-border)] md:block" />
      {/* LA FECHA, LEGIBLE. Aqui se pintaba `syncLabel` EN CRUDO y el mapper manda un
			    ISO: en la tira salia escrito `2026-08-27T17:43:13.727Z`. El propio mapper lo
			    dice —«quien la pinta decide como se lee»— y aqui no se decidia nada. */}
      {syncLabel && (
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">
          {t.devices_last_sync.replace('{when}', hace(syncLabel))}
        </span>
      )}
      <Link
        href={ROUTES.app.settings.integrations()}
        data-event-id="home.widget.action"
        className="flex shrink-0 items-center gap-1 text-2xs font-medium text-[color:var(--color-label)] transition-colors hover:text-[color:var(--color-text-strong)]"
      >
        {t.devices_manage}
        <Icon name="chevron" size={11} />
      </Link>
    </Card>
  );
}

// ─── Gráficos ─────────────────────────────────────────────────────────────
