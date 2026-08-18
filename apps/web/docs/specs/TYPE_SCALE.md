# Escala tipográfica (type scale) — base v2-ready

> Tokeniza los ~350 `text-[Npx]` arbitrarios de v1 en una escala semántica. Un swap de
> estos tokens = **reskin tipográfico global**, igual que el color. SSoT: `@theme` en
> `app/globals.css` (tokens `--text-*`). Enforce: regla `tv-no-arbitrary-text-size` en
> `scripts/audit-theme-tokens.mjs`. Migración en bloque: `scripts/codemod-typescale.mjs`.

## Por qué
v1 usaba 30+ tamaños de fuente literales (`text-[13px]`, `text-[14.5px]`, …) repartidos por
todo el código. Eso (a) impide reskin por token-swap, (b) flattenaba la jerarquía con
medio-píxeles inconsistentes. Al pasar todo a una escala, v2 = redefinir 14 valores.

## La escala (size-only; la `line-height` la sigue poniendo `leading-*` del markup)

| Token | Clase Tailwind | px | Buckets migrados (px → token) |
|---|---|---:|---|
| `--text-3xs` | `text-3xs` | 9 | 7, 8.5, 9, 9.5 |
| `--text-2xs` | `text-2xs` | 10.5 | 10, 10.5, 11 |
| `--text-xs` | `text-xs` | 12 | 11.5, 12, 12.5 |
| `--text-sm` | `text-sm` | 13 | 13, 13.5 |
| `--text-base` | `text-base` | 14 | 14, 14.5 |
| `--text-md` | `text-md` | 15 | 15, 15.5, 16, 17 |
| `--text-lg` | `text-lg` | 18 | 18, 19 |
| `--text-xl` | `text-xl` | 20 | 20, 22 |
| `--text-2xl` | `text-2xl` | 24 | 24 |
| `--text-3xl` | `text-3xl` | 26 | 26, 28, 30 |
| `--text-4xl` | `text-4xl` | 32 | 32, 34, 36 |
| `--text-5xl` | `text-5xl` | 44 | 40, 44, 48 |
| `--text-6xl` | `text-6xl` | 52 | 52, 56, 64 |
| `--text-7xl` | `text-7xl` | 80 | 80 (hero) |

El bucketing normaliza ≤1px en el rango denso (9-15px) y algo más en tamaños grandes
(raros, hero de landing). Es el comportamiento esperado de una escala: cambio visual mínimo
en v1, jerarquía consistente.

## Cómo hacer el reskin v2 (tipografía)
Editar los valores `--text-*` en `app/globals.css @theme` (o un theme alternativo que los
sobrescriba en `:root`, como hace `applyTheme()` con el color). Toda la app reescala sin
tocar markup. Para cambios de **estructura** (no solo tamaño), se regenera el `*-view.tsx`
contra el contrato estable (regla split-on-export).

## Reglas
- **Nuevo código**: usa siempre las clases de escala (`text-sm`, `text-2xl`, …). Nada de
  `text-[Npx]` (lo avisa `tv-no-arbitrary-text-size`).
- **Espaciado / radio**: las clases de escala de Tailwind (`gap-4`, `px-6`, `rounded-xl`) ya
  referencian el `@theme` (`--spacing`, `--radius-*`) → también son swap-ables. Evita los
  arbitrarios `gap-[Npx]` / `rounded-[Npx]`.
