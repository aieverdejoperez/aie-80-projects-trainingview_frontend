// Mock fixtures · SIKU config + Themes admin + i18n entries.

import type {
  I18nEntry,
  I18nResponse,
  SikuConfig,
  ThemeAdminEntry,
} from '@/lib/api/contracts/admin-product-config.contract';

// ─── SIKU ───────────────────────────────────────────────────────

export const MOCK_SIKU_CONFIG: SikuConfig = {
  defaultModel: 'claude-sonnet-4-6',
  killSwitchActive: false,
  globalDailyLimitTokens: 50_000_000,
  globalUsageTodayTokens: 18_400_000,
  perPlanLimits: [
    { plan: 'free', dailyLimitTokens: 0, currentUsageTokens: 0 },
    { plan: 'athlete_basic', dailyLimitTokens: 50_000, currentUsageTokens: 12_400 },
    { plan: 'athlete_premium', dailyLimitTokens: 250_000, currentUsageTokens: 84_000 },
    { plan: 'coach_basic', dailyLimitTokens: 100_000, currentUsageTokens: 38_000 },
    { plan: 'coach_pro', dailyLimitTokens: 500_000, currentUsageTokens: 162_000 },
    { plan: 'coach_elite', dailyLimitTokens: 2_000_000, currentUsageTokens: 480_000 },
  ],
  prompts: [
    {
      key: 'session_planner_master',
      description: 'Prompt maestro generación sesiones individualizadas SIKU',
      versions: [
        {
          id: 'sp-v3',
          version: 'v3.2',
          isActive: true,
          isAbTesting: true,
          trafficPct: 80,
          body: 'Eres SIKU, asistente de entrenamiento individualizado de TrainingView. Tu objetivo es generar sesiones específicas para el deportista basándote en su nivel, objetivo y disponibilidad…',
          createdAt: '2026-04-20T10:00:00Z',
          createdBy: 'platform.admin@trainingview.test',
        },
        {
          id: 'sp-v3-1',
          version: 'v3.3-experimental',
          isActive: false,
          isAbTesting: true,
          trafficPct: 20,
          body: 'Eres SIKU, asistente experto en planificación deportiva. Genera sesiones individualizadas con foco en periodización macro/meso/micro…',
          createdAt: '2026-04-28T14:30:00Z',
          createdBy: 'platform.admin@trainingview.test',
        },
        {
          id: 'sp-v2',
          version: 'v2.5 (legacy)',
          isActive: false,
          isAbTesting: false,
          trafficPct: 0,
          body: 'Antiguo prompt session_planner v2.5. Conservado para rollback.',
          createdAt: '2026-02-15T09:00:00Z',
          createdBy: 'pedro.admin@trainingview.test',
        },
      ],
    },
    {
      key: 'analysis_post_session',
      description: 'Análisis post-sesión: feedback automático tras completar entrenamiento',
      versions: [
        {
          id: 'ap-v2',
          version: 'v2.1',
          isActive: true,
          isAbTesting: false,
          trafficPct: 100,
          body: 'Analiza la sesión que el deportista acaba de completar. Datos disponibles: HR, power, distancia, tiempo, RPE…',
          createdAt: '2026-03-10T11:00:00Z',
          createdBy: 'platform.admin@trainingview.test',
        },
      ],
    },
    {
      key: 'chat_assistant',
      description: 'Chat conversacional general SIKU',
      versions: [
        {
          id: 'ch-v4',
          version: 'v4.0',
          isActive: true,
          isAbTesting: false,
          trafficPct: 100,
          body: 'Eres SIKU, asistente conversacional de TrainingView. Mantén tono cercano y profesional. Adapta tu lenguaje al rol del usuario (athlete/coach/health_pro)…',
          createdAt: '2026-04-15T15:00:00Z',
          createdBy: 'super.admin@trainingview.test',
        },
      ],
    },
  ],
  metrics24h: {
    requestsTotal: 184_320,
    avgLatencyMs: 1_240,
    p95LatencyMs: 2_840,
    errorRate: 0.012,
    avgCostUsd: 0.0042,
  },
};

// ─── Themes ─────────────────────────────────────────────────────

export const MOCK_THEMES_ADMIN: ThemeAdminEntry[] = [
  { id: 'signature', name: 'Signature', category: 'signature', description: 'Default canónico TrainingView', isActive: true, abCohort: null, adoptionPct: 38, wcagAaPass: true, primary: 'var(--color-primary)', accent: 'var(--color-training)' },
  { id: 'data-executive', name: 'Executive', category: 'data', description: 'Admin backoffice (panel)', isActive: true, abCohort: null, adoptionPct: 5, wcagAaPass: true, primary: 'var(--color-primary)', accent: '#475569' },
  { id: 'athletic-track', name: 'Track', category: 'athletic', description: 'Pista atlética intensa', isActive: true, abCohort: 'cohort_runners', adoptionPct: 12, wcagAaPass: true, primary: 'var(--color-danger)', accent: 'var(--color-warn)' },
  { id: 'athletic-condensed', name: 'Condensed', category: 'athletic', description: 'Elite training dark', isActive: true, abCohort: null, adoptionPct: 8, wcagAaPass: true, primary: 'var(--color-primary)', accent: '#39FF14' },
  { id: 'data-dense', name: 'Dense Dashboard', category: 'data', description: 'Maximum data visibility', isActive: true, abCohort: null, adoptionPct: 6, wcagAaPass: true, primary: 'var(--color-primary)', accent: 'var(--color-info)' },
  { id: 'nature-trail', name: 'Trail', category: 'nature', description: 'Outdoor sustainability', isActive: true, abCohort: null, adoptionPct: 7, wcagAaPass: true, primary: '#228B22', accent: '#8B4513' },
  { id: 'nature-zen', name: 'Zen', category: 'nature', description: 'Wellness recovery', isActive: true, abCohort: null, adoptionPct: 4, wcagAaPass: true, primary: '#7DD3FC', accent: '#F5A8B8' },
  { id: 'premium-eclipse', name: 'Eclipse', category: 'premium', description: 'Gold premium', isActive: true, abCohort: null, adoptionPct: 3, wcagAaPass: true, primary: '#0A0A0A', accent: '#EAB308' },
  { id: 'premium-trust', name: 'Trust', category: 'premium', description: 'Healthcare KYC', isActive: true, abCohort: null, adoptionPct: 4, wcagAaPass: true, primary: 'var(--color-primary-deep)', accent: '#A16207' },
  { id: 'nocturnal-oled', name: 'OLED Dark', category: 'nocturnal', description: 'Night-mode', isActive: true, abCohort: null, adoptionPct: 9, wcagAaPass: true, primary: '#2B4A9F', accent: 'var(--color-training)' },
  { id: 'nocturnal-cyberpunk', name: 'Cyberpunk', category: 'nocturnal', description: 'Tech noir', isActive: false, abCohort: null, adoptionPct: 0, wcagAaPass: false, primary: '#00FFFF', accent: '#FF00FF' },
  { id: 'minimal-summit', name: 'Summit', category: 'minimal', description: 'Alpine cumbre (legacy)', isActive: true, abCohort: null, adoptionPct: 2, wcagAaPass: true, primary: '#1E40AF', accent: '#60A5FA' },
  { id: 'liquid-glass', name: 'Liquid Glass', category: 'minimal', description: 'Iridescent premium', isActive: false, abCohort: 'cohort_premium_beta', adoptionPct: 1, wcagAaPass: false, primary: 'var(--color-primary)', accent: 'var(--color-sport-yoga)' },
  { id: 'data-realtime', name: 'Realtime', category: 'data', description: 'Live monitoring', isActive: true, abCohort: null, adoptionPct: 1, wcagAaPass: true, primary: 'var(--color-primary)', accent: '#22C55E' },
];

// ─── i18n ───────────────────────────────────────────────────────

const I18N_ENTRIES: I18nEntry[] = [
  {
    key: 'common.button.save',
    values: { es: 'Guardar', en: 'Save', fr: 'Enregistrer', it: 'Salva', pt: 'Guardar', de: null },
    updatedAt: '2026-04-12T10:00:00Z',
  },
  {
    key: 'common.button.cancel',
    values: { es: 'Cancelar', en: 'Cancel', fr: 'Annuler', it: 'Annulla', pt: 'Cancelar', de: 'Abbrechen' },
    updatedAt: '2026-04-12T10:00:00Z',
  },
  {
    key: 'common.button.delete',
    values: { es: 'Eliminar', en: 'Delete', fr: 'Supprimer', it: null, pt: 'Excluir', de: 'Löschen' },
    updatedAt: '2026-04-12T10:00:00Z',
  },
  {
    key: 'auth.login.title',
    values: { es: 'Inicia sesión', en: 'Sign in', fr: 'Connexion', it: 'Accedi', pt: 'Entrar', de: null },
    updatedAt: '2026-04-15T11:00:00Z',
  },
  {
    key: 'auth.login.email_placeholder',
    values: { es: 'tucorreo@ejemplo.com', en: 'you@example.com', fr: 'vous@exemple.com', it: null, pt: null, de: null },
    updatedAt: '2026-04-15T11:00:00Z',
  },
  {
    key: 'auth.login.password_placeholder',
    values: { es: 'Contraseña', en: 'Password', fr: 'Mot de passe', it: 'Password', pt: 'Senha', de: 'Passwort' },
    updatedAt: '2026-04-15T11:00:00Z',
  },
  {
    key: 'planning.calendar.title',
    values: { es: 'Calendario de planificación', en: 'Planning calendar', fr: null, it: null, pt: null, de: null },
    updatedAt: '2026-04-22T14:00:00Z',
  },
  {
    key: 'planning.session.create',
    values: { es: 'Crear sesión', en: 'Create session', fr: 'Créer une session', it: null, pt: 'Criar sessão', de: null },
    updatedAt: '2026-04-25T09:00:00Z',
  },
  {
    key: 'siku.welcome',
    values: { es: 'Hola, soy SIKU. ¿Cómo puedo ayudarte hoy?', en: 'Hi, I am SIKU. How can I help you today?', fr: null, it: null, pt: null, de: null },
    updatedAt: '2026-04-28T16:00:00Z',
  },
  {
    key: 'siku.suggest.first_session',
    values: { es: 'Sugerencia: primera sesión de la semana', en: 'Suggestion: first session of the week', fr: null, it: null, pt: null, de: null },
    updatedAt: '2026-04-28T16:00:00Z',
  },
  {
    key: 'errors.network.title',
    values: { es: 'Error de conexión', en: 'Network error', fr: 'Erreur de connexion', it: 'Errore di rete', pt: 'Erro de rede', de: 'Netzwerkfehler' },
    updatedAt: '2026-03-10T10:00:00Z',
  },
  {
    key: 'errors.network.retry',
    values: { es: 'Reintentar', en: 'Retry', fr: 'Réessayer', it: 'Riprova', pt: 'Tentar novamente', de: 'Erneut versuchen' },
    updatedAt: '2026-03-10T10:00:00Z',
  },
];

export const MOCK_I18N: I18nResponse = {
  supportedLocales: ['es', 'en', 'fr', 'it', 'pt', 'de'],
  defaultLocale: 'es',
  entries: I18N_ENTRIES,
};
