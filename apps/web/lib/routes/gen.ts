// ============================================================================
// lib/routes/gen.ts
// AUTO-GENERATED por scripts/route-gen.mjs. NO EDITAR A MANO.
// Fuente: lib/routes/config.ts. Regenerar con `bun run routes:gen`.
// ============================================================================

import type { Locale } from "@/lib/i18n/locales";

// ---------------------------------------------------------------------------
// PATHS — strings sin locale prefix. El helper `withLocale` lo añade.
// ---------------------------------------------------------------------------

export const PATHS = {
	"auth.login": "/auth/login",
	"auth.login.twoFa": "/auth/login/2fa",
	"auth.login.twoFa.recovery": "/auth/login/2fa/recovery",
	"auth.login.sso": "/auth/login/sso",
	"auth.login.magicLink": "/auth/login/magic-link",
	"auth.login.magicLink.verify": "/auth/login/magic-link/verify",
	"auth.signUp": "/auth/sign-up",
	"auth.signUp.verify": "/auth/sign-up/verify",
	"auth.signUp.welcome": "/auth/sign-up/welcome",
	"auth.signUp.sso": "/auth/sign-up/sso",
	"auth.recovery": "/auth/recovery",
	"app.home": "/home",
	"app.feed": "/feed",
	"app.messages": "/messages",
	"app.messages.groups": "/messages/groups",
	"app.messages.athletes": "/messages/athletes",
	"app.messages.archived": "/messages/archived",
	"app.relationships": "/relationships",
	"app.myTeam": "/my-team",
	"app.invitations": "/invitations",
	"app.library": "/library",
	"app.training": "/training",
	"app.training.explore": "/training/explore",
	"app.training.seasons": "/training/seasons",
	"app.training.seasons.byId": "/training/seasons/[seasonId]",
	"app.training.planifications": "/training/planifications",
	"app.training.planifications.byId":
		"/training/planifications/[planificationId]",
	"app.training.activities": "/training/activities",
	"app.training.activities.byId": "/training/activities/[activityId]",
	"app.season": "/season",
	"app.season.bySeason": "/season/[seasonSlug]",
	"app.season.bySeason.programming": "/season/[seasonSlug]/programming",
	"app.season.bySeason.programming.programming":
		"/season/[seasonSlug]/programming/programming",
	"app.season.bySeason.programming.week":
		"/season/[seasonSlug]/programming/week",
	"app.season.bySeason.programming.week.view":
		"/season/[seasonSlug]/programming/week/view",
	"app.season.bySeason.programming.month":
		"/season/[seasonSlug]/programming/month",
	"app.season.bySeason.programming.day": "/season/[seasonSlug]/programming/day",
	"app.season.bySeason.activities": "/season/[seasonSlug]/activities",
	"app.season.bySeason.sessions": "/season/[seasonSlug]/sessions",
	"app.season.bySeason.sessions.editor": "/season/[seasonSlug]/sessions/editor",
	"app.season.bySeason.sessions.create": "/season/[seasonSlug]/sessions/create",
	"app.season.bySeason.sessions.create.assistant":
		"/season/[seasonSlug]/sessions/create/assistant",
	"app.season.bySeason.privacy": "/season/[seasonSlug]/privacy",
	"app.season.bySeason.library": "/season/[seasonSlug]/library",
	"app.season.bySeason.plan": "/season/[seasonSlug]/plan",
	"app.season.bySeason.seasons": "/season/[seasonSlug]/seasons",
	"app.season.bySeason.performance": "/season/[seasonSlug]/performance",
	"app.season.programming": "/season/programming",
	"app.season.activities": "/season/activities",
	"app.season.sessions": "/season/sessions",
	"app.season.sessions.editor": "/season/sessions/editor",
	"app.season.library": "/season/library",
	"app.season.plan": "/season/plan",
	"app.season.seasons": "/season/seasons",
	"app.season.performance": "/season/performance",
	"app.settings": "/settings",
	"app.settings.profile": "/settings/profile",
	"app.settings.security": "/settings/security",
	"app.settings.notifications": "/settings/notifications",
	"app.settings.integrations": "/settings/integrations",
	"app.settings.preferences": "/settings/preferences",
	"app.settings.privacy": "/settings/privacy",
	"app.settings.subscription": "/settings/subscription",
	"app.marketplace": "/marketplace",
	"app.marketplace.centers": "/marketplace/centers",
	"app.marketplace.activities": "/marketplace/activities",
	"app.marketplace.events": "/marketplace/events",
	"app.marketplace.purchases": "/marketplace/purchases",
	"app.athletes": "/athletes",
	"app.athletes.groups": "/athletes/groups",
	"app.athletes.groups.byGroup": "/athletes/groups/[groupId]",
	"app.athletes.requests": "/athletes/requests",
	"app.athletes.performance": "/athletes/performance",
	"app.publicProfile": "/u",
	"app.monitoring": "/monitoring",
	"app.monitoring.devices": "/monitoring/devices",
	"app.monitoring.indoor": "/monitoring/indoor",
	"app.monitoring.outdoor": "/monitoring/outdoor",
	"app.monitoring.streaming": "/monitoring/streaming",
	"app.monitoring.test": "/monitoring/test",
	"app.business": "/business",
	"app.business.dashboard": "/business/dashboard",
	"app.business.clients": "/business/clients",
	"app.business.clients.byClient": "/business/clients/[clientId]",
	"app.business.billing": "/business/billing",
	"app.business.marketing": "/business/marketing",
	"app.business.reports": "/business/reports",
	"app.business.services": "/business/services",
	"app.socialTraining": "/social-training",
	"app.socialTraining.discover": "/social-training/discover",
	"app.socialTraining.events": "/social-training/events",
	"app.socialTraining.gamification": "/social-training/gamification",
	"app.socialTraining.groups": "/social-training/groups",
	"app.socialTraining.challenges": "/social-training/challenges",
	"app.socialTraining.challenges.byChallenge":
		"/social-training/challenges/[challengeId]",
	"app.socialTraining.routes": "/social-training/routes",
	"app.trainLink": "/train-link",
	"app.trainLink.config": "/train-link/config",
	"app.trainLink.contracts": "/train-link/contracts",
	"app.trainLink.network": "/train-link/network",
	"app.trainLink.payments": "/train-link/payments",
	"app.trainLink.proposals": "/train-link/proposals",
	"app.trainLink.reviews": "/train-link/reviews",
	"landing.home": "/",
	"landing.pricing": "/pricing",
	"landing.trainingpeaksAlternative": "/trainingpeaks-alternative",
	"landing.features": "/features",
	"landing.faq": "/faq",
	"landing.company": "/company",
	"landing.contact": "/contact",
	"landing.support": "/support",
	"landing.blog": "/blog",
	"landing.blog.bySlug": "/blog/[slug]",
	"landing.blog.category": "/blog/category",
	"landing.blog.category.bySlug": "/blog/category/[categorySlug]",
	"landing.blog.author": "/blog/author",
	"landing.blog.author.bySlug": "/blog/author/[authorSlug]",
	"landing.cases": "/cases",
	"landing.press": "/press",
	"landing.careers": "/careers",
	"landing.monitoringLanding": "/monitoring",
	"landing.siku": "/siku",
	"landing.invite": "/invite",
	"landing.invite.byToken": "/invite/[token]",
	"landing.legal": "/legal",
	"landing.legal.terms": "/legal/terms",
	"landing.legal.privacy": "/legal/privacy",
	"landing.legal.cookies": "/legal/cookies",
	"landing.legal.notice": "/legal/notice",
	"onboarding.welcome": "/onboarding/welcome",
	"onboarding.sports": "/onboarding/sports",
	"onboarding.level": "/onboarding/level",
	"onboarding.goals": "/onboarding/goals",
	"onboarding.profile": "/onboarding/profile",
	"onboarding.preferences": "/onboarding/preferences",
	"onboarding.pro": "/onboarding/pro",
	"onboarding.pro.details": "/onboarding/pro/details",
	"onboarding.pro.expertise": "/onboarding/pro/expertise",
	"onboarding.pro.verifyIdentity": "/onboarding/pro/verify-identity",
	"onboarding.pro.verifyProcessing": "/onboarding/pro/verify-processing",
	"onboarding.pro.verified": "/onboarding/pro/verified",
	"onboarding.pro.services": "/onboarding/pro/services",
	"onboarding.pro.sessionTour": "/onboarding/pro/session-tour",
	"onboarding.pro.inviteAthlete": "/onboarding/pro/invite-athlete",
	"onboarding.business": "/onboarding/business",
} as const;

export type PathKey = keyof typeof PATHS;

// ---------------------------------------------------------------------------
// ROUTES — árbol tipado. Hoja = builder function que retorna path absoluto.
// ---------------------------------------------------------------------------

export function withLocale(path: string, locale?: Locale): string {
	if (!locale) return path;
	if (path === "/") return `/${locale}`;
	return `/${locale}${path}`;
}

export const ROUTES = {
	auth: {
		login: Object.assign(
			(locale?: Locale) => withLocale("/auth/login", locale),
			{
				twoFa: Object.assign(
					(locale?: Locale) => withLocale("/auth/login/2fa", locale),
					{
						recovery: (locale?: Locale) =>
							withLocale("/auth/login/2fa/recovery", locale),
					},
				),
				sso: (locale?: Locale) => withLocale("/auth/login/sso", locale),
				magicLink: Object.assign(
					(locale?: Locale) => withLocale("/auth/login/magic-link", locale),
					{
						verify: (locale?: Locale) =>
							withLocale("/auth/login/magic-link/verify", locale),
					},
				),
			},
		),
		signUp: Object.assign(
			(locale?: Locale) => withLocale("/auth/sign-up", locale),
			{
				verify: (locale?: Locale) => withLocale("/auth/sign-up/verify", locale),
				welcome: (locale?: Locale) =>
					withLocale("/auth/sign-up/welcome", locale),
				sso: (locale?: Locale) => withLocale("/auth/sign-up/sso", locale),
			},
		),
		recovery: (locale?: Locale) => withLocale("/auth/recovery", locale),
	},
	app: {
		home: (locale?: Locale) => withLocale("/home", locale),
		feed: (locale?: Locale) => withLocale("/feed", locale),
		messages: Object.assign(
			(locale?: Locale) => withLocale("/messages", locale),
			{
				groups: (locale?: Locale) => withLocale("/messages/groups", locale),
				athletes: (locale?: Locale) => withLocale("/messages/athletes", locale),
				archived: (locale?: Locale) => withLocale("/messages/archived", locale),
			},
		),
		relationships: (locale?: Locale) => withLocale("/relationships", locale),
		myTeam: (locale?: Locale) => withLocale("/my-team", locale),
		invitations: (locale?: Locale) => withLocale("/invitations", locale),
		library: (locale?: Locale) => withLocale("/library", locale),
		training: Object.assign(
			(locale?: Locale) => withLocale("/training", locale),
			{
				explore: (locale?: Locale) => withLocale("/training/explore", locale),
				seasons: Object.assign(
					(locale?: Locale) => withLocale("/training/seasons", locale),
					{
						byId: (locale?: Locale) =>
							withLocale("/training/seasons/[seasonId]", locale),
					},
				),
				planifications: Object.assign(
					(locale?: Locale) => withLocale("/training/planifications", locale),
					{
						byId: (locale?: Locale) =>
							withLocale("/training/planifications/[planificationId]", locale),
					},
				),
				activities: Object.assign(
					(locale?: Locale) => withLocale("/training/activities", locale),
					{
						byId: (locale?: Locale) =>
							withLocale("/training/activities/[activityId]", locale),
					},
				),
			},
		),
		season: Object.assign((locale?: Locale) => withLocale("/season", locale), {
			bySeason: Object.assign(
				(locale?: Locale) => withLocale("/season/[seasonSlug]", locale),
				{
					programming: Object.assign(
						(locale?: Locale) =>
							withLocale("/season/[seasonSlug]/programming", locale),
						{
							programming: (locale?: Locale) =>
								withLocale(
									"/season/[seasonSlug]/programming/programming",
									locale,
								),
							week: Object.assign(
								(locale?: Locale) =>
									withLocale("/season/[seasonSlug]/programming/week", locale),
								{
									view: (locale?: Locale) =>
										withLocale(
											"/season/[seasonSlug]/programming/week/view",
											locale,
										),
								},
							),
							month: (locale?: Locale) =>
								withLocale("/season/[seasonSlug]/programming/month", locale),
							day: (locale?: Locale) =>
								withLocale("/season/[seasonSlug]/programming/day", locale),
						},
					),
					activities: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/activities", locale),
					sessions: Object.assign(
						(locale?: Locale) =>
							withLocale("/season/[seasonSlug]/sessions", locale),
						{
							editor: (locale?: Locale) =>
								withLocale("/season/[seasonSlug]/sessions/editor", locale),
							create: Object.assign(
								(locale?: Locale) =>
									withLocale("/season/[seasonSlug]/sessions/create", locale),
								{
									assistant: (locale?: Locale) =>
										withLocale(
											"/season/[seasonSlug]/sessions/create/assistant",
											locale,
										),
								},
							),
						},
					),
					privacy: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/privacy", locale),
					library: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/library", locale),
					plan: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/plan", locale),
					seasons: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/seasons", locale),
					performance: (locale?: Locale) =>
						withLocale("/season/[seasonSlug]/performance", locale),
				},
			),
			programming: (locale?: Locale) =>
				withLocale("/season/programming", locale),
			activities: (locale?: Locale) => withLocale("/season/activities", locale),
			sessions: Object.assign(
				(locale?: Locale) => withLocale("/season/sessions", locale),
				{
					editor: (locale?: Locale) =>
						withLocale("/season/sessions/editor", locale),
				},
			),
			library: (locale?: Locale) => withLocale("/season/library", locale),
			plan: (locale?: Locale) => withLocale("/season/plan", locale),
			seasons: (locale?: Locale) => withLocale("/season/seasons", locale),
			performance: (locale?: Locale) =>
				withLocale("/season/performance", locale),
		}),
		settings: Object.assign(
			(locale?: Locale) => withLocale("/settings", locale),
			{
				profile: (locale?: Locale) => withLocale("/settings/profile", locale),
				security: (locale?: Locale) => withLocale("/settings/security", locale),
				notifications: (locale?: Locale) =>
					withLocale("/settings/notifications", locale),
				integrations: (locale?: Locale) =>
					withLocale("/settings/integrations", locale),
				preferences: (locale?: Locale) =>
					withLocale("/settings/preferences", locale),
				privacy: (locale?: Locale) => withLocale("/settings/privacy", locale),
				subscription: (locale?: Locale) =>
					withLocale("/settings/subscription", locale),
			},
		),
		marketplace: Object.assign(
			(locale?: Locale) => withLocale("/marketplace", locale),
			{
				centers: (locale?: Locale) =>
					withLocale("/marketplace/centers", locale),
				activities: (locale?: Locale) =>
					withLocale("/marketplace/activities", locale),
				events: (locale?: Locale) => withLocale("/marketplace/events", locale),
				purchases: (locale?: Locale) =>
					withLocale("/marketplace/purchases", locale),
			},
		),
		athletes: Object.assign(
			(locale?: Locale) => withLocale("/athletes", locale),
			{
				groups: Object.assign(
					(locale?: Locale) => withLocale("/athletes/groups", locale),
					{
						byGroup: (locale?: Locale) =>
							withLocale("/athletes/groups/[groupId]", locale),
					},
				),
				requests: (locale?: Locale) => withLocale("/athletes/requests", locale),
				performance: (locale?: Locale) =>
					withLocale("/athletes/performance", locale),
			},
		),
		publicProfile: (locale?: Locale) => withLocale("/u", locale),
		monitoring: Object.assign(
			(locale?: Locale) => withLocale("/monitoring", locale),
			{
				devices: (locale?: Locale) => withLocale("/monitoring/devices", locale),
				indoor: (locale?: Locale) => withLocale("/monitoring/indoor", locale),
				outdoor: (locale?: Locale) => withLocale("/monitoring/outdoor", locale),
				streaming: (locale?: Locale) =>
					withLocale("/monitoring/streaming", locale),
				test: (locale?: Locale) => withLocale("/monitoring/test", locale),
			},
		),
		business: Object.assign(
			(locale?: Locale) => withLocale("/business", locale),
			{
				dashboard: (locale?: Locale) =>
					withLocale("/business/dashboard", locale),
				clients: Object.assign(
					(locale?: Locale) => withLocale("/business/clients", locale),
					{
						byClient: (locale?: Locale) =>
							withLocale("/business/clients/[clientId]", locale),
					},
				),
				billing: (locale?: Locale) => withLocale("/business/billing", locale),
				marketing: (locale?: Locale) =>
					withLocale("/business/marketing", locale),
				reports: (locale?: Locale) => withLocale("/business/reports", locale),
				services: (locale?: Locale) => withLocale("/business/services", locale),
			},
		),
		socialTraining: Object.assign(
			(locale?: Locale) => withLocale("/social-training", locale),
			{
				discover: (locale?: Locale) =>
					withLocale("/social-training/discover", locale),
				events: (locale?: Locale) =>
					withLocale("/social-training/events", locale),
				gamification: (locale?: Locale) =>
					withLocale("/social-training/gamification", locale),
				groups: (locale?: Locale) =>
					withLocale("/social-training/groups", locale),
				challenges: Object.assign(
					(locale?: Locale) =>
						withLocale("/social-training/challenges", locale),
					{
						byChallenge: (locale?: Locale) =>
							withLocale("/social-training/challenges/[challengeId]", locale),
					},
				),
				routes: (locale?: Locale) =>
					withLocale("/social-training/routes", locale),
			},
		),
		trainLink: Object.assign(
			(locale?: Locale) => withLocale("/train-link", locale),
			{
				config: (locale?: Locale) => withLocale("/train-link/config", locale),
				contracts: (locale?: Locale) =>
					withLocale("/train-link/contracts", locale),
				network: (locale?: Locale) => withLocale("/train-link/network", locale),
				payments: (locale?: Locale) =>
					withLocale("/train-link/payments", locale),
				proposals: (locale?: Locale) =>
					withLocale("/train-link/proposals", locale),
				reviews: (locale?: Locale) => withLocale("/train-link/reviews", locale),
			},
		),
	},
	landing: {
		home: (locale?: Locale) => withLocale("/", locale),
		pricing: (locale?: Locale) => withLocale("/pricing", locale),
		trainingpeaksAlternative: (locale?: Locale) =>
			withLocale("/trainingpeaks-alternative", locale),
		features: (locale?: Locale) => withLocale("/features", locale),
		faq: (locale?: Locale) => withLocale("/faq", locale),
		company: (locale?: Locale) => withLocale("/company", locale),
		contact: (locale?: Locale) => withLocale("/contact", locale),
		support: (locale?: Locale) => withLocale("/support", locale),
		blog: Object.assign((locale?: Locale) => withLocale("/blog", locale), {
			bySlug: (locale?: Locale) => withLocale("/blog/[slug]", locale),
			category: Object.assign(
				(locale?: Locale) => withLocale("/blog/category", locale),
				{
					bySlug: (locale?: Locale) =>
						withLocale("/blog/category/[categorySlug]", locale),
				},
			),
			author: Object.assign(
				(locale?: Locale) => withLocale("/blog/author", locale),
				{
					bySlug: (locale?: Locale) =>
						withLocale("/blog/author/[authorSlug]", locale),
				},
			),
		}),
		cases: (locale?: Locale) => withLocale("/cases", locale),
		press: (locale?: Locale) => withLocale("/press", locale),
		careers: (locale?: Locale) => withLocale("/careers", locale),
		monitoringLanding: (locale?: Locale) => withLocale("/monitoring", locale),
		siku: (locale?: Locale) => withLocale("/siku", locale),
		invite: Object.assign((locale?: Locale) => withLocale("/invite", locale), {
			byToken: (locale?: Locale) => withLocale("/invite/[token]", locale),
		}),
		legal: Object.assign((locale?: Locale) => withLocale("/legal", locale), {
			terms: (locale?: Locale) => withLocale("/legal/terms", locale),
			privacy: (locale?: Locale) => withLocale("/legal/privacy", locale),
			cookies: (locale?: Locale) => withLocale("/legal/cookies", locale),
			notice: (locale?: Locale) => withLocale("/legal/notice", locale),
		}),
	},
	onboarding: {
		welcome: (locale?: Locale) => withLocale("/onboarding/welcome", locale),
		sports: (locale?: Locale) => withLocale("/onboarding/sports", locale),
		level: (locale?: Locale) => withLocale("/onboarding/level", locale),
		goals: (locale?: Locale) => withLocale("/onboarding/goals", locale),
		profile: (locale?: Locale) => withLocale("/onboarding/profile", locale),
		preferences: (locale?: Locale) =>
			withLocale("/onboarding/preferences", locale),
		pro: Object.assign(
			(locale?: Locale) => withLocale("/onboarding/pro", locale),
			{
				details: (locale?: Locale) =>
					withLocale("/onboarding/pro/details", locale),
				expertise: (locale?: Locale) =>
					withLocale("/onboarding/pro/expertise", locale),
				verifyIdentity: (locale?: Locale) =>
					withLocale("/onboarding/pro/verify-identity", locale),
				verifyProcessing: (locale?: Locale) =>
					withLocale("/onboarding/pro/verify-processing", locale),
				verified: (locale?: Locale) =>
					withLocale("/onboarding/pro/verified", locale),
				services: (locale?: Locale) =>
					withLocale("/onboarding/pro/services", locale),
				sessionTour: (locale?: Locale) =>
					withLocale("/onboarding/pro/session-tour", locale),
				inviteAthlete: (locale?: Locale) =>
					withLocale("/onboarding/pro/invite-athlete", locale),
			},
		),
		business: (locale?: Locale) => withLocale("/onboarding/business", locale),
	},
} as const;

// ---------------------------------------------------------------------------
// EXTERNAL — URLs fuera del producto (docs, status, social).
// ---------------------------------------------------------------------------

export const EXTERNAL = {
	docs: "https://docs.trainingview.es",
	status: "https://status.trainingview.es",
	support: "mailto:soporte@trainingview.es",
	github: "https://github.com/TrainingView",
	twitter: "https://twitter.com/trainingview",
	linkedin: "https://www.linkedin.com/company/trainingview",
	aieVerdejo: "https://www.aieverdejoperez.com",
} as const;

// ---------------------------------------------------------------------------
// META — locale config + lista path-keys para middleware/lint.
// ---------------------------------------------------------------------------

export const ROUTING_META = {
	locales: ["es", "en", "ca", "fr", "de", "it", "pt"] as const,
	defaultLocale: "es" as const,
	localePrefix: "always" as const,
} as const;

/** Paths que requieren cookie auth válida (consumido por middleware). */
export const PROTECTED_PATHS = [
	"/home",
	"/feed",
	"/messages",
	"/messages/groups",
	"/messages/athletes",
	"/messages/archived",
	"/relationships",
	"/my-team",
	"/invitations",
	"/library",
	"/training",
	"/training/explore",
	"/training/seasons",
	"/training/seasons/[seasonId]",
	"/training/planifications",
	"/training/planifications/[planificationId]",
	"/training/activities",
	"/training/activities/[activityId]",
	"/season",
	"/season/[seasonSlug]",
	"/season/[seasonSlug]/programming",
	"/season/[seasonSlug]/programming/programming",
	"/season/[seasonSlug]/programming/week",
	"/season/[seasonSlug]/programming/week/view",
	"/season/[seasonSlug]/programming/month",
	"/season/[seasonSlug]/programming/day",
	"/season/[seasonSlug]/activities",
	"/season/[seasonSlug]/sessions",
	"/season/[seasonSlug]/sessions/editor",
	"/season/[seasonSlug]/sessions/create",
	"/season/[seasonSlug]/sessions/create/assistant",
	"/season/[seasonSlug]/privacy",
	"/season/[seasonSlug]/library",
	"/season/[seasonSlug]/plan",
	"/season/[seasonSlug]/seasons",
	"/season/[seasonSlug]/performance",
	"/season/programming",
	"/season/activities",
	"/season/sessions",
	"/season/sessions/editor",
	"/season/library",
	"/season/plan",
	"/season/seasons",
	"/season/performance",
	"/settings",
	"/settings/profile",
	"/settings/security",
	"/settings/notifications",
	"/settings/integrations",
	"/settings/preferences",
	"/settings/privacy",
	"/settings/subscription",
	"/marketplace",
	"/marketplace/centers",
	"/marketplace/activities",
	"/marketplace/events",
	"/marketplace/purchases",
	"/athletes",
	"/athletes/groups",
	"/athletes/groups/[groupId]",
	"/athletes/requests",
	"/athletes/performance",
	"/u",
	"/monitoring/devices",
	"/monitoring/indoor",
	"/monitoring/outdoor",
	"/monitoring/streaming",
	"/monitoring/test",
	"/business",
	"/business/dashboard",
	"/business/clients",
	"/business/clients/[clientId]",
	"/business/billing",
	"/business/marketing",
	"/business/reports",
	"/business/services",
	"/social-training",
	"/social-training/discover",
	"/social-training/events",
	"/social-training/gamification",
	"/social-training/groups",
	"/social-training/challenges",
	"/social-training/challenges/[challengeId]",
	"/social-training/routes",
	"/train-link",
	"/train-link/config",
	"/train-link/contracts",
	"/train-link/network",
	"/train-link/payments",
	"/train-link/proposals",
	"/train-link/reviews",
	"/onboarding/welcome",
	"/onboarding/sports",
	"/onboarding/level",
	"/onboarding/goals",
	"/onboarding/profile",
	"/onboarding/preferences",
	"/onboarding/pro",
	"/onboarding/pro/details",
	"/onboarding/pro/expertise",
	"/onboarding/pro/verify-identity",
	"/onboarding/pro/verify-processing",
	"/onboarding/pro/verified",
	"/onboarding/pro/services",
	"/onboarding/pro/session-tour",
	"/onboarding/pro/invite-athlete",
	"/onboarding/business",
] as const;

/** Paths que requieren rol admin (consumido por middleware). */
export const ADMIN_PATHS = [] as const;

/** Paths del cluster de auth (consumido por middleware). */
export const AUTH_PATHS = [
	"/auth/login",
	"/auth/login/2fa",
	"/auth/login/2fa/recovery",
	"/auth/login/sso",
	"/auth/login/magic-link",
	"/auth/login/magic-link/verify",
	"/auth/sign-up",
	"/auth/sign-up/verify",
	"/auth/sign-up/welcome",
	"/auth/sign-up/sso",
	"/auth/recovery",
] as const;
