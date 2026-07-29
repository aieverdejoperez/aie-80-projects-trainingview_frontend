// CMP-SPORT-ICON — render del icono de un deporte.
// Usa la primitiva canónica SportGlyph (SVG vectoriales oficiales de TrainingView).

import { cn } from '@/lib/utils/cn';
import { SportGlyph, type SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import type { LucideIcon } from 'lucide-react';

interface SportIconProps {
  sport: string;
  size?: number;
  fill?: boolean;
  className?: string;
  style?: React.CSSProperties;
  decorative?: boolean;
  ariaLabel?: string;
}

export function SportIcon({
  sport,
  size = 24,
  className,
  style,
  decorative = true,
  ariaLabel,
}: SportIconProps) {
  const glyphName = (sport as SportGlyphName) || 'other';

  return (
    <SportGlyph
      name={glyphName}
      size={size}
      style={style}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : ariaLabel}
      data-component-id="CMP-SPORT-ICON"
      data-sport={sport}
      className={cn('shrink-0', className)}
    />
  );
}

interface ActivityIconProps {
  icon: LucideIcon;
  customSportIcon?: string;
  size?: number;
  fill?: boolean;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function ActivityIcon({
  icon: LucideCmp,
  customSportIcon,
  size = 16,
  strokeWidth = 2,
  className,
  style,
}: ActivityIconProps) {
  if (customSportIcon) {
    const glyphName = (customSportIcon as SportGlyphName) || 'other';
    return (
      <SportGlyph
        name={glyphName}
        size={size}
        style={style}
        data-component-id="CMP-SPORT-ICON"
        data-sport={customSportIcon}
        className={cn('shrink-0', className)}
      />
    );
  }

  return (
    <LucideCmp
      size={size}
      strokeWidth={strokeWidth}
      className={cn('shrink-0', className)}
      style={style}
      aria-hidden="true"
    />
  );
}
