# Documentación funcional — TrainingView (web)

> **Qué es esto.** Un doc por apartado de la web: **qué hace** (funciones), **para qué** (propósito), **cómo se comporta** (interacción), **con qué conecta** (flujos/endpoints) y su **estado actual** (construido vs pendiente). Es la spec viva del producto de cara a negocio, diseño y backend. Ticket padre: **TV-549**.

## 🔁 Regla de oro: mantener al día

**Si cambias una página/feature, actualizas su doc en el mismo cambio (PR).** El doc deja de ser fuente de verdad en el momento en que el código avanza y el doc no.

- Cada doc cita en su cabecera (`> Fuente (código):`) los archivos de los que sale. **Si tocas esos archivos, revisa el doc.**
- Regla recogida también en [`apps/web/CLAUDE.md` §6](../../CLAUDE.md) (tabla de Engineering rules).
- Al crear una página nueva → crear su `docs/functional/<página>.md` + añadirla a este índice.

## Índice

### Landing / marketing (público)
| Doc | Ruta | Fuente principal |
| --- | --- | --- |
| [landing.md](./landing.md) | `/` | `app/(landing)/` bloques |
| [pricing.md](./pricing.md) | `/pricing` | `lib/data/pricing.ts` |
| [features.md](./features.md) | `/features` | `app/(landing)/features` |
| [faq.md](./faq.md) | `/faq` | `lib/data/faq.ts` |
| [contact.md](./contact.md) | `/contact` | `app/(landing)/contact` |
| [support.md](./support.md) | `/support` | `lib/data/helphub.ts` |
| [blog.md](./blog.md) | `/blog` (+ `/blog/[slug]`) | `lib/data/blog.ts` |
| [success.md](./success.md) | `/cases` | `lib/data/company.ts` |
| [company.md](./company.md) | `/company` | `app/(landing)/company` |
| [legal.md](./legal.md) | `/legal/{privacy,terms,cookies,notice}` | `lib/data/legal.ts` |
| [press.md](./press.md) | `/press` | `app/(landing)/press` |

### Auth
| Doc | Ruta | Fuente principal |
| --- | --- | --- |
| [login.md](./login.md) | `/auth/login` | `features/auth/` |
| [register.md](./register.md) | `/auth/sign-up` | `features/auth/` |
| [recovery.md](./recovery.md) | `/auth/recovery` | `features/auth/` |

### App (autenticada)
| Doc | Ruta | Fuente principal |
| --- | --- | --- |
| [onboarding.md](./onboarding.md) | `/onboarding/*` | `features/onboarding/` |
| [home.md](./home.md) | `/home` | `features/home/` |
| [calendario.md](./calendario.md) | `/app/planning/calendar` | `features/planning/calendar/` |
| [temporadas.md](./temporadas.md) | `/season/[seasonSlug]/plan` | `features/planning/seasons/` |
| [sesiones.md](./sesiones.md) | `/app/planning/sessions` (+ editor) | `features/planning/sessions/` |
| [settings.md](./settings.md) | `/settings/*` | `features/account/` |

### Admin / back-office (app separada `apps/back-office`)
| Doc | Ruta | Fuente principal |
| --- | --- | --- |
| [admin-backoffice.md](./admin-backoffice.md) | `/admin/*` | `apps/back-office/` |
| [admin-catalogos.md](./admin-catalogos.md) | `/admin/sports-catalog`, `/admin/dictionaries` | `apps/back-office/features/` |

## Convenciones

- **Rutas**: slugs en inglés con prefijo de locale `always` → la ruta real es `/{locale}/...` (hoy `es`). Los docs citan la ruta canónica sin locale por brevedad.
- **Estado real vs mock**: cada doc marca qué endpoints son REAL en backend y cuáles transport-mock (ver [`../BACKEND_HANDOFF.md`](../BACKEND_HANDOFF.md)).
- **Honestidad**: los docs reflejan lo que EXISTE en el código, incluidos placeholders/gaps (no la aspiración). Si un doc dice "pendiente", es que el código aún no lo tiene.
