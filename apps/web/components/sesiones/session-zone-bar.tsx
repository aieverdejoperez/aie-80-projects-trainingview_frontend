'use client';

// CMP-R012.C001-EDITOR-ZoneBar — leyenda + barra apilada de tiempo en zonas.
// Figma 18869:28288: fila de puntos ("Z1 · 14:00", "Z2 · 12:40", …) y debajo una barra
// con un tramo por zona, de ancho proporcional al tiempo y con la etiqueta dentro.
//
// Todo sale de los bloques reales del draft: si la sesión no tiene zonas ni duraciones,
// el componente no pinta nada en lugar de inventar un reparto.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { useMemo } from 'react';

/** Rampa Z1–Z5 del tema (verde → morado). Ver app/theme.css. */
const ZONE_COLOR: Record<number, string> = {
  1: 'var(--color-zone-1)',
  2: 'var(--color-zone-2)',
  3: 'var(--color-zone-3)',
  4: 'var(--color-zone-4)',
  5: 'var(--color-zone-5)',
};

/** "Z3", "z3", "Z3b" → 3. Cualquier otra cosa → null. */
function zoneNumber(intensity: unknown): number | null {
  const digits = String(intensity ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const value = Number(digits[0]);
  return value >= 1 && value <= 5 ? value : null;
}

/** 14 → "14:00" · 12.67 → "12:40" (el diseño muestra mm:ss). */
function formatMinutes(minutes: number): string {
  const whole = Math.floor(minutes);
  const seconds = Math.round((minutes - whole) * 60);
  return `${whole}:${String(seconds).padStart(2, '0')}`;
}

export function SessionZoneBar() {
  const blocks = useSessionEditorStore((s) => s.draft.blocks);

  const zones = useMemo(() => {
    const byZone = new Map<number, number>();
    for (const block of blocks) {
      const zone = zoneNumber(block.intensity);
      if (zone === null) continue;
      byZone.set(zone, (byZone.get(zone) ?? 0) + (block.duration_min ?? 0));
    }
    return [...byZone.entries()]
      .filter(([, minutes]) => minutes > 0)
      .sort(([a], [b]) => a - b)
      .map(([zone, minutes]) => ({ zone, minutes }));
  }, [blocks]);

  const total = zones.reduce((acc, z) => acc + z.minutes, 0);
  if (total <= 0) return null;

  const summary = zones.map((z) => `Z${z.zone} ${formatMinutes(z.minutes)}`).join(' · ');

  return (
    <div data-component-id="CMP-R012.C001-EDITOR-ZoneBar" className="flex shrink-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {zones.map(({ zone, minutes }) => (
          <span
            key={zone}
            className="flex items-center gap-1.5 text-2xs font-medium text-[color:var(--color-label)]"
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: ZONE_COLOR[zone] }}
              aria-hidden
            />
            Z{zone} &middot; {formatMinutes(minutes)}
          </span>
        ))}
      </div>

      <div
        className="flex h-[14px] w-full overflow-hidden rounded-[4px]"
        role="img"
        aria-label={`Tiempo en zonas: ${summary}`}
      >
        {zones.map(({ zone, minutes }) => (
          <span
            key={zone}
            className="flex items-center justify-center text-3xs font-bold text-white"
            style={{
              backgroundColor: ZONE_COLOR[zone],
              width: `${(minutes / total) * 100}%`,
            }}
          >
            Z{zone}
          </span>
        ))}
      </div>
    </div>
  );
}
