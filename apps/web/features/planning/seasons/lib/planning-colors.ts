const MACRO_HUES = [265, 185, 25, 45, 280, 200, 150, 330] as const;

export function macroHue(macroIdx: number): number {
  return MACRO_HUES[macroIdx % MACRO_HUES.length]!;
}

export function macroColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(38% 0.15 ${h})`;
}

export function mesoColor(macroIdx: number, mesoIdx: number): string {
  const h = macroHue(macroIdx);
  const lSteps = [52, 56, 60, 58, 54, 62] as const;
  const cSteps = [0.16, 0.14, 0.13, 0.15, 0.13, 0.14] as const;
  const l = lSteps[mesoIdx % lSteps.length]!;
  const c = cSteps[mesoIdx % cSteps.length]!;
  return `oklch(${l}% ${c} ${h})`;
}

export function microColor(macroIdx: number, _mesoIdx: number, microIdx: number): string {
  const h = macroHue(macroIdx);
  const lSteps = [68, 72, 76, 70, 74, 78, 72] as const;
  const cSteps = [0.11, 0.1, 0.09, 0.11, 0.1, 0.09, 0.1] as const;
  const l = lSteps[microIdx % lSteps.length]!;
  const c = cSteps[microIdx % cSteps.length]!;
  return `oklch(${l}% ${c} ${h})`;
}

export function softColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(96% 0.03 ${h})`;
}

export function ringColor(macroIdx: number): string {
  const h = macroHue(macroIdx);
  return `oklch(50% 0.18 ${h})`;
}
