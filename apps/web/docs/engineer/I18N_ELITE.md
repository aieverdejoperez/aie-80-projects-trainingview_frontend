# Motor i18n elite — arquitectura y plan

> Cómo TrainingView gestiona los idiomas: **rápido (SSR, sin lag), type-safe, y gestionado desde el back-office**. Decisión SDD tras revisión (ver memoria `project-i18n-ssot-static`).

## Principios (SSoT)

1. **Código = fuente única de verdad en runtime.** Los diccionarios estáticos tipados `lib/i18n/dictionaries/*.ts` (es = idioma fuente) son lo que se sirve. Se resuelven en **SSR/build** → **cero fetch en runtime, cero lag, SEO perfecto** (es justo lo que hace Netflix/Vercel: traducción resuelta en build/edge, no en cliente).
2. **El back-office es la superficie de GESTIÓN** de idiomas. El apartado `/admin/i18n` (app `apps/back-office`) edita traducciones contra `GET/PATCH backoffice/i18n`. No es el runtime; es la UI de traducción/operación.
3. **Build-sync** = el puente entre ambos. NO se sirve i18n del backend en runtime (eso se probó y se revirtió: prematuro, 2 fuentes vivas, flash SSR). En su lugar, las traducciones del back-office se **materializan en los dicts estáticos en build** → una sola fuente en runtime, gestionable por operadores.

```
  Operador (back-office /admin/i18n)
        │  edita traducciones  (PATCH backoffice/i18n/{key})
        ▼
  Store i18n del backend  ──build-sync (import, fase 2)──▶  lib/i18n/dictionaries/*.ts  ──SSR──▶  App (sin lag)
        ▲                                                          │
        └──────────────  build-sync (export, fase 1)  ◀───────────┘  (seed inicial: el copy del código va al store)
```

## Formato del puente

- **Dicts (runtime):** `export const <NS>_DICTIONARIES: Record<Locale, <NS>Dict>` con interface tipada + un const por locale. `es` es fuente; el resto, traducción real (o fallback).
- **Store back-office (gestión):** `I18nResponse = { supportedLocales, defaultLocale, entries:[{ key (dotted), values:{locale:string} }] }`.
- **Clave canónica:** `<namespace>.<ruta.anidada>` — p.ej. `auth.brand_panel.bullet_scope`. El namespace = nombre del fichero del dict.

## Fases

### ✅ Fase 1 — build-sync EXPORT (hecho)

`npm run i18n:export` (`scripts/i18n-sync.mjs`, corre con **tsx** cargando los `.ts` reales) aplana **todos** los dicts al formato del back-office (`{ entries:[{key, values}] }`) → `lib/i18n/.generated/i18n-export.json` (gitignored). **543 keys · 7 namespaces · 7 locales.** Sirve para **sembrar el store del back-office** con el copy actual, para que el operador tenga qué gestionar. También reporta deuda de traducción (keys con `en=es`).

### Fase 2 — build-sync IMPORT (siguiente)

Script inverso: `GET backoffice/i18n` (lo que el operador editó) → **actualiza los valores** de los dicts `.ts` por locale (manteniendo estructura + tipos; `es` sigue siendo fuente). Corre en CI antes del build: operador edita → CI regenera dicts → deploy. Runtime sigue 100% estático. Requiere el backend i18n real (hoy es transport-mock en `TV-364`); mientras, corre contra el mock.

### Fase 3 — carga per-locale en runtime (optimización a escala)

Hoy cada componente empaqueta `Record<Locale, T>` (los 7 locales). En MVP es-only los 6 restantes son fallback → el coste de bundle es mínimo y **no hay lag** (es estático/SSR). Cuando haya copy real en varios locales, migrar a **carga server-side solo del locale activo** (dynamic import por locale en RSC) → el bundle cliente lleva 1 locale, no 7. Migración por fases (auth/onboarding primero como patrón, luego barrido). **No** volver al fetch runtime (rompe SSR/SEO/SSoT).

## Calidad

- `npm run i18n:audit` — radar de deuda de traducción (es = fuente; detecta locales en fallback). `--strict` rompe el build si hay fallbacks.
- Las keys nuevas se añaden al dict (7 locales) y se reflejan en el export. Nunca copy hardcodeada en views (ver [`VIEW_AUTHORING.md`](./VIEW_AUTHORING.md)).
