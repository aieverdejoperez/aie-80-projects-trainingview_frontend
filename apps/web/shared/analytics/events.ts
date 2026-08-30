// Typed event registry — single source of truth for every analytics event the
// frontend can emit. Adding an event = adding an entry here. The TS union
// `EventId` is consumed by `shared/ui/primitives/Button`, `useTrack()`, and the
// upstream pipeline. Strings at call sites do not compile.
//
// Naming convention: `<domain>.<feature>.<action>` (lowercase, dot-separated).
// Documented in shared/design/DESIGN.md §10.

import type { EventCategory } from './consent';

interface EventSpec {
  /** Consent bucket the event falls under. */
  category: EventCategory;
  /** Free-text description for the analytics dashboard. */
  description: string;
  /** Optional schema of allowed `eventProps` keys (informational; not enforced at runtime yet). */
  props?: Record<string, string | readonly string[]>;
}

export const Events = {
  'social.community.group.toggle': {
    category: 'analytics',
    description: 'User joined or left a community group.',
  },
  'social.community.event.rsvp': {
    category: 'analytics',
    description: 'User RSVPd to a community event.',
  },
  'social.community.challenge.join': {
    category: 'analytics',
    description: 'User joined a challenge from its detail screen.',
  },
  'social.community.challenge.open': {
    category: 'analytics',
    description: 'User opened a challenge detail from the list.',
  },
  'social.community.scope': {
    category: 'analytics',
    description: 'User narrowed the community search by scope, reused or cleared a recent search.',
  },
  'app.pwa.install': {
    category: 'analytics',
    description: 'User clicked to install the PWA',
  },
  'app.pwa.dismiss': {
    category: 'analytics',
    description: 'User dismissed the PWA install prompt',
  },
  'app.pwa.close': {
    category: 'analytics',
    description: 'User closed the PWA install prompt',
  },
  'push_prompt.activate': {
    category: 'analytics',
    description: 'User clicked activate on the push notification prompt',
  },
  'push_prompt.dismiss': {
    category: 'analytics',
    description: 'User clicked not now on the push notification prompt',
  },
  'planning.season.retry_load': {
    category: 'analytics',
    description: 'User retried loading the season list',
  },
  'planning.season.not_found_fallback': {
    category: 'analytics',
    description: 'User clicked to go to fallback season from not-found page',
  },
  'planning.season.coach_empty_roster': {
    category: 'analytics',
    description: 'Coach clicked to go to roster from coach own season empty state',
  },
  'siku.admin.kill_switch': {
    category: 'analytics',
    description: 'Admin toggled the SIKU kill switch',
  },
  'siku.admin.save_config': {
    category: 'analytics',
    description: 'Admin saved the SIKU agent config',
  },
  'siku.admin.profile.create': {
    category: 'analytics',
    description: 'Admin clicked Create Profile',
  },
  'siku.admin.profile.edit': {
    category: 'analytics',
    description: 'Admin clicked Edit Profile',
  },
  'siku.admin.profile.delete': {
    category: 'analytics',
    description: 'Admin clicked Delete Profile',
  },
  'siku.admin.profile.cancel': {
    category: 'analytics',
    description: 'Admin cancelled profile edit',
  },
  'relationships.request': {
    category: 'necessary',
    description: 'User requested a relationship.',
  },
  'relationships.accept': {
    category: 'necessary',
    description: 'User accepted a relationship.',
  },
  'relationships.reject': {
    category: 'necessary',
    description: 'User rejected a relationship.',
  },
  'relationships.tab.select': {
    category: 'analytics',
    description: 'User selected a relationship tab.',
  },
  // ── Auth ────────────────────────────────────────────────────────────
  'auth.login.submit': {
    category: 'necessary',
    description: 'User submitted the login form.',
    props: { method: ['password', 'magic_link', 'sso'] },
  },
  'auth.login.toggle_password': {
    category: 'necessary',
    description: 'User toggled password visibility on the login form.',
  },
  'auth.login.success': {
    category: 'necessary',
    description: 'Login succeeded.',
  },
  'auth.login.error': {
    category: 'necessary',
    description: 'Login failed.',
    props: {
      reason: ['invalid_credentials', 'account_blocked', 'too_many_attempts', 'captcha_required'],
    },
  },
  'auth.register.submit': {
    category: 'analytics',
    description: 'User submitted the registration form.',
  },
  'auth.register.success': {
    category: 'analytics',
    description: 'Registration succeeded.',
  },
  'auth.register.verify_email': {
    category: 'necessary',
    description: 'User submitted the email verification OTP after registration.',
  },
  'auth.register.resend_code': {
    category: 'analytics',
    description: 'User requested a new email verification code.',
  },
  'auth.register.intent_continue': {
    category: 'analytics',
    description: 'User confirmed their profile/intent in the registration wizard (Step 2).',
  },
  'auth.register.intent_back': {
    category: 'analytics',
    description: 'User went back from the profile/intent step of the registration wizard.',
  },
  'auth.magic_link.send': {
    category: 'analytics',
    description: 'User requested a magic-link email.',
  },
  'auth.magic_link.success': {
    category: 'analytics',
    description: 'Magic-link request returned success (email sent or anti-enum match).',
  },
  'auth.magic_link.error': {
    category: 'analytics',
    description: 'Magic-link request failed (network or 5xx).',
  },
  'auth.magic_link.resend': {
    category: 'analytics',
    description: 'User clicked resend on the magic-link sent screen.',
  },
  'auth.magic_link.verify': {
    category: 'necessary',
    description: 'User exchanged a magic-link token for a session (login callback).',
  },
  'auth.sso.start': {
    category: 'analytics',
    description: 'User initiated an SSO login.',
    props: { provider: ['google', 'apple', 'microsoft', 'facebook'] },
  },
  'auth.2fa.verify': {
    category: 'necessary',
    description: '2FA TOTP code verified.',
  },
  'auth.2fa.paste_code': {
    category: 'necessary',
    description: '2FA code pasted from clipboard.',
  },
  'auth.2fa.recovery': {
    category: 'necessary',
    description: '2FA recovery code used.',
  },
  'auth.password.change': {
    category: 'necessary',
    description: 'User changed their password.',
  },
  'auth.password.recovery': {
    category: 'necessary',
    description: 'User requested password recovery.',
  },
  'auth.password.reset_token': {
    category: 'necessary',
    description: 'User set a new password via a recovery token (magic-link).',
  },
  'auth.logout': { category: 'necessary', description: 'User logged out.' },

  // ── Landing / marketing ─────────────────────────────────────────────
  'landing.hero.cta.primary.click': {
    category: 'marketing',
    description: 'Hero primary CTA clicked.',
  },
  'landing.hero.cta.secondary.click': {
    category: 'marketing',
    description: 'Hero secondary CTA clicked.',
  },
  'landing.pricing.plan.select': {
    category: 'marketing',
    description: 'A pricing plan card was clicked.',
    props: {
      plan: [
        'free',
        'athlete_basic',
        'athlete_premium',
        'coach_basic',
        'coach_pro',
        'coach_elite',
        'health_pro',
        'club_basic',
        'club_premium',
        'club_elite',
        'center_basic',
        'center_premium',
      ],
    },
  },
  'landing.faq.expand': {
    category: 'analytics',
    description: 'A FAQ entry was expanded.',
  },

  // ── Onboarding ──────────────────────────────────────────────────────
  'onboarding.step.next': {
    category: 'analytics',
    description: 'User advanced to the next onboarding step.',
  },
  'onboarding.step.skip': {
    category: 'analytics',
    description: 'User skipped an onboarding step.',
  },
  'onboarding.complete': {
    category: 'analytics',
    description: 'Onboarding completed.',
  },
  'onboarding.catalog.retry': {
    category: 'analytics',
    description:
      'Onboarding: user retried loading the sports catalogue after it failed (R004.C020 / R005.C003).',
  },
  'onboarding.pro.start': {
    category: 'analytics',
    description: 'Pro/coach onboarding: user clicked "Empezar configuración" (R005.C001).',
  },
  'onboarding.pro.next': {
    category: 'analytics',
    description: 'Pro/coach onboarding: advanced to the next wizard step (R005.C002-C009).',
  },
  'onboarding.pro.back': {
    category: 'analytics',
    description: 'Pro/coach onboarding: went back to the previous wizard step.',
  },
  'onboarding.pro.skip': {
    category: 'analytics',
    description: 'Pro/coach onboarding: skipped the wizard / a step (R005).',
  },
  'onboarding.pro.kyc.submit': {
    category: 'analytics',
    description: 'Pro/coach onboarding: submitted KYC documents to verification (R005.C004).',
  },
  'onboarding.pro.invite.send': {
    category: 'analytics',
    description: 'Pro/coach onboarding: sent an athlete invite by email (R005.C009).',
  },
  'onboarding.pro.invite.copy': {
    category: 'analytics',
    description: 'Pro/coach onboarding: copied the athlete invite link (R005.C009).',
  },
  'onboarding.pro.finish': {
    category: 'analytics',
    description: 'Pro/coach onboarding: finished the wizard (R005.C009 → home).',
  },
  'onboarding.business.continue': {
    category: 'analytics',
    description: 'Business onboarding: org type confirmed in R006.C001.',
  },
  'onboarding.business.back': {
    category: 'analytics',
    description: 'Business onboarding: user went back from R006.C001.',
  },

  // ── Account / settings ──────────────────────────────────────────────
  'settings.profile.save': {
    category: 'analytics',
    description: 'Profile changes saved.',
  },
  'settings.privacy.toggle': {
    category: 'analytics',
    description: 'A privacy toggle was switched.',
    props: { field: 'string' },
  },
  'settings.notifications.update': {
    category: 'analytics',
    description: 'Notification preferences updated.',
  },
  'settings.notifications.push.toggle': {
    category: 'analytics',
    description: 'User toggled web push notifications subscription on this device.',
  },
  'settings.preferences.update': {
    category: 'analytics',
    description: 'User preferences updated.',
  },
  'settings.subscription.pause': {
    category: 'analytics',
    description: 'Subscription paused.',
  },
  'settings.subscription.cancel': {
    category: 'analytics',
    description: 'Subscription canceled.',
  },
  'settings.integration.connect': {
    category: 'analytics',
    description: 'External integration connected.',
    props: {
      provider: ['garmin', 'strava', 'apple_health', 'google_fit', 'polar', 'wahoo'],
    },
  },
  'settings.integration.disconnect': {
    category: 'analytics',
    description: 'External integration disconnected.',
  },
  'settings.data.export.request': {
    category: 'necessary',
    description: 'GDPR data export requested.',
  },
  'settings.account.delete.request': {
    category: 'necessary',
    description: 'Account deletion requested.',
  },

  // ── Account / settings · profile + security (R047 / R24.C01-C02) ────
  'settings.profile.discard': {
    category: 'analytics',
    description: 'User discarded unsaved profile changes.',
  },
  'settings.profile.tab.account': {
    category: 'analytics',
    description: 'User opened the account profile tab.',
  },
  'settings.profile.tab.athlete': {
    category: 'analytics',
    description: 'User opened the athlete profile tab.',
  },
  'settings.profile.athlete.discipline.add': {
    category: 'analytics',
    description: 'User added a discipline to the athlete profile.',
  },
  'settings.profile.athlete.discipline.remove': {
    category: 'analytics',
    description: 'User removed a discipline from the athlete profile.',
  },
  'settings.profile.athlete.zones.save': {
    category: 'analytics',
    description: 'User saved custom athlete intensity zones.',
  },
  'settings.profile.athlete.exercise.save': {
    description: 'Guardar configuración personal de ejercicio',
    category: 'necessary',
  },
  'settings.profile.athlete.variant.save': {
    description: 'Guardar configuración personal de variante',
    category: 'necessary',
  },
  'settings.profile.athlete.discipline.select': {
    description: 'Seleccionar disciplina del perfil',
    category: 'necessary',
  },
  'settings.profile.athlete.exercise.select': {
    description: 'Seleccionar ejercicio del perfil',
    category: 'necessary',
  },
  'settings.profile.athlete.variant.select': {
    description: 'Seleccionar variante del perfil',
    category: 'necessary',
  },
  'settings.profile.athlete.zones.discard': {
    category: 'analytics',
    description: 'User discarded unsaved athlete intensity zone changes.',
  },
  'settings.profile.athlete.zones.update_system': {
    category: 'analytics',
    description: 'User explicitly updated athlete zones from the system catalog.',
  },
  'settings.profile.athlete.zones.keep_custom': {
    category: 'analytics',
    description: 'User kept a divergent system snapshot as a custom configuration.',
  },
  'settings.profile.avatar.change': {
    category: 'analytics',
    description: 'User opened the avatar file picker.',
  },
  'settings.profile.avatar.remove': {
    category: 'analytics',
    description: 'User removed the profile avatar.',
  },
  'settings.profile.avatar.crop_cancel': {
    category: 'analytics',
    description: 'User cancelled the avatar crop modal.',
  },
  'settings.profile.avatar.crop_confirm': {
    category: 'analytics',
    description: 'User confirmed the avatar crop.',
  },
  'settings.security.password.change': {
    category: 'necessary',
    description: 'User submitted a password change.',
  },
  'settings.security.password.discard': {
    category: 'analytics',
    description: 'User discarded the password change form.',
  },
  'settings.security.2fa.configure': {
    category: 'necessary',
    description: 'User started 2FA configuration (chose a method).',
  },
  'settings.security.2fa.setup.cancel': {
    category: 'analytics',
    description: 'User cancelled the 2FA setup step.',
  },
  'settings.security.2fa.setup.verify': {
    category: 'necessary',
    description: 'User submitted the 6-digit code to enable 2FA.',
  },
  'settings.security.2fa.codes.copy': {
    category: 'analytics',
    description: 'User copied the 2FA recovery codes.',
  },
  'settings.security.2fa.codes.download': {
    category: 'analytics',
    description: 'User downloaded the 2FA recovery codes.',
  },
  'settings.security.2fa.codes.print': {
    category: 'analytics',
    description: 'User printed the 2FA recovery codes.',
  },
  'settings.security.2fa.codes.complete': {
    category: 'necessary',
    description: 'User confirmed storing recovery codes and completed 2FA setup.',
  },
  'settings.security.2fa.regenerate': {
    category: 'necessary',
    description: 'User regenerated the 2FA recovery codes.',
  },
  'settings.security.2fa.disable': {
    category: 'necessary',
    description: 'User opened the 2FA disable confirmation form.',
  },
  'settings.security.2fa.disable.cancel': {
    category: 'analytics',
    description: 'User cancelled disabling 2FA.',
  },
  'settings.security.2fa.disable.confirm': {
    category: 'necessary',
    description: 'User confirmed disabling 2FA (password + TOTP).',
  },

  // ── Planning ────────────────────────────────────────────────────────
  'planning.session.create': {
    category: 'analytics',
    description: 'A training session was created.',
  },
  'planning.session.duplicate': {
    category: 'analytics',
    description: 'A training session was duplicated.',
  },
  'planning.session.delete': {
    category: 'analytics',
    description: 'A training session was deleted.',
  },
  'planning.season.create': {
    category: 'analytics',
    description: 'A new season plan was created.',
  },
  'planning.season.create.submit': {
    category: 'analytics',
    description: 'Coach confirmed the "New season" minimal create modal.',
  },
  'planning.season.create.cancel': {
    category: 'analytics',
    description: 'Coach cancelled/closed the "New season" create modal.',
  },
  'planning.season.open': {
    category: 'analytics',
    description: 'Coach opened a season from the list (board de coach).',
  },
  'planning.season.edit': {
    category: 'analytics',
    description: 'Coach chose Edit on a season from the row menu.',
  },
  'planning.season.duplicate': {
    category: 'analytics',
    description: 'Coach duplicated a season from the row menu.',
  },
  'planning.season.archive': {
    category: 'analytics',
    description: 'Coach archived a season from the row menu.',
  },
  'planning.season.export_pdf': {
    category: 'analytics',
    description: 'Coach exported a season to PDF from the row menu.',
  },
  'planning.season.delete': {
    category: 'analytics',
    description: 'Coach deleted a season from the row menu.',
  },
  'planning.season.delete.submit': {
    category: 'analytics',
    description: 'Coach confirmed season deletion in the modal.',
  },
  'planning.season.delete.cancel': {
    category: 'analytics',
    description: 'Coach cancelled season deletion in the modal.',
  },
  'planning.season.row_menu.open': {
    category: 'analytics',
    description: 'Coach opened the contextual menu of a season row.',
  },
  'planning.season.filter_athlete': {
    category: 'analytics',
    description: 'Coach changed the athlete filter on the season list.',
  },
  // ── Sección ATLETAS (roster del entrenador: todos, grupos, solicitudes) ──
  'athletes.import.open': {
    category: 'analytics',
    description: 'Coach opened the roster import flow.',
  },
  'athletes.filter.open': {
    category: 'analytics',
    description: 'Coach opened the roster filter panel.',
  },
  'athletes.create.open': {
    category: 'analytics',
    description: 'Coach opened the add-athlete flow.',
  },
  'athletes.list.select': {
    category: 'analytics',
    description: 'Coach expanded an athlete row to see the full record.',
  },
  'athletes.attention.open': {
    category: 'analytics',
    description: 'Coach opened an athlete from the attention worklist.',
  },
  'athletes.requests.open': {
    category: 'analytics',
    description: 'Coach opened the pending requests from the roster sidebar.',
  },
  'athletes.billing.open': {
    category: 'analytics',
    description: 'Coach opened billing from the roster sidebar.',
  },
  'athletes.group.select_member': {
    category: 'analytics',
    description: 'Coach expanded a group member row to see their record.',
  },
  'athletes.group.open_athlete': {
    category: 'analytics',
    description: 'Coach jumped from a group member to their athlete record.',
  },
  'athletes.list.sort': {
    category: 'analytics',
    description: 'Coach changed the roster sort criterion.',
  },
  'athletes.list.filter_sport': {
    category: 'analytics',
    description: 'Coach filtered the roster by sport.',
  },
  'athletes.list.retry': {
    category: 'analytics',
    description: 'Coach retried loading the roster after an error.',
  },
  'athletes.detail.message': {
    category: 'analytics',
    description: 'Coach started a message to the selected athlete.',
  },
  'athletes.detail.assign_plan': {
    category: 'analytics',
    description: 'Coach opened the assign-training-plan flow for an athlete.',
  },
  'athletes.detail.schedule': {
    category: 'analytics',
    description: 'Coach opened the schedule-session flow for an athlete.',
  },
  'athletes.detail.invoices': {
    category: 'analytics',
    description: "Coach opened Billing filtered by this athlete's client.",
  },
  'athletes.detail.report': {
    category: 'analytics',
    description: 'Coach opened the full report of an athlete.',
  },
  'athletes.detail.close': {
    category: 'analytics',
    description: 'Coach collapsed the expanded athlete record.',
  },
  'athletes.requests.view_group': {
    category: 'analytics',
    description: 'Coach opened the group an incoming request is aimed at.',
  },
  'athletes.requests.view_mutuals': {
    category: 'analytics',
    description: 'Coach opened the member list of the group they share with a requester.',
  },
  'athletes.detail.week_range': {
    category: 'analytics',
    description: 'Coach switched the athlete week strip between one and two weeks.',
  },
  'athletes.detail.open_session': {
    category: 'analytics',
    description: 'Coach opened a session of the athlete week strip in the session editor.',
  },
  'athletes.detail.create_season': {
    category: 'analytics',
    description: 'Coach started planning a season for an athlete without one.',
  },
  'athletes.detail.open_season': {
    category: 'analytics',
    description: 'Coach opened the season of an athlete from the detail panel.',
  },
  'athletes.groups.create': {
    category: 'analytics',
    description: 'Coach started creating a new group.',
  },
  'athletes.groups.create.cancel': {
    category: 'analytics',
    description: 'Coach cancelled creating a new group.',
  },
  'athletes.groups.create.submit': {
    category: 'analytics',
    description: 'Coach submitted the form to create a new group.',
  },
  'athletes.groups.create.visibility': {
    category: 'analytics',
    description: 'Coach changed visibility setting while creating a new group.',
  },
  'athletes.detail.view_plan': {
    category: 'analytics',
    description: 'Coach opened the training plan of the selected athlete.',
  },
  'athletes.groups.change_scope': {
    category: 'analytics',
    description: 'Coach switched between owned groups and discoverable groups.',
  },
  'athletes.groups.manage': {
    category: 'analytics',
    description: 'Coach opened the management view of a group they own.',
  },
  'athletes.groups.join': {
    category: 'analytics',
    description: 'Coach requested to join a group.',
  },
  'athletes.groups.open': {
    category: 'analytics',
    description: 'Coach opened the detail of a group.',
  },
  'athletes.group.sort_members': {
    category: 'analytics',
    description: 'Coach changed the sort of the group member table.',
  },
  'athletes.group.search_members': {
    category: 'analytics',
    description: 'Coach searched inside the group member table.',
  },
  'athletes.group.invite': {
    category: 'analytics',
    description: 'Coach opened the invite flow from a group detail.',
  },
  'athletes.group.settings': {
    category: 'analytics',
    description: 'Coach opened the settings of a group.',
  },
  'athletes.group.settings.save': {
    category: 'necessary',
    description: 'Coach saved the settings of a group (PATCH athletes/groups/{id}).',
  },
  'athletes.group.settings.cancel': {
    category: 'analytics',
    description: 'Coach dismissed the group settings dialog without saving.',
  },
  'athletes.group.message_all': {
    category: 'analytics',
    description: 'Coach started a message to the whole group.',
  },
  'athletes.group.retry': {
    category: 'analytics',
    description: 'Coach retried loading a group detail after an error.',
  },
  'athletes.groups.retry': {
    category: 'analytics',
    description: 'Coach retried loading groups after an error.',
  },
  'athletes.requests.accept': {
    category: 'analytics',
    description: 'Coach accepted an incoming athlete request.',
  },
  'athletes.requests.reject': {
    category: 'analytics',
    description: 'Coach rejected an incoming athlete request.',
  },
  'athletes.requests.invite': {
    category: 'analytics',
    description: 'Coach opened the invite-athlete flow from the requests screen.',
  },
  'athletes.requests.retry': {
    category: 'analytics',
    description: 'Coach retried loading requests after an error.',
  },
  // Buscador del diálogo de invitar. Los dos eventos juntos contestan la pregunta que
  // decide si el buscador merece existir: ¿se invita eligiendo de la lista o pegando un
  // correo a mano? Si nadie elige de la lista, el buscador sobra.
  'athletes.invite.pick_suggestion': {
    category: 'analytics',
    description: 'Coach picked a person from the invite search suggestions.',
  },
  'athletes.invite.clear_suggestion': {
    category: 'analytics',
    description: 'Coach cleared the person picked from the invite search suggestions.',
  },
  // F2: editor jerárquico
  'planning.season.back': {
    category: 'analytics',
    description: 'User navigated back from season detail to the seasons list.',
  },
  'planning.season.editor.enter': {
    category: 'analytics',
    description: 'Coach activated the hierarchical editor for a season.',
  },
  'planning.season.editor.cancel': {
    category: 'analytics',
    description: 'Coach cancelled (exited) the hierarchical editor for a season.',
  },
  'planning.calendar.drag': {
    category: 'analytics',
    description: 'A session was dragged on the calendar.',
  },
  'planning.calendar.select': {
    category: 'analytics',
    description: 'User switched the active calendar (multi-calendar).',
  },
  'planning.calendar.create': {
    category: 'analytics',
    description: 'User opened the create-session modal from the calendar.',
  },
  'planning.calendar.create_calendar': {
    category: 'analytics',
    description: 'User created a new calendar (multi-calendar CRUD).',
  },
  // Aviso de cambios sin guardar del creador de planes: qué hace el usuario cuando se le
  // enseña lo que va a perder. Las tres salidas se miden por separado porque la respuesta
  // dice si el aviso sirve: si casi todo el mundo sale sin guardar, es que sobra.
  'planning.creator.unsaved.cancel': {
    category: 'analytics',
    description: 'User went back to editing from the unsaved-changes dialog (R013).',
  },
  'planning.creator.unsaved.discard': {
    category: 'analytics',
    description: 'User left the plan editor discarding unsaved changes (R013).',
  },
  'planning.creator.unsaved.save': {
    category: 'analytics',
    description: 'User saved from the unsaved-changes dialog and continued (R013).',
  },
  // Guardado abortado porque el plan todavía no es válido (sesiones sin modalidad, o
  // ciclos fuera del rango de la temporada). Cuánto se dispara mide un fallo de la
  // pantalla anterior: si sale mucho, es que crear una sesión sin modalidad es demasiado
  // fácil y hay que resolverlo ahí, no en el aviso.
  // ELEGIR a qué temporadas entra alguien. Se mide aparte de `access.save` porque son dos
  // decisiones distintas: una amplía el alcance, la otra ajusta lo que ve dentro de él.
  // `necessary` como el resto de los cambios de consentimiento.
  // Rendimiento (R016). La pantalla usaba el Button LEGACY, que no declara evento: sus
  // cinco acciones no se medían. Al pasarla al del sistema de diseño se declaran aquí.
  'performance.tab.select': {
    category: 'analytics',
    description: 'User switched tab in Performance (rendimiento/zonas/objetivos/logros).',
  },
  'performance.export_pdf': {
    category: 'analytics',
    description: 'User exported the performance report as PDF (R016).',
  },
  'performance.zones.profile.new': {
    category: 'analytics',
    description: 'User started creating a new sport zone profile (R016).',
  },
  'performance.zones.edit_all': {
    category: 'analytics',
    description: 'User opened bulk editing of intensity zones (R016).',
  },
  'performance.goal.create': {
    category: 'analytics',
    description: 'User started creating a performance goal (R016).',
  },
  'planning.coaches.grant.open': {
    category: 'analytics',
    description: 'User opened the dialog to grant access to another season (R014).',
  },
  'planning.coaches.grant.cancel': {
    category: 'analytics',
    description: 'User dismissed the grant-another-season dialog (R014).',
  },
  'planning.coaches.grant.save': {
    category: 'necessary',
    description: 'User granted a person access to another season or to all training (R014).',
  },
  'planning.coaches.grant.remove': {
    category: 'necessary',
    description: 'User revoked a person from one season without ending the relationship (R014).',
  },
  'planning.creator.save_blocked.dismiss': {
    category: 'analytics',
    description: 'User acknowledged the dialog explaining why the plan cannot be saved (R013).',
  },
  // Guardar el plan como plantilla. La pareja mide si el nombre propuesto sirve: mucho
  // cancelado significa que se abre el diálogo sin querer desde el menú de Guardar.
  'planning.creator.save_template.cancel': {
    category: 'analytics',
    description: 'User dismissed the save-as-template dialog (R013).',
  },
  'planning.creator.save_template.confirm': {
    category: 'analytics',
    description: 'User saved the current plan as a reusable template (R013).',
  },
  // Borrado de un nivel del editor de periodización (macro/meso/micro/día). Se mide la
  // pareja porque el diálogo enseña lo que se lleva por delante: si el ratio de cancelados
  // es alto, el aviso está evitando borrados que el `confirm()` del navegador dejaba pasar.
  'planning.creator.delete_cycle.cancel': {
    category: 'analytics',
    description: 'User cancelled deleting a macro/meso/micro/day from the plan editor (R013).',
  },
  'planning.creator.delete_cycle.confirm': {
    category: 'analytics',
    description: 'User confirmed deleting a macro/meso/micro/day from the plan editor (R013).',
  },
  'planning.calendar.day.close': {
    category: 'analytics',
    description: 'User closed the day detail panel of the calendar (R011).',
  },
  'planning.calendar.prev_calendar': {
    category: 'analytics',
    description: 'User stepped to the previous calendar via the season selector.',
  },
  'planning.calendar.next_calendar': {
    category: 'analytics',
    description: 'User stepped to the next calendar via the season selector.',
  },
  'planning.calendar.change_tab': {
    category: 'analytics',
    description: 'User switched the calendar view tab (schedule | week | month).',
  },
  'planning.calendar.toggle_sport_filter': {
    category: 'analytics',
    description: 'User toggled the sport filter on the calendar.',
  },
  'planning.calendar.select_day': {
    category: 'analytics',
    description: 'User selected a day cell in the month grid.',
  },
  'planning.calendar.select_activity': {
    category: 'analytics',
    description: 'User selected a Training activity to manage visibility.',
  },
  'planning.calendar.change_activity_visibility': {
    category: 'analytics',
    description: 'User changed the visibility override of a Training activity.',
  },

  'planning.calendar.open_session': {
    category: 'analytics',
    description: 'User opened a session from the day-detail sidebar.',
  },
  'planning.calendar.session_detail.change_tab': {
    category: 'analytics',
    description: 'User switched tabs inside the session detail modal.',
  },
  'planning.calendar.session_detail.complete': {
    category: 'analytics',
    description: 'User marked a session as completed from the session detail modal.',
  },
  'planning.calendar.session_detail.close': {
    category: 'analytics',
    description: 'User closed the session detail modal.',
  },
  // ── Pestaña MATERIAL de la sesión: la lista de "qué me llevo" ────────
  'planning.calendar.session_detail.material_toggle': {
    category: 'analytics',
    description: 'User ticked/unticked a material item in the session checklist.',
  },
  'planning.calendar.session_detail.material_qty': {
    category: 'analytics',
    description: 'User changed the quantity of a material item.',
  },
  'planning.calendar.session_detail.material_ready_all': {
    category: 'analytics',
    description: 'User marked the whole material checklist as ready.',
  },
  'planning.calendar.session_detail.material_add_open': {
    category: 'analytics',
    description: 'User opened the add-extra-material form.',
  },
  'planning.calendar.session_detail.material_add_submit': {
    category: 'analytics',
    description: 'User added an extra material item to the session checklist.',
  },
  'planning.calendar.session_detail.material_add_cancel': {
    category: 'analytics',
    description: 'User dismissed the add-extra-material form.',
  },
  'planning.calendar.session_detail.material_remove': {
    category: 'analytics',
    description: 'User removed an extra material item they had added.',
  },
  'planning.calendar.session_detail.add_comment': {
    category: 'analytics',
    description: 'User posted a comment on a session.',
  },
  'planning.calendar.session_detail.siku_preset_more_intense': {
    category: 'analytics',
    description: 'User requested Siku to make the session more intense.',
  },
  'planning.calendar.session_detail.siku_preset_more_cadence': {
    category: 'analytics',
    description: 'User requested Siku to focus the session on cadence.',
  },
  'planning.calendar.session_detail.siku_preset_shorten_45': {
    category: 'analytics',
    description: 'User requested Siku to shorten the session to 45 minutes.',
  },
  'planning.calendar.session_detail.siku_voice_record': {
    category: 'analytics',
    description: 'User started voice recording for Siku chat.',
  },
  'planning.calendar.session_detail.siku_send_msg': {
    category: 'analytics',
    description: 'User sent a custom message to Siku AI.',
  },
  'planning.calendar.session_detail.save_library': {
    category: 'analytics',
    description: 'Save workout to library',
  },
  'planning.calendar.session_detail.like_activity': {
    category: 'analytics',
    description: 'Like activity',
  },
  'planning.calendar.session_detail.share_activity': {
    category: 'analytics',
    description: 'Share activity',
  },
  'planning.calendar.session_detail.invite_route': {
    category: 'analytics',
    description: 'Invite to route',
  },
  'planning.calendar.session_detail.copy_route_link': {
    category: 'analytics',
    description: 'Copy route link',
  },
  'planning.calendar.session_detail.create_session': {
    category: 'analytics',
    description: 'Create session',
  },
  'planning.calendar.session_detail.use_session': {
    category: 'analytics',
    description: 'Use session',
  },
  'planning.calendar.session_detail.save_library_original': {
    category: 'analytics',
    description: 'User saved a generated workout to their library.',
  },
  'planning.calendar.session_detail.continue': {
    category: 'analytics',
    description: 'User clicked continue to finalize programming of session.',
  },
  'planning.session.assistant.select_sport': {
    category: 'analytics',
    description: 'User selected a sport in step 1 of session assistant wizard.',
  },
  'planning.session.assistant.skip': {
    category: 'analytics',
    description: 'User skipped the assistant wizard to open prescriptive editor.',
  },
  'planning.session.assistant.continue': {
    category: 'analytics',
    description: 'User clicked continue in step 1 of session assistant wizard.',
  },
  'planning.calendar.expand_day': {
    category: 'analytics',
    description: 'User expanded the overflow sessions of a day cell.',
  },

  // ── Social training ─────────────────────────────────────────────────
  'social.follow': {
    category: 'analytics',
    description: 'User followed another user.',
  },
  'social.unfollow': {
    category: 'analytics',
    description: 'User unfollowed another user.',
  },
  'social.event.join': {
    category: 'analytics',
    description: 'User joined a social event.',
  },
  'social.challenge.join': {
    category: 'analytics',
    description: 'User joined a challenge.',
  },

  // ── Marketplace / commerce ──────────────────────────────────────────
  'marketplace.product.view': {
    category: 'marketing',
    description: 'Marketplace product viewed.',
  },
  'marketplace.product.purchase': {
    category: 'marketing',
    description: 'Marketplace product purchased.',
  },

  // ── Backoffice ──────────────────────────────────────────────────────
  'backoffice.user.suspend': {
    category: 'necessary',
    description: 'Operator suspended a user.',
  },
  'backoffice.user.reactivate': {
    category: 'necessary',
    description: 'Operator reactivated a user.',
  },
  'backoffice.moderation.decide': {
    category: 'necessary',
    description: 'Operator resolved a moderation item.',
  },
  'backoffice.impersonate.start': {
    category: 'necessary',
    description: 'Operator started impersonation.',
  },
  'backoffice.translation.open': {
    category: 'necessary',
    description: 'Operator opened the translation workbench from a catalog screen.',
  },
  'backoffice.translation.load_all': {
    category: 'necessary',
    description: 'Operator confirmed loading all supported locales in the translation workbench.',
  },
  'backoffice.translation.edit.open': {
    category: 'necessary',
    description: 'Operator opened a translation cell for editing.',
  },
  'backoffice.translation.edit.cancel': {
    category: 'necessary',
    description: 'Operator canceled translation editing.',
  },
  'backoffice.translation.edit.save': {
    category: 'necessary',
    description: 'Operator saved a translated value.',
  },

  // ── KYC de distribuidores (back-office) ─────────────────────────────
  // Llegaron con la integración de beta escritos como `eventId={'kyc-…' as any}`, que es
  // exactamente lo que esta unión existe para impedir: un `as any` en el id apaga la
  // comprobación y el evento acaba en analítica con un nombre que nadie ha declarado y
  // que no se puede consultar. Declarados aquí, el `as any` sobra.
  'backoffice.kyc.distributor.open': {
    category: 'necessary',
    description: 'Operator opened a distributor KYC detail.',
  },
  'backoffice.kyc.distributor.create.open': {
    category: 'necessary',
    description: 'Operator opened the create-distributor drawer.',
  },
  'backoffice.kyc.distributor.create.submit': {
    category: 'necessary',
    description: 'Operator submitted the create-distributor form.',
  },
  'backoffice.kyc.distributor.create.cancel': {
    category: 'necessary',
    description: 'Operator canceled the create-distributor form.',
  },
  'backoffice.kyc.distributor.create.close': {
    category: 'necessary',
    description: 'Operator closed the create-distributor drawer.',
  },
  'backoffice.kyc.users.csv_upload': {
    category: 'necessary',
    description: 'Operator uploaded a CSV of distributor users.',
  },
  'backoffice.kyc.users.invite_all': {
    category: 'necessary',
    description: 'Operator invited every user of a distributor at once.',
  },
  'backoffice.kyc.users.invite_one': {
    category: 'necessary',
    description: 'Operator invited one user of a distributor.',
  },

  // ── Navigation (used by SidebarNav, BreadCrumb, etc.) ───────────────
  'nav.sidebar.item.click': {
    category: 'analytics',
    description: 'Sidebar nav item clicked.',
    props: { target: 'string' },
  },
  'nav.cmd.open': {
    category: 'analytics',
    description: 'Command palette opened.',
  },

  // ── Monitoring (R018-R022) ──────────────────────────────────────────
  'monitoring.devices.connect': {
    category: 'analytics',
    description: 'User connected a monitoring device.',
    props: { type: 'string' },
  },
  'monitoring.devices.disconnect': {
    category: 'analytics',
    description: 'User disconnected a monitoring device.',
    props: { type: 'string' },
  },
  'monitoring.test.start': {
    category: 'analytics',
    description: 'User started a test protocol.',
  },
  'monitoring.streaming.connect': {
    category: 'analytics',
    description: 'User connected the streaming source.',
  },

  // ── Business (coach, R029-R035) ─────────────────────────────────────
  'business.dashboard.payment.remind': {
    category: 'necessary',
    description: 'Coach chased an overdue payment from the business summary.',
  },
  'business.dashboard.clients.open': {
    category: 'analytics',
    description: 'Coach jumped from the business summary to the client portfolio.',
  },
  'business.dashboard.billing.open': {
    category: 'analytics',
    description: 'Coach jumped from the business summary to billing.',
  },
  'business.dashboard.reports.open': {
    category: 'analytics',
    description: 'Coach jumped from the business summary to reports.',
  },
  'business.clients.open': {
    category: 'analytics',
    description: 'Coach opened a client.',
  },
  'business.clients.new': {
    category: 'analytics',
    description: 'Coach started creating a client.',
  },
  'business.clients.lifecycle.filter': {
    category: 'analytics',
    description: 'Coach filtered the client portfolio by lifecycle stage.',
  },
  'business.clients.create': {
    category: 'necessary',
    description: 'Coach created a client (born as a lead).',
  },
  'business.clients.back': {
    category: 'analytics',
    description: 'Coach went back from a client file to the portfolio.',
  },
  'business.clients.status.change': {
    category: 'necessary',
    description: 'Coach moved a client to another lifecycle stage from their file.',
  },
  'business.clients.form.cancel': {
    category: 'analytics',
    description: 'Coach dismissed a client dialog without saving.',
  },
  'business.clients.form.invite': {
    category: 'analytics',
    description: 'Coach toggled whether the new client gets an invitation email.',
  },
  'business.clients.form.method': {
    category: 'analytics',
    description: 'Coach picked the payment method while subscribing a client to a service.',
  },
  'business.clients.form.automatic': {
    category: 'analytics',
    description: 'Coach toggled automatic charging while subscribing a client to a service.',
  },
  'business.subscriptions.new': {
    category: 'analytics',
    description: 'Coach opened the dialog to subscribe a client to a service.',
  },
  'business.subscriptions.create': {
    category: 'necessary',
    description: 'Coach subscribed a client to a service.',
  },
  'business.subscriptions.pause': {
    category: 'necessary',
    description: 'Coach paused a subscription (leaves MRR, stops generating charges).',
  },
  'business.subscriptions.resume': {
    category: 'necessary',
    description: 'Coach resumed a paused subscription.',
  },
  'business.subscriptions.cancel': {
    category: 'necessary',
    description: 'Coach cancelled a subscription (kept as history, never deleted).',
  },
  'business.services.create': {
    category: 'analytics',
    description: 'Coach created a service.',
  },
  'business.services.edit': {
    category: 'analytics',
    description: 'Coach edited a service.',
  },
  'business.services.delete': {
    category: 'analytics',
    description: 'Coach deleted a service.',
  },
  'business.services.archive': {
    category: 'analytics',
    description:
      'Coach archived or re-published a service (stops new sign-ups, keeps current ones).',
  },
  'business.services.form.cancel': {
    category: 'analytics',
    description: 'Coach dismissed the service form without saving.',
  },
  'business.services.form.period': {
    category: 'analytics',
    description: 'Coach picked the billing period in the service form.',
  },
  'business.services.form.capacity': {
    category: 'analytics',
    description: 'Coach toggled the seat limit in the service form.',
  },
  'business.services.form.published': {
    category: 'analytics',
    description: 'Coach toggled whether the service is on sale in the service form.',
  },
  'business.services.form.price_policy': {
    category: 'analytics',
    description: 'Coach chose whether a price change applies to existing subscriptions.',
  },
  'business.services.delete_blocked.dismiss': {
    category: 'analytics',
    description:
      'Coach dismissed the notice explaining a service with subscriptions cannot be deleted.',
  },
  'business.invoices.create': {
    category: 'necessary',
    description: 'Coach created an invoice.',
  },
  'business.invoices.filter': {
    category: 'analytics',
    description: 'Coach filtered the invoice list by status.',
  },
  'business.invoices.filter_client_clear': {
    category: 'analytics',
    description: 'Coach cleared the client filter reached from an athlete record.',
  },
  'business.invoices.open': {
    category: 'analytics',
    description: 'Coach opened the detail panel of an invoice.',
  },
  'business.invoices.close': {
    category: 'analytics',
    description: 'Coach closed the invoice detail panel.',
  },
  'business.invoices.download': {
    category: 'necessary',
    description: 'Coach downloaded the PDF of an invoice.',
  },
  'business.invoices.send': {
    category: 'necessary',
    description: 'Coach sent an invoice to the client.',
  },
  'business.invoices.mark_paid': {
    category: 'necessary',
    description: 'Coach registered the payment of an invoice.',
  },
  'business.invoices.rectify': {
    category: 'necessary',
    description: 'Coach issued a corrective invoice (rectificativa) for an existing one.',
  },
  'business.marketing.campaign.create': {
    category: 'analytics',
    description: 'Coach created a marketing campaign.',
  },

  // ── Train-link (marketplace coaching, R036-R041) ────────────────────
  'trainlink.network.contact': {
    category: 'analytics',
    description: 'Athlete contacted a coach.',
  },
  'trainlink.proposals.create': {
    category: 'necessary',
    description: 'A proposal was created.',
  },
  'trainlink.proposals.accept': {
    category: 'necessary',
    description: 'A proposal was accepted.',
  },
  'trainlink.proposals.reject': {
    category: 'necessary',
    description: 'A proposal was rejected.',
  },
  'trainlink.reviews.create': {
    category: 'analytics',
    description: 'A review was submitted.',
  },
  'trainlink.config.save': {
    category: 'analytics',
    description: 'Coach saved train-link config.',
  },

  // ── Social training (R023-R027) ─────────────────────────────────────
  'social.groups.join': {
    category: 'analytics',
    description: 'User joined a group.',
  },
  'social.groups.leave': {
    category: 'analytics',
    description: 'User left a group.',
  },
  'social.challenges.join': {
    category: 'analytics',
    description: 'User joined a challenge.',
  },
  'social.routes.save': {
    category: 'analytics',
    description: 'User saved a route.',
  },
  'social.routes.plan': {
    category: 'analytics',
    description: 'User opened the planner from a shared route.',
  },
  'social.events.rsvp': {
    category: 'analytics',
    description: 'User RSVPed to an event.',
  },

  // ── Messaging (R010) ────────────────────────────────────────────────
  'messaging.thread.open': {
    category: 'analytics',
    description: 'User opened a message thread.',
  },
  'messaging.thread.send': {
    category: 'necessary',
    description: 'User sent a message.',
  },
  'messaging.thread.mute': {
    category: 'analytics',
    description: 'User muted or unmuted a message thread.',
  },

  // ── Feed (R009) ─────────────────────────────────────────────────────
  'feed.item.like': {
    category: 'analytics',
    description: 'User liked a feed item.',
  },
  'feed.item.comment': {
    category: 'analytics',
    description: 'User commented on a feed item.',
  },
  'feed.item.share': {
    category: 'analytics',
    description: 'User shared a feed item (system share sheet or link copied).',
  },
  'feed.post.create': {
    category: 'analytics',
    description: 'User published a post on the wall.',
  },

  // ── Marketplace (R042) ──────────────────────────────────────────────
  'marketplace.product.open': {
    category: 'analytics',
    description: 'User opened a product.',
  },
  'marketplace.cart.add': {
    category: 'analytics',
    description: 'User added a product to cart.',
  },
  'marketplace.cart.remove': {
    category: 'analytics',
    description: 'User removed a product from cart.',
  },
  'marketplace.checkout.submit': {
    category: 'necessary',
    description: 'User submitted checkout.',
  },

  // ── Planning sub-stubs (R014/R015/R017) ─────────────────────────────
  'planning.library.open': {
    category: 'analytics',
    description: 'User opened a library item.',
  },
  'app.training.explore.resource_change': {
    category: 'analytics',
    description: 'User changed the training explorer resource type.',
    props: { resource: ['season', 'planification', 'activity'] },
  },
  'app.training.explore.scope_change': {
    category: 'analytics',
    description: 'User changed the training explorer scope.',
    props: { scope: ['own', 'public', 'all'] },
  },
  'app.training.explore.load_more': {
    category: 'analytics',
    description: 'User loaded another training explorer page.',
  },
  'app.training.explore.open': {
    category: 'analytics',
    description: 'User opened a training explorer resource.',
  },
  'app.training.explore.retry': {
    category: 'analytics',
    description: 'User retried loading the training explorer.',
  },
  'app.training.explore.back': {
    category: 'analytics',
    description: 'User returned to the training explorer.',
  },
  'planning.coaches.invite': {
    category: 'analytics',
    description: 'User invited a coach.',
  },
  'planning.coaches.invite.target': {
    category: 'analytics',
    description: 'Athlete chose what they are inviting a coach to (all training vs one season).',
  },
  'planning.coaches.invite.submit': {
    category: 'analytics',
    description: 'Athlete sent the coach invitation from the modal (R014).',
  },
  'planning.coaches.invite.cancel': {
    category: 'analytics',
    description: 'Athlete dismissed the invite-coach modal (R014).',
  },
  'planning.coaches.invite.resend': {
    category: 'analytics',
    description: 'Athlete resent a pending coach invitation (R014).',
  },
  'planning.coaches.request.accept': {
    category: 'analytics',
    description: 'Athlete accepted an incoming coaching request (R014).',
  },
  'planning.coaches.request.reject': {
    category: 'analytics',
    description: 'Athlete rejected an incoming coaching request (R014).',
  },
  'planning.coaches.access.open': {
    category: 'analytics',
    description: 'Athlete opened the data-access permissions of a coach (R014).',
  },
  'planning.coaches.past.toggle': {
    category: 'analytics',
    description: 'Athlete expanded/collapsed past coaching relationships (R014).',
  },
  'planning.coaches.access.save': {
    category: 'necessary',
    description: 'Athlete changed what a coach can see of their data (R014). Consent change.',
  },
  'planning.coaches.access.cancel': {
    category: 'analytics',
    description: 'Athlete dismissed the coach permissions modal (R014).',
  },
  'planning.coaches.end.open': {
    category: 'analytics',
    description: 'Athlete opened the end-relationship confirmation of a coach (R014).',
  },
  'planning.coaches.end.submit': {
    category: 'necessary',
    description: 'Athlete ended a coaching relationship or cancelled its invite (R014).',
  },
  'planning.coaches.end.cancel': {
    category: 'analytics',
    description: 'Athlete dismissed the end-relationship confirmation (R014).',
  },
  'planning.coaches.message': {
    category: 'analytics',
    description: 'Athlete started a message to one of their coaches (R014).',
  },
  'planning.coaches.retry': {
    category: 'analytics',
    description: 'Athlete retried loading the coaches list after an error (R014).',
  },
  'planning.coaches.tab.select': {
    category: 'analytics',
    description: 'Athlete switched between "my people" and the who-sees-what matrix (R014).',
    props: { tab: ['people', 'matrix'] },
  },
  'planning.coaches.matrix.cell.open': {
    category: 'analytics',
    description:
      'Athlete opened the permissions of a coach from a cell of the who-sees-what matrix (R014).',
    props: { scope: ['plan', 'activities', 'metrics', 'health'] },
  },
  // ── La ficha de una persona ─────────────────────────────────────────
  // Abrir una ficha es la señal de que la lista NO contestó: mide si «quién es esta
  // persona y qué ha hecho» se resuelve de un vistazo o hay que entrar a mirarlo.
  'planning.coaches.person.open': {
    category: 'analytics',
    description: 'Athlete opened the detail panel of one of their people (R014).',
  },
  'planning.coaches.person.close': {
    category: 'analytics',
    description: 'Athlete closed the detail panel of one of their people (R014).',
  },
  'planning.coaches.person.activity.retry': {
    category: 'analytics',
    description: 'Athlete retried loading what a person has done over their data (R014).',
  },
  // ── Invitaciones recibidas ──────────────────────────────────────────
  // Aceptar o rechazar una invitación es un CAMBIO DE CONSENTIMIENTO, no una métrica de
  // producto: por eso las dos decisiones van como `necessary` (mismo criterio que
  // `planning.coaches.access.save`). Lo que sí es analítica es abrir, reintentar y las
  // salidas a registro/login desde la landing.
  'invitations.inbox.accept': {
    category: 'necessary',
    description: 'User accepted a received invitation from the inbox. Consent change.',
    props: {
      kind: ['coach_invitation', 'athlete_invitation', 'team_invitation', 'group_invitation'],
    },
  },
  'invitations.inbox.reject': {
    category: 'necessary',
    description: 'User rejected a received invitation from the inbox.',
    props: {
      kind: ['coach_invitation', 'athlete_invitation', 'team_invitation', 'group_invitation'],
    },
  },
  'invitations.inbox.retry': {
    category: 'analytics',
    description: 'User retried loading the received-invitations inbox after an error.',
  },
  'invitations.landing.accept': {
    category: 'necessary',
    description: 'User accepted an invitation from the emailed token landing. Consent change.',
    props: {
      kind: ['coach_invitation', 'athlete_invitation', 'team_invitation', 'group_invitation'],
    },
  },
  'invitations.landing.register': {
    category: 'analytics',
    description: 'Invited user without an account went to sign-up from the token landing.',
    props: {
      kind: ['coach_invitation', 'athlete_invitation', 'team_invitation', 'group_invitation'],
    },
  },
  'invitations.landing.login': {
    category: 'analytics',
    description: 'Invited user with an account went to login from the token landing.',
  },
  'invitations.landing.retry': {
    category: 'analytics',
    description: 'User retried resolving an invitation token after a network error.',
  },
  'invitations.landing.continue': {
    category: 'analytics',
    description: 'User followed the post-acceptance landing link after accepting by token.',
  },
  'planning.team.invite': {
    category: 'analytics',
    description: 'User invited a team member.',
  },
  'planning.team.invite.submit': {
    category: 'analytics',
    description: 'Coach sent the team invitation from the modal (R015).',
  },
  'planning.team.invite.cancel': {
    category: 'analytics',
    description: 'Coach dismissed the invite-member modal (R015).',
  },
  'planning.team.invite.resend': {
    category: 'analytics',
    description: 'Coach resent a pending team invitation (R015).',
  },
  'planning.team.permissions.open': {
    category: 'analytics',
    description: 'Coach opened the plan permissions of an assistant (R015).',
  },
  'planning.team.permissions.save': {
    category: 'necessary',
    description: 'Coach changed what an assistant can do with the plan (R015).',
  },
  'planning.team.permissions.cancel': {
    category: 'analytics',
    description: 'Coach dismissed the assistant permissions modal (R015).',
  },
  'planning.team.remove.open': {
    category: 'analytics',
    description: 'Coach opened the remove-member confirmation (R015).',
  },
  'planning.team.remove.submit': {
    category: 'necessary',
    description: 'Coach removed a member from the team or cancelled their invite (R015).',
  },
  'planning.team.remove.cancel': {
    category: 'analytics',
    description: 'Coach dismissed the remove-member confirmation (R015).',
  },
  'planning.team.message': {
    category: 'analytics',
    description: 'Coach started a message to a team member (R015).',
  },
  'planning.team.calendar': {
    category: 'analytics',
    description: "Coach jumped to an athlete's calendar from the roster (R015).",
  },
  'planning.team.retry': {
    category: 'analytics',
    description: 'Coach retried loading the team roster after an error (R015).',
  },
  'planning.team.member.toggle': {
    category: 'analytics',
    description: "Coach opened or closed a member's pending work for this season (R015).",
  },
  'planning.team.member.activity.retry': {
    category: 'analytics',
    description: "Coach retried loading a team member's activity log after an error (R015).",
  },
  'planning.team.section.toggle': {
    category: 'analytics',
    description: 'Coach folded or unfolded a roster section (R015).',
  },

  // ── Settings (R048-R052) ────────────────────────────────────────────
  'settings.notifications.save': {
    category: 'necessary',
    description: 'User saved notification preferences.',
  },
  'settings.preferences.save': {
    category: 'necessary',
    description: 'User saved preferences.',
  },
  'settings.privacy.save': {
    category: 'necessary',
    description: 'User saved privacy settings.',
  },
  'settings.privacy.export': {
    category: 'necessary',
    description: 'User requested data export.',
  },
  'settings.privacy.delete_account': {
    category: 'necessary',
    description: 'User requested account deletion.',
  },
  'settings.integrations.connect': {
    category: 'analytics',
    description: 'User connected an integration.',
  },
  'settings.integrations.disconnect': {
    category: 'analytics',
    description: 'User disconnected an integration.',
  },
  'settings.integrations.callback.back': {
    category: 'analytics',
    description: 'User clicked back from a failed integration callback.',
  },
  'settings.subscription.manage': {
    category: 'necessary',
    description: 'User opened subscription management.',
  },

  // ── Home / dashboard (R005) ─────────────────────────────────────────
  'home.session.start': {
    category: 'analytics',
    description: "Athlete started today's session from the dashboard.",
  },
  'home.session.details': {
    category: 'analytics',
    description: "Athlete opened today's session details from the dashboard.",
  },
  'home.dashboard.customize': {
    category: 'analytics',
    description: 'Athlete opened dashboard customization.',
  },
  'home.siku.apply': {
    category: 'analytics',
    description: 'Athlete applied a SIKU recommendation to the plan.',
  },
  'home.siku.why': {
    category: 'analytics',
    description: 'Athlete opened the SIKU recommendation rationale.',
  },
  'home.tab.select': {
    category: 'analytics',
    description: 'Athlete switched the dashboard tab.',
    props: { tab: ['resumen', 'hoy', 'semana', 'logros'] },
  },
  'home.widget.action': {
    category: 'analytics',
    description:
      'Athlete clicked a dashboard widget action (ver todos / ver mes / editar / gestionar).',
    props: { widget: 'string' },
  },
  'home.message.send': {
    category: 'necessary',
    description: 'Athlete sent a message from the dashboard messages widget.',
  },

  // ── Public profile (R021 /u/[handle]) ───────────────────────────────
  'profile.public.follow': {
    category: 'analytics',
    description: 'User followed/unfollowed a public profile.',
    props: { action: ['follow', 'unfollow'] },
  },

  // ── Performance · panel de zonas de intensidad (R016, Figma 19742:38) ──
  'performance.zones.zone.add': {
    category: 'necessary',
    description: 'User added an intensity zone.',
  },
  'performance.zones.subzone.add': {
    category: 'necessary',
    description: 'User added a subzone to an intensity zone.',
  },
  'performance.zones.row.delete': {
    category: 'necessary',
    description: 'User deleted a zone row (a subzone, or the whole zone if it was the last one).',
    props: { target: ['zone', 'subzone'] },
  },
  'performance.zones.save': {
    category: 'necessary',
    description: 'User saved the intensity-zones table in a single batch.',
  },
  // El reintento del panel de zonas. Existe porque su botón pasó del `Button` legacy
  // —que no declaraba `eventId` y por tanto no medía nada— al del sistema, que lo exige.
  // Que un error de carga se reintente (o no se reintente) es justo lo que hay que poder
  // contar para saber si la pantalla se abandona ahí.
  'performance.zones.retry': {
    category: 'analytics',
    description: 'Se reintentó la carga del panel de zonas tras un error.',
  },
  'performance.zones.discard': {
    category: 'analytics',
    description: 'User discarded the pending edits of the intensity-zones table.',
  },

  // ── SIKU session editor tool-bridge modal (S1, SIKU_SPEC.md §9.4) ──────
  'siku.diff_modal.confirm': {
    category: 'analytics',
    description: 'User confirmed applying SIKU-generated/refined session blocks.',
  },
  'siku.diff_modal.cancel': {
    category: 'analytics',
    description: 'User cancelled a SIKU session-blocks proposal.',
  },
  'siku.info_modal.confirm': {
    category: 'analytics',
    description: 'User confirmed a generic SIKU info/confirm modal (nav.open_modal tool).',
  },
  'siku.info_modal.cancel': {
    category: 'analytics',
    description: 'User dismissed a generic SIKU info/confirm modal (nav.open_modal tool).',
  },

  // --- Alta de sesiones (estado vacío + asistente SIKU) ---
  'planning.session.empty.assistant': {
    category: 'analytics',
    description:
      'User chose to create the first session with the SIKU assistant from the empty state.',
  },
  'planning.session.empty.manual': {
    category: 'analytics',
    description: 'User chose to create the first session manually from the empty state.',
  },
  'planning.session.assistant.back': {
    category: 'analytics',
    description: 'User left the session assistant screen using the back button.',
  },
  'planning.session.assistant.generate': {
    category: 'analytics',
    description: 'User asked the SIKU assistant to generate a training session from a prompt.',
  },
  'planning.session.assistant.suggestion': {
    category: 'analytics',
    description: 'User picked one of the prompt suggestions offered by the session assistant.',
  },
  // ── El editor de planificación ──────────────────────────────────────
  //
  // Estos nueve no existían porque la pantalla montaba el `Button` de `components/ui`, que
  // no declara `eventId`. O sea: guardar un plan, deshacer, rehacer y exportar no dejaban
  // rastro en ningún sitio — y son las acciones más caras de la herramienta. Al migrar al
  // `Button` del sistema el id pasa a ser obligatorio, y por eso aparecen ahora.
  'planning.plan.save': {
    category: 'necessary',
    description: 'Se guardó la planificación de la temporada.',
  },
  'planning.plan.save_menu.open': {
    category: 'analytics',
    description: 'Se abrió el menú con las otras formas de guardar el plan.',
  },
  'planning.plan.undo': {
    category: 'analytics',
    description: 'Se deshizo el último cambio del plan.',
  },
  'planning.plan.redo': {
    category: 'analytics',
    description: 'Se rehízo el último cambio deshecho del plan.',
  },
  'planning.plan.configure': {
    category: 'analytics',
    description: 'Se abrió la configuración del plan.',
  },
  'planning.plan.share': {
    category: 'analytics',
    description: 'Se pulsó compartir el plan.',
  },
  'planning.plan.export': {
    category: 'analytics',
    description: 'Se pulsó exportar el plan.',
  },
  'planning.plan.retry': {
    category: 'analytics',
    description: 'Se reintentó cargar o crear la planificación tras un error o una espera larga.',
  },
  'planning.plan.recover': {
    category: 'analytics',
    description: 'Desde un plan inexistente, se saltó al plan activo o al listado de planes.',
  },
  'planning.plan.macrocycle.add': {
    category: 'necessary',
    description: 'Se añadió un macrociclo al plan.',
    props: { placement: ['empty', 'list'] },
  },
  'planning.plan.mesocycle.add': {
    category: 'necessary',
    description: 'Se añadió un mesociclo al plan.',
    props: { placement: ['empty', 'list'] },
  },
  'planning.plan.microcycle.add': {
    category: 'necessary',
    description: 'Se añadió un microciclo al plan.',
    props: { placement: ['empty', 'list'] },
  },

  // ── Pestañas ────────────────────────────────────────────────────────
  //
  // Un id por BARRA, no por pestaña: cuál se eligió viaja en `eventProps.tab`. Con un id
  // por pestaña la unión crecía con cada rótulo nuevo y comparar «cuánta gente entra en
  // cada sección» exigía sumar a mano N eventos distintos.
  //
  // Existen porque la barra de pestañas es ahora `shared/ui/patterns/tab-bar.tsx`, que
  // monta el `Button` del sistema — y ése exige `eventId`. Antes la mitad de estas barras
  // eran botones nativos escritos a mano: cambiar de pestaña no dejaba rastro en ningún
  // sitio.
  'planning.calendar.tab.select': {
    category: 'analytics',
    description: 'Se cambió de vista en el calendario de planificación.',
    props: { tab: 'string' },
  },
  'planning.weekly.tab.select': {
    category: 'analytics',
    description: 'Se cambió de vista en el planificador semanal.',
    props: { tab: 'string' },
  },
  'planning.library.tab.select': {
    category: 'analytics',
    description: 'Se cambió de sección en la biblioteca de entrenamiento.',
    props: { tab: 'string' },
  },
  'planning.explorer.tab.select': {
    category: 'analytics',
    description: 'Se cambió de sección en el explorador de entrenamiento.',
    props: { tab: 'string' },
  },
  'planning.activities.tab.select': {
    category: 'analytics',
    description: 'Se cambió de categoría en el catálogo de actividades.',
    props: { tab: 'string' },
  },
  'planning.session.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en el detalle de una sesión.',
    props: { tab: 'string' },
  },
  'planning.chart.tab.select': {
    category: 'analytics',
    description: 'Se cambió de serie en el gráfico de planificación de la temporada.',
    props: { tab: 'string' },
  },
  'planning.seasons.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la pantalla de temporadas.',
    props: { tab: 'string' },
  },
  'athletes.groups.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la pantalla de grupos de atletas.',
    props: { tab: 'string' },
  },
  'athletes.record.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en el expediente de un atleta.',
    props: { tab: 'string' },
  },
  'settings.profile.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en el perfil de la cuenta.',
    props: { tab: 'string' },
  },
  'messaging.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la bandeja de mensajes.',
    props: { tab: 'string' },
  },
  'business.clients.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la lista de clientes.',
    props: { tab: 'string' },
  },
  'business.client.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la ficha de un cliente.',
    props: { tab: 'string' },
  },
  'business.billing.tab.select': {
    category: 'analytics',
    description: 'Se cambió de pestaña en la pantalla de facturación.',
    props: { tab: 'string' },
  },

  // ── App / errores de runtime ────────────────────────────────────────
  // Categoría `necessary`: es logging operativo (interés legítimo), no
  // perfilado. Un error tiene que dejar rastro aunque el usuario rechace
  // analítica. El payload va saneado por `shared/observability/redact.ts`;
  // nunca lleva datos personales ni tokens.
  'app.error.boundary': {
    category: 'necessary',
    description:
      'Se capturó un error de runtime y se reportó. `scope` dice por dónde entró: un ' +
      'error boundary (root/global/segment), el propio navegador (window / ' +
      'unhandled-rejection), react-query (query/mutation), una respuesta HTTP no-2xx ' +
      '(api) o una respuesta que no casa con su esquema Zod (contract).',
    props: {
      scope: [
        'root',
        'global',
        'segment',
        'window',
        'unhandled-rejection',
        'query',
        'mutation',
        'api',
        'contract',
      ],
      app: ['web', 'back-office'],
      name: 'string',
      message: 'string',
      digest: 'string',
      route: 'string',
      status: 'number',
      endpoint: 'string',
    },
  },
} as const satisfies Record<string, EventSpec>;

export type EventId = keyof typeof Events;
export type { EventSpec };

/** Runtime lookup — returns `undefined` if the id is not registered. */
export function eventSpec(id: EventId): EventSpec {
  return Events[id];
}
