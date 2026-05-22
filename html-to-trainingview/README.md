# `html-to-trainingview/`

Drop raw HTML/CSS prototypes here. Claude Code (or any AI assistant operating on this repo) reads from `_inbox/`, transforms the markup to comply with the TrainingView design system, and emits the resulting React component(s) into the matching feature folder. The original raw file is moved to `_processed/` for traceability.

## Why this folder exists

Designs frequently arrive as standalone HTML/CSS snippets (figma export, Webflow export, ChatGPT generated mockup, Tailwind Play link). Pasting them into the codebase as-is breaks the design contract: they ship literal colors, ad-hoc spacing, inline event handlers, and no analytics. This folder is the controlled airlock that lets us accept raw HTML without polluting the codebase.

## Workflow

```
1. You drop a file into html-to-trainingview/_inbox/
       e.g. _inbox/2026-05-22-pricing-hero.html

2. You tell Claude Code:
       "Adapt _inbox/2026-05-22-pricing-hero.html to features/landing/pages/pricing-hero.tsx"

3. Claude Code:
   a. Reads the HTML from _inbox/.
   b. Maps every literal color → CSS variable (var(--color-*)).
   c. Maps every spacing/radius/shadow → token.
   d. Replaces raw <button>, <input>, <h1>… with primitives from @/shared/ui.
   e. Adds eventId to every interactive element. Adds the matching entries to
      shared/analytics/events.ts if they do not exist.
   f. Wraps the page in the existing layout / shell.
   g. Writes the result to the target path.
   h. Moves the source file to _processed/ with a date prefix.
   i. Reports the diff and any tokens/events created.

4. You review the diff, run typecheck + lint + tokens:audit, merge.
```

## What Claude must check before generating output

| Check | Tool / reference |
|---|---|
| Every color is `var(--color-*)` | `shared/design/DESIGN.md` §1 token taxonomy |
| Every spacing comes from the scale | `shared/design/tokens/spacing.ts` |
| Every radius / shadow / motion is a token | `shared/design/tokens/` + `globals.css` `@theme` |
| No `<button>` / `<input>` / `<h1>` raw HTML | Use `@/shared/ui` primitives |
| Every Button has `eventId` | `shared/analytics/events.ts`; create new entries if needed |
| Forms go through `useTypedForm` | `shared/forms/use-typed-form.ts` |
| Theme switching still works | New CSS values must not break the 19 themes; verify by reading `lib/theme/themes.ts` |
| Accessibility | Focus-visible ring, ARIA where required, contrast ≥ AA, reduced-motion honored |
| Component lives in the right feature folder | `features/<x>/components/` or `features/<x>/pages/` per `DESIGN.md` |

## What Claude must NOT do

- Do not commit changes; produce the file and let the human review.
- Do not modify the original HTML in `_inbox/` — only move it to `_processed/` after success.
- Do not invent new color tokens or spacing scales to match the HTML — round to the nearest existing token instead. Flag any value that genuinely cannot be expressed within the current tokens, so the human can decide whether to extend the scale.
- Do not introduce new dependencies; the existing stack (Tailwind v4, CVA, Radix, ky, Zod) covers everything.
- Do not skip the analytics step "for now". Without `eventId`, Button does not compile.

## Folder layout

```
html-to-trainingview/
├── _inbox/         Drop raw HTML here. Filenames may be anything; date prefix recommended.
├── _processed/     Auto-moved after successful adaptation. Date prefix is added.
└── README.md       This file.
```

## Conventions

- One feature per HTML file. Splitting cross-cutting markup is human work, not Claude work.
- Spanish copy stays Spanish; English copy stays English.
- If the HTML contains placeholder data (`{name}`, `[lorem]`), preserve it as Storybook-style props; the human wires the real data source.
- If the HTML references images, drop them under `public/imported/` and reference via `next/image`.
- Mark every newly-created `eventId` with a comment in `events.ts` saying which HTML it came from.

## Pending tooling (not blocking the workflow today)

- `scripts/import-html.mjs` — automation that does the moves and the lint runs once a file is generated. Today the move is a manual `git mv`.
- `npm run import-html -- <file>` — wrapper for the above.

These can ship in a later PR; the workflow is operational without them because Claude Code can perform the steps directly.
