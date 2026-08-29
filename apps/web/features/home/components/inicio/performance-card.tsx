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
import { ROUTES } from '@/lib/routes/gen';
import type { HomePerformance } from '../home-view-props';
import { Card, CardHeader, Micro, PerfBlock, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Tu rendimiento (898×192) ─────────────────────────────────────────────

export function PerformanceCard({ performance: p }: { performance: HomePerformance }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.performance_title}
        action={t.action_view_performance}
        href={ROUTES.app.season.performance()}
        eventId="home.widget.action"
      />

      {/* UN BLOQUE SIN DATO NO SE PINTA.
          El Figma dibuja «Umbral actual», «Último test» y «Próximo test», y para los tres
          no hay dato en ninguna parte —barrido sobre `api-spec/app-api.json`: cero
          resultados para `threshold`, `css`, `ftp`, `lastTest` y `nextTest`—. Pintarlos
          vacíos, o con un guion, es prometer una medición que nadie hace. */}
      <div className="flex flex-wrap gap-x-10 gap-y-5">
        {p.thresholdLabel && p.thresholdValue ? (
          <PerfBlock
            label={p.thresholdLabel}
            value={p.thresholdValue}
            detail={p.thresholdDelta ?? ''}
            highlight
          />
        ) : null}
        {p.lastTestLabel && p.lastTestValue ? (
          <PerfBlock
            label={p.lastTestLabel}
            value={p.lastTestValue}
            detail={p.lastTestDetail ?? ''}
          />
        ) : null}
        {p.nextTestLabel && p.nextTestValue ? (
          <PerfBlock
            label={p.nextTestLabel}
            value={p.nextTestValue}
            detail={p.nextTestDetail ?? ''}
          />
        ) : null}
        <div className="flex flex-col gap-2">
          <Micro>{p.marksLabel}</Micro>
          <div className="flex flex-wrap gap-2">
            {p.marks.map((m) => (
              <Pill key={m} className="font-semibold">
                {m}
              </Pill>
            ))}
          </div>
        </div>
      </div>

      {/* `flex-wrap` + `min-w-4` en el filete: los dos rótulos van `shrink-0`, así que a
          390 px sumaban más que el ancho y desbordaban 8 px. Ahora la nota baja de línea
          en vez de empujar. */}
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Micro className="shrink-0 normal-case tracking-normal">{p.zonesLabel}</Micro>
        <span
          className="h-px min-w-4 flex-1 bg-[color:var(--color-card-border)]"
          aria-hidden="true"
        />
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">{p.zonesNote}</span>
      </div>

      {/* Reparto por zonas — rampa --color-zone-1…5, nunca lima */}
      <div className="mt-2.5 flex h-[26px] gap-[3px] overflow-hidden">
        {p.zones.map((z) => (
          <span
            key={z.zone}
            // Tinta INVARIANTE sobre la zona. Escribía con `--color-surface`, que es blanco
            // en los temas claros: blanco sobre el verde de Z1 da 1,5:1 y el rótulo no se
            // lee. El guard `ink:audit` no lo cazaba porque aquí el fondo va por `style`
            // inline y una expresión regular no puede seguirlo; la regla vive escrita aquí.
            // EL RÓTULO NO PARTE EL SEGMENTO.
            // Sin `truncate`, a 360 px «Z4 9 %» se rompía en dos líneas dentro de un
            // segmento de 30 px: el texto se salía por abajo y la barra dejaba de medir
            // 26 px de alto. El Figma resuelve lo mismo dejando su segmento más estrecho
            // (`19681:28342`, 25 px) SIN rótulo. Aquí se recorta, y el nombre completo
            // sigue estando en el `title`.
            className="flex items-center justify-center overflow-hidden truncate whitespace-nowrap rounded-[var(--radius-sm)] px-1 text-2xs font-bold text-[color:var(--color-on-zone)]"
            style={{ width: `${z.pct}%`, background: ZONE_COLOR(z.zone) }}
            title={z.name || z.label || `Z${z.zone}`}
          >
            {z.label}
          </span>
        ))}
      </div>
    </Card>
  );
}
