# `shared/design/`

Universal design layer. The contract for everything visual.

## What lives here

| Folder / file | Purpose |
|---|---|
| [`DESIGN.md`](./DESIGN.md) | The contract — read this first |
| [`tokens/`](./tokens/) | TypeScript source of truth for design tokens (motion, spacing, z-index, breakpoints, typography, radii) |
| [`themes/`](./themes/) | Brand theme files — reserved for future migration of `lib/theme/themes.ts` |

## What lives elsewhere (cross-references)

| Topic | Location | Why not here |
|---|---|---|
| CSS variables (runtime tokens) | [`app/globals.css`](../../app/globals.css) `@theme` block | Tailwind v4 requires the `@theme` block to sit inside the global stylesheet; it cannot be imported from outside `app/` |
| 19 brand themes (runtime data) | [`lib/theme/themes.ts`](../../lib/theme/themes.ts) | Will be moved to `shared/design/themes/themes.ts` in a later PR. Keeping it under `lib/` for now avoids breaking ~30 import sites in this PR |
| `applyTheme()` runtime injector | [`lib/theme/themes.ts`](../../lib/theme/themes.ts) | Same as above |
| UI primitives (Button, Input, ...) | `shared/ui/` (pending PR #4) | Primitives consume tokens; tokens do not consume primitives |
| Analytics event registry | `shared/analytics/` (pending PR #5) | Tracking is a separate cross-cutting concern |

## Coordination rules

The three sources of token truth must stay in sync:

1. **`DESIGN.md`** — the human-readable contract.
2. **`tokens/*.ts`** — the TypeScript values (used by JS code: animations, matchMedia, conditional styling).
3. **`globals.css` `@theme`** — the runtime CSS variables (used by Tailwind utilities + raw `var(--token)`).

When you change a token: update all three. CI script `scripts/audit-tokens-sync.mjs` (added in PR #2) will fail the build if they drift.

## Adding a new token

1. Add it under `tokens/<category>.ts` and re-export from `tokens/index.ts`.
2. Declare its CSS variable under `app/globals.css` `@theme`.
3. Document it in `DESIGN.md` §1 token taxonomy table.
4. If it is theme-dependent, add the override across all 19 themes in `lib/theme/themes.ts`.

## Adding a new primitive (Button, Input, ...)

The primitive's spec section in `DESIGN.md` §2 is written first. The implementation in `shared/ui/primitives/` consumes the tokens listed in the spec. The spec is the source of truth — the code follows it.
