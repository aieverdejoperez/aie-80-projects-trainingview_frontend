# Documentación funcional — Press kit (/{locale}/press)

> Ticket: TV-637 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `app/(landing)/press/page.tsx` — página completa (client component, `'use client'`, todo el markup inline).
> - `lib/data/company.ts` — datos: `QUICK_FACTS` (4), `PRESS_ASSETS` (5 recursos descargables), `PRESS_BOILERPLATE` (texto corporativo).
> - `lib/routes/config.ts` — ruta declarada (`landing.press`, slug `press`, sitemap: true).

## Funciones
- Hero: kicker "Press kit", título "Recursos para periodistas y partners" + subtítulo. Estático.
- Quick facts (`CMP-LND-QuickFactCard`): grid de 4 tarjetas de `QUICK_FACTS` — Fundada (2025), HQ (Valencia, ES), Sector (Sport-Tech), Estado (Beta abierta).
- Recursos descargables (`CMP-LND-PressAssetRow`): 5 filas de `PRESS_ASSETS` (logo pack, screenshots HD, fact sheet, biografías, guía de marca) con emoji, título, descripción y botón "↓ Descargar".
- Boilerplate corporativo (`CMP-LND-BoilerplateBlock`): texto `PRESS_BOILERPLATE` + botón "Copiar texto" que usa `navigator.clipboard.writeText`; el botón cambia a "✓ Copiado al portapapeles" durante 2s (`useState` + `setTimeout`).
- Contacto prensa: bloque final con `prensa@trainingview.com` y botón `mailto:` "Enviar email".

## Propósito
- Centralizar los recursos de prensa/partners: datos rápidos de empresa, activos de marca descargables, boilerplate corporativo copiable y un canal de contacto de prensa.
- Página pública indexable (sitemap: true), réplica fiel del frame Figma 8455:18.

## Comportamiento esperado
- "Copiar texto" copia el boilerplate al portapapeles y da feedback temporal (2s); si la Clipboard API falla, se ignora silenciosamente (`try/catch` vacío).
- "Enviar email" abre el cliente de correo hacia prensa@trainingview.com.

## Conexiones
- Datos 100% locales en `lib/data/company.ts` (`QUICK_FACTS`, `PRESS_ASSETS`, `PRESS_BOILERPLATE`). Sin contrato Zod ni MSW.
- API del navegador: Clipboard (`navigator.clipboard`).
- Enlace `mailto:` a prensa@trainingview.com.

## Estado actual
- Página completa a nivel visual y de contenido, pero las **descargas no están implementadas**: el botón "↓ Descargar" ejecuta `alert('Descarga signed URL pendiente — POST /api/v1/press/assets/[id]')`. Es un placeholder explícito.
- **Pendiente de integración backend**: endpoint de descarga por signed URL (`POST /api/v1/press/assets/[id]` según el propio comentario del código). No existe contrato ni handler MSW de press en `apps/web`.
- El copiado de boilerplate sí es funcional (client-side, Clipboard API). Los quick facts y assets son contenido hardcodeado de marketing.
