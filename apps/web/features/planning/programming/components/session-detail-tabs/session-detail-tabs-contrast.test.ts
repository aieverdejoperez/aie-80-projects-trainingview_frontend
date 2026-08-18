// GUARD: en las pestañas de detalle de sesión, el texto que va encima de un fondo que NO
// es una superficie del tema tiene que leerse en los 19 temas.
//
// El fallo que motiva el guard: los badges de zona (`bg-[color:var(--color-zone-N)]`)
// llevaban `--color-text-strong` como tinta. Las zonas son INVARIANTES —el color es el
// dato, la intensidad— pero `--color-text-strong` sí se invierte: es casi negro en los
// temas claros y blanco en los cuatro oscuros. Sobre el verde de Z1 el resultado era
// 1,46:1 (1,16:1 en nocturnal-cyberpunk): texto invisible, no "poco contraste".
//
// La regla que este archivo hace cumplir:
//
//   · fondo INVARIANTE (zonas)  → tinta invariante `--color-on-zone`
//   · fondo de MARCA (accent/primary) → tinta invariante `--color-on-primary`
//   · fondo de SUPERFICIE del tema (surface/bg/…) → tinta del tema (`--color-text-*`)
//
// Fuera del guard, a propósito:
//
//   · `session-detail-grafica-tab.tsx` — su banner pinta sobre `--color-primary-light`,
//     que es lima clarito en unos temas y azul/negro en otros. Ninguna tinta fija lo
//     arregla y la que sí funciona (mover el fondo a `--color-primary-soft`) cambia el
//     aspecto en tema claro, que es decisión de diseño. Pendiente de esa decisión.
//   · El accent de tres temas CLAROS (data-executive, nature-trail, premium-editorial)
//     es tan oscuro que ninguna tinta llega a AA encima. Es un defecto de esas paletas,
//     no de estos componentes, así que la aserción numérica cubre los temas oscuros
//     —que son los que arreglamos— y no los claros.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { TV_THEMES } from '@/lib/theme/themes';

/** Este archivo vive en `apps/web/features/planning/programming/components/session-detail-tabs/`. */
const TABS_DIR = __dirname;
const APP_ROOT = join(TABS_DIR, '..', '..', '..', '..', '..');

/** Umbral WCAG 2.1 AA para texto normal. Los badges de zona son texto pequeño. */
const AA_NORMAL = 4.5;

// ─────────────────────────── contraste WCAG 2.1 ───────────────────────────

type Rgb = [number, number, number];

function fromHex(value: string): Rgb {
  const raw = value.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

/** oklch(L% C H) → sRGB. Varios tokens de zona están escritos así. */
function fromOklch(value: string): Rgb | null {
  const m = value.match(/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i);
  if (!m) return null;
  const lightness = m[2] === '%' ? Number.parseFloat(m[1]!) / 100 : Number.parseFloat(m[1]!);
  const chroma = Number.parseFloat(m[3]!);
  const hue = (Number.parseFloat(m[4]!) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear: Rgb = [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
  ];
  return linear.map((u) => {
    const encoded = u <= 0.0031308 ? 12.92 * u : 1.055 * Math.max(u, 0) ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, encoded)) * 255);
  }) as Rgb;
}

function toRgb(value: string): Rgb {
  const v = value.trim();
  const parsed = v.startsWith('#') ? fromHex(v) : fromOklch(v);
  if (!parsed) throw new Error(`Color no reconocido: ${value}`);
  return parsed;
}

function relativeLuminance([r, g, b]: Rgb): number {
  const channel = (c: number) => {
    const u = c / 255;
    return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Ratio WCAG 2.1, entre 1:1 y 21:1. */
function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(toRgb(foreground));
  const b = relativeLuminance(toRgb(background));
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

// ─────────────────────────── tokens invariantes ───────────────────────────

/** Tokens declarados en CSS y NUNCA reinyectados por `applyTheme()`: valen igual en los 19 temas. */
function invariantTokens(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['app/theme.css', 'app/brand-tokens.css']) {
    const css = readFileSync(join(APP_ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/(--color-[a-z0-9-]+)\s*:\s*([^;]+);/gi))
      out[m[1]!] = m[2]?.trim();
  }
  return out;
}

const TOKENS = invariantTokens();
const THEME_SOURCE = readFileSync(join(APP_ROOT, 'lib/theme/themes.ts'), 'utf8');

// ─────────────────────────── guard estructural ───────────────────────────

/** Fondos que NO son una superficie del tema y por tanto exigen tinta invariante. */
const NON_SURFACE_BG =
  /bg-\[color:var\(--color-(zone-[1-5]|accent|primary|primary-deep|primary-light|primary-accent),?\)\]/;
/** Tintas que se invierten entre temas claros y oscuros. */
const THEME_INK = /text-\[color:var\(--color-text(?:-strong|-muted|-faint)?,?\)\]/;

/** El banner de grafica-tab espera decisión de diseño (ver cabecera). */
const NOT_GUARDED = new Set(['session-detail-grafica-tab.tsx']);

function guardedFiles(): string[] {
  return readdirSync(TABS_DIR).filter((f) => f.endsWith('.tsx') && !NOT_GUARDED.has(f));
}

/** Devuelve las cadenas de clases que mezclan fondo no-superficie con tinta del tema. */
function offendingClassStrings(source: string): string[] {
  const offenders: string[] = [];
  for (const m of source.matchAll(/(['"`])((?:[^'"`\\]|\\.)*?)\1/gs)) {
    const body = m[2]!;
    if (NON_SURFACE_BG.test(body) && THEME_INK.test(body)) offenders.push(body.trim());
  }
  return offenders;
}

// ─────────────────────────────── tests ───────────────────────────────

describe('detalle de sesión — el texto sobre fondo no-superficie se lee en los 19 temas', () => {
  it('--color-on-zone y --color-on-primary son invariantes (applyTheme no los toca)', () => {
    expect(TOKENS['--color-on-zone']).toBeTruthy();
    expect(TOKENS['--color-on-primary']).toBeTruthy();
    expect(THEME_SOURCE).not.toContain('--color-on-zone');
    expect(THEME_SOURCE).not.toContain('--color-on-primary');
  });

  it('--color-on-zone llega a AA sobre las bandas claras Z1–Z3', () => {
    const ink = TOKENS['--color-on-zone']!;
    for (const zone of ['--color-zone-1', '--color-zone-2', '--color-zone-3'] as const) {
      const ratio = contrastRatio(ink, TOKENS[zone]!);
      expect(ratio, `${zone} → ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('--color-on-primary llega a AA sobre el accent de los temas oscuros', () => {
    const ink = TOKENS['--color-on-primary']!;
    const darkThemes = TV_THEMES.filter((t) => t.isDark);
    expect(darkThemes.length).toBeGreaterThanOrEqual(4);
    for (const theme of darkThemes) {
      const ratio = contrastRatio(ink, theme.accent);
      expect(ratio, `${theme.id} → ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it('ninguna pestaña vigilada mezcla fondo de zona/marca con tinta del tema', () => {
    const offenders = guardedFiles().flatMap((file) =>
      offendingClassStrings(readFileSync(join(TABS_DIR, file), 'utf8')).map(
        (cls) => `${file}: ${cls}`,
      ),
    );
    expect(offenders).toEqual([]);
  });

  it('el guard mira archivos de verdad y detecta la mezcla prohibida', () => {
    const files = guardedFiles();
    expect(files.length).toBeGreaterThanOrEqual(6);
    expect(files).toContain('session-detail-siku-tab.tsx');

    const bad = 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]';
    const good = 'bg-[color:var(--color-zone-1)] text-[color:var(--color-on-zone)]';
    expect(offendingClassStrings(`const a = '${bad}';`)).toHaveLength(1);
    expect(offendingClassStrings(`const a = '${good}';`)).toHaveLength(0);
  });
});
