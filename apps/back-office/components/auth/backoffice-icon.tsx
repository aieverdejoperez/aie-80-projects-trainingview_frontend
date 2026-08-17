'use client';

import { type LucideProps, Mail, Shield, ShieldCheck, Square, Zap } from 'lucide-react';
import type { SVGAttributes } from 'react';

const ICON_MAP = {
  mail: Mail,
  shield: Shield,
  'shield-check': ShieldCheck,
  zap: Zap,
} as const;
export type BackofficeIconName = keyof typeof ICON_MAP;

export interface BackofficeIconProps extends Omit<SVGAttributes<SVGSVGElement>, 'name'> {
  name: BackofficeIconName;
  size?: number;
}

export function BackofficeIcon({
  name,
  size = 16,
  className,
  strokeWidth,
  ...props
}: BackofficeIconProps) {
  const IconComponent = ICON_MAP[name] ?? Square;
  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth ?? 1.75}
      className={className}
      aria-hidden="true"
      {...(props as LucideProps)}
    />
  );
}
