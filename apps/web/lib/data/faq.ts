// FAQ data — Categorías canónicas y dataset de preguntas frecuentes de TrainingView.

export type FaqCategory =
  | 'all'
  | 'cuenta'
  | 'integraciones'
  | 'siku-ai'
  | 'planes'
  | 'facturacion'
  | 'train-link'
  | 'privacidad'
  | 'soporte';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: string;
  answer: string;
}

export const FAQ_CATEGORIES: ReadonlyArray<{ id: FaqCategory; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'cuenta', label: 'Cuenta' },
  { id: 'integraciones', label: 'Dispositivos & Sensores' },
  { id: 'siku-ai', label: 'SIKU AI' },
  { id: 'planes', label: 'Entrenamientos' },
  { id: 'facturacion', label: 'Facturación & Planes' },
  { id: 'train-link', label: 'Train-Link' },
  { id: 'privacidad', label: 'Privacidad & RGPD' },
  { id: 'soporte', label: 'Soporte' },
];

export const FAQ_ITEMS: FaqItem[] = [
  // Cuenta & Primeros Pasos
  {
    id: 'como-creo-cuenta',
    category: 'cuenta',
    question: '¿Cómo creo una cuenta en TrainingView?',
    answer:
      'Puedes registrarte en trainingview.es completando el formulario inicial con tu correo electrónico y contraseña. Tras verificar tu email, accederás a un onboarding guiado de 3 pasos para configurar tus datos antropométricos, zonas de entrenamiento y deportes principales.',
  },
  {
    id: 'cambiar-rol',
    category: 'cuenta',
    question: '¿Puedo cambiar mi rol o tipo de cuenta después del registro?',
    answer:
      'Sí. Todas las cuentas nacen como perfil de atleta base. Desde Ajustes → Roles puedes activar perfiles especializados de Entrenador (Coach), Profesional de Salud (Health Pro) o Gestión de Club/Organización según tus necesidades.',
  },
  {
    id: 'zonas-entrenamiento',
    category: 'cuenta',
    question: '¿Cómo configuro mis zonas de frecuencia cardíaca, potencia y ritmo?',
    answer:
      'En Ajustes → Perfil Deportivo puedes definir tus valores umbral: Frecuencia Cardíaca Máxima (FC Máx), Frecuencia Cardíaca en Reposo, Umbral Funcional de Potencia (FTP) y Umbral de Lactato (LT). TrainingView calculará automáticamente tus zonas de entrenamiento según los modelos estándar (Coggan 7 zonas, Karvonen o Friel).',
  },

  // Dispositivos e Integraciones
  {
    id: 'dispositivos-soportados',
    category: 'integraciones',
    question: '¿Qué dispositivos y plataformas son compatibles con TrainingView?',
    answer:
      'TrainingView ofrece integración nativa y bidireccional con Garmin Connect, Strava, Polar Flow, Wahoo Cloud, Apple Health (iOS) y Zwift. Además, soporta la importación y exportación manual de archivos estándar .FIT, .TCX y .GPX.',
  },
  {
    id: 'garmin-sync-tiempo',
    category: 'integraciones',
    question: '¿Cuánto tarda en sincronizarse una actividad tras finalizar mi entrenamiento?',
    answer:
      'La sincronización funciona mediante webhooks en tiempo real. En la mayoría de los casos (Garmin, Strava, Wahoo), la actividad aparece en tu calendario y muro de TrainingView en menos de 30 segundos tras subirse a la nube del fabricante.',
  },
  {
    id: 'actividad-duplicada',
    category: 'integraciones',
    question: '¿Qué hago si una actividad no se sincroniza o aparece duplicada?',
    answer:
      'Si una actividad tarda en aparecer, puedes forzar una sincronización manual desde Ajustes → Dispositivos → Re-sincronizar. TrainingView cuenta con detección automática de duplicados por timestamp y duración para evitar que la misma sesión se compute dos veces si está vinculada a Garmin y Strava simultáneamente.',
  },

  // SIKU AI
  {
    id: 'siku-que-es',
    category: 'siku-ai',
    question: '¿Qué es SIKU AI y cómo ayuda a mi entrenamiento?',
    answer:
      'SIKU AI es nuestro asistente de inteligencia artificial especializado en ciencias del deporte y periodización del entrenamiento. Analiza tu historial de carga, fatiga acumulada (ATL), estado de forma (CTL) y equilibrio (TSB) para recomendarte ajustes en tus sesiones diarias o estructurar bloques completos de entrenamiento.',
  },
  {
    id: 'siku-vs-chatgpt',
    category: 'siku-ai',
    question: '¿Por qué SIKU AI es mejor que un modelo de lenguaje genérico como ChatGPT?',
    answer:
      'A diferencia de los LLMs de propósito general, SIKU AI opera directamente sobre tu base de datos fisiológica y respeta modelos biomecánicos validados. Entiende la diferencia entre adaptaciones aeróbicas y glucolíticas, evitando sobrecargas lesivas y prescribiendo vatios, cadencias y tiempos de recuperación precisos.',
  },
  {
    id: 'siku-generaciones-mes',
    category: 'siku-ai',
    question: '¿Cuántas generaciones o consultas de SIKU AI puedo realizar al mes?',
    answer:
      'El plan Free incluye 5 consultas al mes. El plan Pro ofrece 100 consultas mensuales y el plan Elite dispone de interacciones ilimitadas. También puedes adquirir paquetes adicionales desde el apartado de suscripción.',
  },

  // Planificación y Entrenamientos
  {
    id: 'estructurar-intervalos',
    category: 'planes',
    question: '¿Cómo estructuro y programo entrenamientos por intervalos?',
    answer:
      'Desde la sección Calendario o Biblioteca de Entrenamientos, puedes usar el Creador de Sesiones visual. Arrastra bloques de calentamiento, intervalos por % de FTP o % de FC Máx, recuperaciones y enfriamiento. La sesión generará un gráfico de potencia y descripción por fases.',
  },
  {
    id: 'enviar-dispositivos',
    category: 'planes',
    question: '¿Puedo enviar los entrenamientos estructurados a mi ciclocomputador o reloj?',
    answer:
      'Sí. Las sesiones estructuradas se sincronizan automáticamente con el calendario de Garmin Connect y Wahoo Cloud. Al encender tu Garmin Edge o Wahoo ELEMNT por la mañana, la sesión del día estará lista para ejecutarse en modo guiado.',
  },

  // Facturación y Planes
  {
    id: 'que-incluye-free',
    category: 'facturacion',
    question: '¿Qué incluye el plan Free de TrainingView?',
    answer:
      'El plan Free permite registrar 1 deporte activo, uso del calendario básico, sincronización con Garmin y Strava, registro de hasta 100 actividades al año, acceso a la red social básica y 5 consultas mensuales con SIKU AI.',
  },
  {
    id: 'tarjeta-empezar',
    category: 'facturacion',
    question: '¿En qué consisten los planes Pro y Elite y el periodo de prueba?',
    answer:
      "Los planes Pro y Elite ofrecen deportes ilimitados, analítica avanzada de rendimiento (curvas de potencia y ritmo, modelado W'bal), sincronización ilimitada, entrenamientos estructurados avanzados y soporte prioritario. Ambos incluyen 14 días de prueba gratuita sin compromiso.",
  },
  {
    id: 'cancelar-suscripcion',
    category: 'facturacion',
    question: '¿Cómo cancelo mi suscripción y qué ocurre con mi acceso?',
    answer:
      'Puedes cancelar en cualquier momento desde Ajustes → Suscripción → Cancelar suscripción. Tu cuenta mantendrá todas las funciones premium hasta el final del periodo de facturación actual sin ningún cargo adicional ni penalización.',
  },

  // Train-Link
  {
    id: 'que-es-train-link',
    category: 'train-link',
    question: '¿Qué es Train-Link y cómo funciona la contratación de entrenadores?',
    answer:
      'Train-Link es nuestro marketplace integrado que conecta atletas con entrenadores certificados, nutricionistas y fisioterapeutas deportivos. Permite contratar servicios mensuales o planes específicos, compartir tu calendario en tiempo real y comunicarte por chat seguro.',
  },
  {
    id: 'verificacion-pros',
    category: 'train-link',
    question: '¿Cómo se verifican los profesionales en Train-Link?',
    answer:
      'Todos los entrenadores y profesionales de salud pasan por un riguroso proceso KYC (Know Your Customer) donde validamos su titulación oficial, acreditaciones federativas, identidad legal y antecedentes profesionales antes de permitirles publicar servicios.',
  },

  // Privacidad
  {
    id: 'propietario-datos',
    category: 'privacidad',
    question: '¿Quién es el propietario de mis datos de entrenamiento y salud?',
    answer:
      'Tú eres el único propietario de tus datos. TrainingView cumple estrictamente con el RGPD europeo (incluyendo la protección reforzada del Art. 9 para datos biométricos de salud). Nunca vendemos ni compartimos tus datos con terceros para fines publicitarios.',
  },
  {
    id: 'datos-cancelacion',
    category: 'privacidad',
    question: '¿Puedo exportar o eliminar todos mis datos de la plataforma?',
    answer:
      'Sí. Conforme al Art. 20 del RGPD (Derecho a la Portabilidad), puedes descargar un archivo ZIP completo con todas tus actividades en formato .FIT y tus métricas en .JSON/.CSV desde Ajustes → Privacidad. También puedes solicitar el borrado permanente de tu cuenta.',
  },

  // Soporte
  {
    id: 'contacto-soporte',
    category: 'soporte',
    question: '¿Cómo puedo contactar con el soporte técnico y cuál es el tiempo de respuesta?',
    answer:
      'Puedes escribirnos a través del formulario en /es/support o enviando un email a support@trainingview.es. Nuestro equipo de soporte técnico y especialistas en producto responde a todas las consultas en menos de 24 horas laborables.',
  },
];
