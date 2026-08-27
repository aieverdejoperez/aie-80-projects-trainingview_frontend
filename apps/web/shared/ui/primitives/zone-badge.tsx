'use client';

import { cn } from '@/lib/utils/cn';

export type ZoneCode = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | string;

export interface ZoneColorInfo {
  code: string;
  token: string;
  bgClass: string;
  textClass: string;
  label: string;
}

export function getZoneColorInfo(zone?: string): ZoneColorInfo {
  const normalized = (zone || 'Z1').toUpperCase().trim();
  if (normalized.includes('Z1')) {
    return {
      code: 'Z1',
      token: 'var(--color-zone-1)',
      bgClass: 'bg-[color:var(--color-zone-1)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      label: 'Z1 Recuperación',
    };
  }
  if (normalized.includes('Z2')) {
    return {
      code: 'Z2',
      token: 'var(--color-zone-2)',
      bgClass: 'bg-[color:var(--color-zone-2)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      label: 'Z2 Fondo',
    };
  }
  if (normalized.includes('Z3')) {
    return {
      code: 'Z3',
      token: 'var(--color-zone-3)',
      bgClass: 'bg-[color:var(--color-zone-3)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      label: 'Z3 Tempo',
    };
  }
  if (normalized.includes('Z4')) {
    return {
      code: 'Z4',
      token: 'var(--color-zone-4)',
      bgClass: 'bg-[color:var(--color-zone-4)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      label: 'Z4 Umbral',
    };
  }
  return {
    code: 'Z5',
    token: 'var(--color-zone-5)',
    bgClass: 'bg-[color:var(--color-zone-5)]',
    textClass: 'text-white',
    label: 'Z5 VO₂ Máx',
  };
}

