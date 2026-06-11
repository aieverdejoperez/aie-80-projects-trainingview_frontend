# Documentación funcional — Contacto (/{locale}/contact)

> Ticket: TV-631 · Padre: TV-549. **Mantener al día**: si cambian los archivos fuente de abajo, actualizar este doc.
> Fuente (código):
> - `app/(landing)/contact/page.tsx` — composición: `ContactHero` + cuerpo 2 columnas (form + sidebar de canales).
> - `components/marketing/contact-form.tsx` — `ContactForm` (client) con validación y envío simulado.
> - `lib/data/contact.ts` — datos: 7 motivos de contacto (`CONTACT_REASONS`) + 5 tarjetas de canal (`CONTACT_CHANNELS`).
> - `lib/routes/config.ts` — ruta declarada (`landing.contact`, slug `contact`, sitemap: true).

## Funciones
- Hero (`ContactHero`): kicker "Contacto", título "Estamos aquí para ayudarte" y subtítulo (respuesta <24h laborables). Estático.
- Formulario de contacto (`ContactForm`, 640px) con los campos:
  - `reason` (select, requerido) — 7 opciones de `CONTACT_REASONS`: Comercial/Ventas (`sales`, por defecto), Solicitar demo (`demo`), Partners (`partners`), Prensa (`press`), Soporte técnico (`support`), Privacidad/DPO (`privacy`), Seguridad (`security`).
  - `firstName` (Nombre, requerido, mín. 2 caracteres).
  - `lastName` (Apellidos, requerido, mín. 2 caracteres).
  - `email` (requerido, valida formato con regex tipo RFC 5322 simplificada).
  - `company` (Empresa, opcional) — **se oculta cuando `reason === 'support'`**.
  - `message` (textarea, requerido, mín. 30 caracteres).
  - `gdprConsent` (checkbox, requerido) — enlaza a la política de privacidad (`ROUTES.landing.legal.privacy()`).
  - `honeypot` — campo trampa anti-spam invisible (off-screen, `aria-hidden`, `tabIndex={-1}`).
- Botón de envío: muestra "Enviar mensaje →" / "Enviando…" y se deshabilita mientras `status === 'submitting'`.
- Estados de resultado: pantalla de éxito (con el email de confirmación y botón "Enviar otro mensaje" que resetea el form) y banner de error (`role="alert"`).
- Sidebar de canales (`aside`, 456px): 5 tarjetas `CONTACT_CHANNELS` con icono, título, email y helper, cada una enlace `mailto:` — Soporte general, Comercial/Demos, Prensa, Privacidad/DPO, Seguridad.

## Propósito
- Canalizar todo contacto entrante (comercial, demos, partners, prensa, soporte, privacidad, seguridad) a través de un único formulario tipado, más accesos directos por email para cada área.
- Página pública indexable (sitemap: true), réplica fiel del frame Figma 8454:22.

## Comportamiento esperado
- Validación client-side en el submit (`validate()`): si hay errores se muestran por campo (`role="alert"`) y no se envía.
- Anti-spam: si el honeypot está relleno, el submit retorna en silencio (bot detectado).
- Envío **simulado/mock**: `handleSubmit` espera 600ms (`setTimeout`) y marca éxito; caso de error reproducible si el email empieza por `blocked@` → estado `error`. No hay llamada HTTP real.
- Tras éxito, se renderiza la tarjeta de confirmación citando el email introducido; "Enviar otro mensaje" vuelve al estado inicial.
- El campo Empresa aparece/desaparece según el motivo (oculto en Soporte técnico).

## Conexiones
- **No hay contrato Zod ni handler MSW ni endpoint** para el envío del formulario: confirmado que no existe ningún `*contact*.contract.ts` ni `*contact*.handlers.ts` en `apps/app`. La sumisión es un mock inline (`new Promise(setTimeout)`), pendiente de cablear contra backend.
- Datos locales: `lib/data/contact.ts` (`CONTACT_REASONS`, `CONTACT_CHANNELS`).
- Enlaces salientes: política de privacidad (`ROUTES.landing.legal.privacy()`); 5 enlaces `mailto:` (soporte@, ventas@, prensa@, dpo@, security@trainingview.com).

## Estado actual
- Página y formulario completos a nivel de UI/UX y validación, pero el **envío es mock-only** (no persiste ni llega a backend).
- **Pendiente de integración**: definir contrato (`POST` de contacto), handler MSW y endpoint transport-mock en `AppApi` siguiendo el patrón de CLAUDE.md §4 (slug en inglés, casing decidido en el contrato). El validador de email es una regex simple; el rate-limit de servidor está marcado como "deferido" en el comentario del componente.
- El honeypot es la única defensa anti-spam activa hoy (sin captcha ni rate-limit real).
