// FAQ data — 12 items literal Figma C004 (8454:18) + 7 chips de filtro.

export type FaqCategory =
  | 'all'
  | 'cuenta'
  | 'planes'
  | 'siku-ai'
  | 'integraciones'
  | 'train-link'
  | 'privacidad';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: string;
  answer: string;
}

export const FAQ_CATEGORIES: ReadonlyArray<{ id: FaqCategory; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'cuenta', label: 'Cuenta' },
  { id: 'planes', label: 'Planes' },
  { id: 'siku-ai', label: 'SIKU AI' },
  { id: 'integraciones', label: 'Integraciones' },
  { id: 'train-link', label: 'Train-Link' },
  { id: 'privacidad', label: 'Privacidad' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'como-creo-cuenta',
    category: 'cuenta',
    question: '¿Cómo creo una cuenta?',
    answer:
      'Vas a /register, completas el formulario (email + contraseña), confirmas email. Listo. Onboarding de 3 pasos guiado.',
  },
  {
    id: 'cambiar-rol',
    category: 'cuenta',
    question: '¿Puedo cambiar mi rol después del registro?',
    answer:
      'Sí. Todos los usuarios nacen como atleta base. Puedes activar Coach/Health/Org desde Settings → Roles.',
  },
  {
    id: 'que-incluye-free',
    category: 'planes',
    question: '¿Qué incluye el plan Free?',
    answer:
      '1 deporte activo, calendario, registro, conexión Garmin/Strava, red social básica, 100 actividades/año, soporte email.',
  },
  {
    id: 'tarjeta-empezar',
    category: 'planes',
    question: '¿Necesito tarjeta para empezar?',
    answer: 'No para Free. Sí para Pro/Elite (con 14 días sin cargo y cancelación inmediata).',
  },
  {
    id: 'cancelar-suscripcion',
    category: 'planes',
    question: '¿Cómo cancelo mi suscripción?',
    answer:
      'Settings → Suscripción → Cancelar. Sigue activa hasta el final del periodo facturado. Sin penalización.',
  },
  {
    id: 'siku-generaciones-mes',
    category: 'siku-ai',
    question: '¿Cuántas generaciones puedo hacer al mes?',
    answer:
      'Free: 5/mes. Pro: 100/mes. Elite: ilimitado. Con add-on SIKU Extra +500/mes adicional.',
  },
  {
    id: 'siku-vs-chatgpt',
    category: 'siku-ai',
    question: '¿Por qué SIKU es mejor que ChatGPT?',
    answer:
      'SIKU es un agente entrenado en periodización, zonas y notación deportiva. ChatGPT no entiende restricciones fisiológicas reales.',
  },
  {
    id: 'dispositivos-soportados',
    category: 'integraciones',
    question: '¿Qué dispositivos soporta?',
    answer:
      'Garmin, Strava, Apple Health (iOS), Zwift, Elitechip. Bidirectional sync. FIT export estándar.',
  },
  {
    id: 'garmin-sync-tiempo',
    category: 'integraciones',
    question: '¿Cuánto tarda en sincronizar Garmin?',
    answer: 'Webhook real-time. Actividades aparecen en TrainingView en <30s tras Garmin Connect.',
  },
  {
    id: 'comisiones-train-link',
    category: 'train-link',
    question: '¿Cómo se cobran las comisiones?',
    answer:
      '5% sobre transacción procesada (4% Clubs, 3% con Train-Link Pro). Stripe procesa los pagos directamente al pro.',
  },
  {
    id: 'verificacion-pros',
    category: 'train-link',
    question: '¿Los profesionales están verificados?',
    answer:
      'Sí. Proceso KYC obligatorio: titulación, ID, registro profesional. Para Health Pro, Art. 9 RGPD adicional.',
  },
  {
    id: 'datos-cancelacion',
    category: 'privacidad',
    question: '¿Qué pasa con mis datos si cancelo?',
    answer:
      'Conservamos 90 días por si reactivas. Después anonimizamos. Datos fiscales 5 años (Ley 58/2003).',
  },
];
