import { cn } from '@/lib/utils/cn';
import React from 'react';

export interface IntensityZone {
  id?: string | number;
  label: string;
  color: string;
  min: number;
  max: number;
}

export interface IntensityBarProps {
  zones: IntensityZone[];
  /** El valor exacto del umbral fisiológico (FTP, LTHR) para dibujar la marca principal */
  threshold?: number;
  /** Un valor actual (opcional) para mostrar en qué punto de la barra estamos */
  value?: number;
  /** Si es true, el ancho de cada zona es proporcional a su rango matemático. Si es false, todas miden lo mismo visualmente. */
  proportional?: boolean;
  className?: string;
}

export function IntensityBar({
  zones,
  threshold,
  value,
  proportional = false,
  className,
}: IntensityBarProps) {
  if (!zones || zones.length === 0) return null;

  // Calculamos límites para posicionar marcadores
  const minLimit = Math.min(...zones.map((z) => z.min));
  const maxLimit = Math.max(...zones.map((z) => z.max));
  const totalRange = maxLimit - minLimit;

  // Helper para posicionar un valor absoluto en porcentaje (0-100%) dentro de la barra
  const getPercentage = (val: number) => {
    if (proportional) {
      if (totalRange === 0) return 0;
      const clamped = Math.max(minLimit, Math.min(maxLimit, val));
      return ((clamped - minLimit) / totalRange) * 100;
    } else {
      // Si no es proporcional, buscamos en qué zona cae y calculamos su % relativo a esa zona
      const zoneIndex = zones.findIndex((z) => val >= z.min && val <= z.max);
      if (zoneIndex === -1) {
        return val < minLimit ? 0 : 100;
      }
      const zone = zones[zoneIndex];
      const zoneWidth = 100 / zones.length;
      const zoneBasePercent = zoneIndex * zoneWidth;
      const zoneRange = zone.max - zone.min;
      
      if (zoneRange === 0) return zoneBasePercent;
      
      const percentInZone = ((val - zone.min) / zoneRange) * zoneWidth;
      return zoneBasePercent + percentInZone;
    }
  };

  return (
    <div className={cn('w-full flex flex-col gap-1.5', className)}>
      {/* Contenedor de la barra principal */}
      <div className="relative h-5 w-full rounded-md overflow-hidden flex bg-[color:var(--color-surface-muted)] shadow-inner">
        {zones.map((zone, idx) => {
          const widthPercent = proportional
            ? ((zone.max - zone.min) / totalRange) * 100
            : 100 / zones.length;

          return (
            <div
              key={zone.id ?? idx}
              className="h-full border-r border-black/10 last:border-0 transition-all"
              style={{
                width: `${widthPercent}%`,
                backgroundColor: zone.color,
                opacity: 0.85,
              }}
              title={`${zone.label}: ${zone.min} - ${zone.max}`}
            />
          );
        })}

        {/* Marca del Umbral (FTP / LTHR) */}
        {threshold !== undefined && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[color:var(--color-text-strong)] z-10 transition-all"
            style={{ left: `${getPercentage(threshold)}%` }}
            title={`Umbral: ${threshold}`}
          >
            {/* Cabezal de la marca de umbral */}
            <div className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-sm bg-[color:var(--color-text-strong)] rotate-45" />
          </div>
        )}

        {/* Indicador de valor actual (aguja) */}
        {value !== undefined && (
          <div
            className="absolute -top-1 -bottom-1 w-1 bg-white border border-black/30 rounded-full z-20 shadow-md transition-all duration-300"
            style={{ left: `calc(${getPercentage(value)}% - 2px)` }}
            title={`Valor Actual: ${value}`}
          />
        )}
      </div>

      {/* Etiquetas debajo de la barra */}
      <div className="flex justify-between text-2xs text-[color:var(--color-text-muted)] px-0.5 font-medium relative h-4">
        <span>{minLimit}</span>
        
        {threshold !== undefined && (
          <div 
            className="flex flex-col items-center absolute" 
            style={{ left: `${getPercentage(threshold)}%`, transform: 'translateX(-50%)' }}
          >
            <span className="text-[color:var(--color-text)] tracking-wider">UMBRAL</span>
          </div>
        )}
        
        <span>{maxLimit}</span>
      </div>
    </div>
  );
}
