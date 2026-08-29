// Legal data — C024-C027 (8455:26/30/34/38). Marco regulatorio ES (RGPD/LOPDGDD/LSSI/Ley 58/2003).

export interface LegalSection {
  id: string;
  title: string;
  body: string;
  bullets?: string[];
}

export interface LegalDoc {
  slug: 'privacy' | 'terms' | 'cookies' | 'notice';
  title: string;
  version: string;
  updatedAt: string;
  toc: { id: string; label: string }[];
  lead: string;
  alert: string;
  sections: LegalSection[];
}

const RESPONSIBLE = 'VERDEJO PEREZ AIE';
const CIF = 'V23900095';
const DUNS = '473094500';
const DOMICILIO = 'Avenida Argentina, 36, 1º, 07011 Palma de Mallorca (Illes Balears)';
const DPO = 'dpo@trainingview.es';
const SECURITY = 'security@trainingview.es';

export const LEGAL_DOCS: Record<LegalDoc['slug'], LegalDoc> = {
  privacy: {
    slug: 'privacy',
    title: 'Política de privacidad',
    version: '1.0',
    updatedAt: '24 de abril de 2026',
    lead: `Este documento describe cómo ${RESPONSIBLE} ("TrainingView", "nosotros") recopila, usa, comparte y protege tus datos personales conforme al Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).`,
    alert:
      'Documento legal vinculante. Este texto es un placeholder estructural pendiente de revisión legal final.',
    toc: [
      { id: 'responsable', label: '1. Responsable' },
      { id: 'datos-tratados', label: '2. Datos tratados' },
      { id: 'finalidades', label: '3. Finalidades' },
      { id: 'base-legitimacion', label: '4. Base de legitimación' },
      { id: 'destinatarios', label: '5. Destinatarios' },
      { id: 'derechos', label: '6. Tus derechos' },
      { id: 'plazos', label: '7. Plazos de conservación' },
    ],
    sections: [
      {
        id: 'responsable',
        title: '1. Responsable del tratamiento',
        body: `Responsable: ${RESPONSIBLE} (CIF ${CIF}). Domicilio: ${DOMICILIO}. Contacto DPO: ${DPO}.`,
      },
      {
        id: 'datos-tratados',
        title: '2. Datos personales que tratamos',
        body: 'Tratamos los siguientes datos:',
        bullets: [
          'Datos identificativos (nombre, email, teléfono opcional)',
          'Datos acuteLoadéticos (actividades, métricas, planes de entrenamiento)',
          'Datos de salud Art. 9 RGPD (sólo si activas perfil Health Pro)',
          'Datos de facturación (Stripe procesa los pagos, no almacenamos PAN)',
          'Datos de uso de la plataforma (analytics agregado vía Plausible sin cookies)',
        ],
      },
      {
        id: 'finalidades',
        title: '3. Finalidades del tratamiento',
        body: 'Tratamos tus datos para:',
        bullets: [
          'Prestar el servicio TrainingView (planificación, registro, análisis)',
          'Conectar con profesionales del deporte (Train-Link Marketplace)',
          'Comunicaciones del servicio (email transaccional, no marketing sin consentimiento)',
          'Cumplimiento de obligaciones fiscales (Ley 58/2003, 5 años)',
        ],
      },
      {
        id: 'base-legitimacion',
        title: '4. Base de legitimación',
        body: 'Tratamos tus datos en base a: (a) ejecución del contrato (uso del servicio), (b) consentimiento expreso (datos de salud Art. 9, marketing), (c) interés legítimo (analítica agregada anonimizada), (d) obligación legal (fiscalidad, prevención de fraude).',
      },
      {
        id: 'destinatarios',
        title: '5. Destinatarios y transferencias',
        body: 'Tus datos se comparten con:',
        bullets: [
          'Stripe (pagos, PSD2/SCA, EU)',
          'AWS (hosting, datos en región EU-West-3 París)',
          'Garmin/Strava/Apple Health/Zwift (sólo con tu consentimiento explícito)',
          'Profesionales contratados vía Train-Link (sólo datos necesarios)',
          'No vendemos tus datos a terceros bajo ningún concepto',
        ],
      },
      {
        id: 'derechos',
        title: '6. Tus derechos (ARCO+)',
        body: 'Tienes derecho a:',
        bullets: [
          'Acceso, rectificación y supresión',
          'Oposición y limitación del tratamiento',
          'Portabilidad (export RGPD compliant en 7 días)',
          'Revocación del consentimiento en cualquier momento',
          `Reclamación ante AEPD si consideras vulnerados tus derechos. Contacto interno: ${DPO}`,
        ],
      },
      {
        id: 'plazos',
        title: '7. Plazos de conservación',
        body: 'Conservamos tus datos:',
        bullets: [
          'Durante la vigencia de tu cuenta activa',
          '90 días tras cancelación (recuperación posible)',
          'Después: anonimización irreversible',
          'Datos fiscales: 5 años (Ley 58/2003)',
          'Logs de seguridad: 12 meses',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: 'Términos y condiciones',
    version: '1.0',
    updatedAt: '24 de abril de 2026',
    lead: `Estos Términos rigen el uso de TrainingView (la "Plataforma") prestada por ${RESPONSIBLE}. Al registrarte aceptas estos Términos íntegramente.`,
    alert:
      'Documento legal vinculante. Este texto es un placeholder estructural pendiente de revisión legal final.',
    toc: [
      { id: 'objeto', label: '1. Objeto' },
      { id: 'cuenta', label: '2. Cuenta y registro' },
      { id: 'planes-pagos', label: '3. Planes y pagos' },
      { id: 'train-link', label: '4. Train-Link Marketplace' },
      { id: 'uso-aceptable', label: '5. Uso aceptable' },
      { id: 'propiedad-intelectual', label: '6. Propiedad intelectual' },
      {
        id: 'limitacion-responsabilidad',
        label: '7. Limitación de responsabilidad',
      },
      { id: 'ley-aplicable', label: '8. Ley aplicable y jurisdicción' },
    ],
    sections: [
      {
        id: 'objeto',
        title: '1. Objeto',
        body: 'TrainingView es una plataforma SaaS de entrenamiento deportivo que ofrece planificación con IA, registro multi-fuente, analytics, marketplace profesional y red social.',
      },
      {
        id: 'cuenta',
        title: '2. Cuenta y registro',
        body: 'Para usar la Plataforma debes crear una cuenta. Edad mínima 14 años (RGPD ES). Eres responsable de la veracidad de los datos y de la confidencialidad de tu contraseña.',
      },
      {
        id: 'planes-pagos',
        title: '3. Planes y pagos',
        body: 'Ofrecemos plan Free gratuito y planes Pro/Elite de pago. Pagos procesados por Stripe (PSD2/SCA). Facturación mensual o anual con descuento 17%. Cancelación en cualquier momento sin penalización.',
      },
      {
        id: 'train-link',
        title: '4. Train-Link Marketplace',
        body: 'Train-Link conecta deportistas con profesionales certificados. Cobramos comisión 5% (4% Clubs, 3% Train-Link Pro). KYC obligatorio para profesionales. Pagos en custodia hasta confirmación del servicio.',
      },
      {
        id: 'uso-aceptable',
        title: '5. Uso aceptable',
        body: 'Está prohibido:',
        bullets: [
          'Suplantar identidad o crear cuentas falsas',
          'Subir contenido ilegal o que vulnere derechos de terceros',
          'Realizar ingeniería inversa o scraping no autorizado',
          'Usar la Plataforma para spam o actividades comerciales no aprobadas',
        ],
      },
      {
        id: 'propiedad-intelectual',
        title: '6. Propiedad intelectual',
        body: 'TrainingView y sus componentes (incluido SIKU AI) son propiedad de VERDEJO PEREZ AIE. Tú mantienes la propiedad de tus datos acuteLoadéticos y contenido generado. Nos cedes una licencia limitada para operar el servicio.',
      },
      {
        id: 'limitacion-responsabilidad',
        title: '7. Limitación de responsabilidad',
        body: 'TrainingView se ofrece "tal cual". No nos hacemos responsables de daños derivados del uso del servicio salvo dolo o negligencia grave. Las recomendaciones de SIKU AI son orientativas, no sustituyen el juicio profesional médico/deportivo.',
      },
      {
        id: 'ley-aplicable',
        title: '8. Ley aplicable y jurisdicción',
        body: 'Estos Términos se rigen por la legislación española. Las controversias se someten a los Juzgados y Tribunales de Palma de Mallorca (España), con renuncia expresa a cualquier otro fuero.',
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Política de cookies',
    version: '1.0',
    updatedAt: '24 de abril de 2026',
    lead: `${RESPONSIBLE} ("TrainingView") usa cookies y tecnologías similares conforme a la Directiva ePrivacy y la LSSI-CE. Este documento explica qué cookies usamos y cómo gestionarlas.`,
    alert:
      'Documento legal vinculante. Este texto es un placeholder estructural pendiente de revisión legal final.',
    toc: [
      { id: 'que-son', label: '1. Qué son las cookies' },
      { id: 'cookies-usadas', label: '2. Cookies que usamos' },
      { id: 'plausible', label: '3. Analítica sin cookies' },
      { id: 'gestion', label: '4. Gestión y revocación' },
      { id: 'cambios', label: '5. Cambios en esta política' },
    ],
    sections: [
      {
        id: 'que-son',
        title: '1. Qué son las cookies',
        body: 'Las cookies son pequeños archivos de texto que se almacenan en tu navegador cuando visitas un sitio web. Se usan para reconocerte, recordar preferencias y mejorar la experiencia.',
      },
      {
        id: 'cookies-usadas',
        title: '2. Cookies técnicas que usamos',
        body: 'TrainingView usa SOLO 4 cookies técnicas estrictamente necesarias:',
        bullets: [
          'tv_session — sesión autenticada (httpOnly, expira al cerrar sesión)',
          'tv_consent — preferencias de cookies (1 año, SameSite=Lax)',
          'tv_locale — idioma seleccionado (1 año)',
          'tv_attribution — UTM source/medium/campaign para atribución (90 días)',
        ],
      },
      {
        id: 'plausible',
        title: '3. Analítica sin cookies (Plausible)',
        body: 'Usamos Plausible Analytics, que NO usa cookies ni rastrea usuarios individuales. La métrica es 100% agregada y anónima. Por eso no necesitamos pedir consentimiento previo para analítica.',
      },
      {
        id: 'gestion',
        title: '4. Gestión y revocación',
        body: 'Puedes:',
        bullets: [
          'Modificar preferencias en el banner de cookies',
          'Borrar cookies desde la configuración del navegador',
          'Bloquear cookies de terceros (Stripe, mapas)',
          'Revocar consentimiento desde Settings → Privacidad',
        ],
      },
      {
        id: 'cambios',
        title: '5. Cambios en esta política',
        body: 'Podemos actualizar esta política para reflejar cambios técnicos o legales. Te avisaremos con 30 días de antelación de cambios materiales.',
      },
    ],
  },
  notice: {
    slug: 'notice',
    title: 'Aviso legal',
    version: '1.0',
    updatedAt: '24 de abril de 2026',
    lead: 'Información legal del prestador del servicio TrainingView, conforme a la Ley 34/2002 de Servicios de la Sociedad de la Información y Comercio Electrónico (LSSI-CE).',
    alert:
      'Documento legal vinculante. Este texto es un placeholder estructural pendiente de revisión legal final.',
    toc: [
      { id: 'identificacion', label: '1. Identificación del prestador' },
      { id: 'objeto-servicio', label: '2. Objeto del servicio' },
      { id: 'condiciones-uso', label: '3. Condiciones de uso' },
      { id: 'propiedad-intelectual', label: '4. Propiedad intelectual' },
      { id: 'enlaces', label: '5. Enlaces a terceros' },
      { id: 'seguridad', label: '6. Seguridad y notificación responsable' },
    ],
    sections: [
      {
        id: 'identificacion',
        title: '1. Identificación del prestador',
        body: 'Datos del prestador del servicio:',
        bullets: [
          `Razón social: ${RESPONSIBLE}`,
          `CIF: ${CIF}`,
          `DUNS: ${DUNS}`,
          `Domicilio fiscal: ${DOMICILIO}`,
          'Teléfono: [TBD]',
          'Email: hola@trainingview.es',
          'Inscrita en el Registro Mercantil de Palma de Mallorca [Tomo TBD, Folio TBD, Hoja TBD]',
        ],
      },
      {
        id: 'objeto-servicio',
        title: '2. Objeto del servicio',
        body: 'TrainingView es una plataforma SaaS de entrenamiento deportivo. El servicio se presta bajo los Términos y Condiciones publicados en /legal/terms.',
      },
      {
        id: 'condiciones-uso',
        title: '3. Condiciones de uso',
        body: 'El acceso y uso de la plataforma implica la aceptación íntegra de los Términos y Condiciones, la Política de Privacidad y la Política de Cookies. Si no aceptas estos textos, no debes usar el servicio.',
      },
      {
        id: 'propiedad-intelectual',
        title: '4. Propiedad intelectual e industrial',
        body: 'Todos los contenidos, diseños, código, marcas (TrainingView, SIKU, Train-Link) y elementos de la plataforma son propiedad de VERDEJO PEREZ AIE o de terceros que han autorizado su uso. Queda prohibida su reproducción no autorizada.',
      },
      {
        id: 'enlaces',
        title: '5. Enlaces a sitios de terceros',
        body: 'La plataforma puede contener enlaces a sitios de terceros (Garmin, Strava, Stripe, etc.). No nos hacemos responsables del contenido ni de las prácticas de estos sitios.',
      },
      {
        id: 'seguridad',
        title: '6. Seguridad y notificación responsable',
        body: `Operamos un programa de notificación responsable de vulnerabilidades conforme al RFC 9116. Si descubres una vulnerabilidad, contáctanos en ${SECURITY}. Consulta /.well-known/security.txt para detalles.`,
      },
    ],
  },
};
