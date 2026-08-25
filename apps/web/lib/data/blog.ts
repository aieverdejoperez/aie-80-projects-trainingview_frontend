// Blog — Hub C019 (8455:6) + artículo C020 (8455:10).
//
// POR QUÉ ESTE FICHERO CRECIÓ TANTO
//
// Antes solo el post destacado tenía cuerpo, y vivía dentro de `app/(landing)/blog/
// [slug]/page.tsx` como una constante local llamada `SECTIONS`. Los otros seis no
// tenían texto: la página los renderizaba con un `<h2>` con el título y un `<p>` con
// la línea de resumen del listado. Es decir, seis artículos publicados, indexables y
// enlazados desde el hub que al abrirlos no decían nada.
//
// Ahora el cuerpo es parte del DATO. Cada post trae sus `sections`, la página se limita
// a pintarlas, y el índice lateral se deriva de ellas en vez de ser una lista escrita a
// mano que solo servía para un artículo.
//
// Y `readMin` se CALCULA sobre el texto real (`calcularMinutos`), no se escribe. Antes
// eran números a mano: el post de tutoriales anunciaba 2 minutos y tenía una frase, y
// el de industria anunciaba 11. Un minutaje escrito a mano se pudre en cuanto alguien
// edita un párrafo, y el lector lo nota enseguida.
//
// CRITERIO DEL CONTENIDO: solo se afirma lo que el producto hace hoy. Nada de Stripe
// Connect (ADR-003 lo descarta en MVP), nada de Apple Health ni Zwift (solo Garmin y
// Strava tienen OAuth y webhook), y los deportes son los ocho `code` canónicos que
// enumera `shared/sports-catalog/sport-presentation.ts`.

export type BlogCategory =
  | 'all'
  | 'siku-ai'
  | 'periodizacion'
  | 'casos-de-exito'
  | 'producto'
  | 'industria'
  | 'tutoriales';

export const BLOG_CATEGORIES: ReadonlyArray<{
  id: BlogCategory;
  label: string;
}> = [
  { id: 'all', label: 'Todos' },
  { id: 'siku-ai', label: 'SIKU AI' },
  { id: 'periodizacion', label: 'Periodización' },
  { id: 'casos-de-exito', label: 'Casos de éxito' },
  { id: 'producto', label: 'Producto' },
  { id: 'industria', label: 'Industria' },
  { id: 'tutoriales', label: 'Tutoriales' },
];

/** Un bloque del artículo. `id` es el ancla del índice lateral. */
export interface BlogSection {
  id: string;
  title: string;
  body: string;
  body2?: string;
  /** Cita destacada al pie del bloque. */
  quote?: string;
  /** Lista de puntos. `label` va en negrita delante del texto. */
  list?: ReadonlyArray<{ label: string; text: string }>;
}

export interface BlogPost {
  slug: string;
  category: Exclude<BlogCategory, 'all'>;
  categoryLabel: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  /** DERIVADO de `sections`. Nunca se escribe a mano. */
  readMin: number;
  /**
   * Ruta de la portada, DERIVADA de `SLUGS_CON_PORTADA`. Un post cuyo slug no esté en
   * esa lista se queda sin `coverSrc` y la portada se dibuja por código
   * (`components/marketing/article-cover.tsx`), que es el suelo del diseño.
   *
   * Se declara la lista en vez de derivar la ruta a ciegas de todos los slugs: si el
   * fichero no existe, `next/image` pediría un PNG que da 404 y el hueco quedaría en
   * blanco. La lista solo contiene las que están de verdad en `public/blog/`.
   */
  coverSrc?: string;
  sections: ReadonlyArray<BlogSection>;
  featured?: boolean;
}

/** Post tal como se declara, sin el minutaje: lo pone `conMinutos`. */
type PostSinMinutos = Omit<BlogPost, 'readMin' | 'coverSrc'>;

/**
 * 200 palabras por minuto es la media de lectura en pantalla para prosa técnica en
 * castellano. Mínimo 1: un artículo corto no puede anunciar «0 min».
 */
function calcularMinutos(sections: ReadonlyArray<BlogSection>): number {
  const texto = sections
    .flatMap((s) => [
      s.title,
      s.body,
      s.body2 ?? '',
      s.quote ?? '',
      ...(s.list ?? []).flatMap((l) => [l.label, l.text]),
    ])
    .join(' ');
  const palabras = texto.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palabras / 200));
}

/**
 * Slugs que tienen portada propia en `public/blog/<slug>.png`. Son ilustraciones
 * isométricas de la serie de marca: 1600x900, sin texto dentro, sin personas y sin
 * logotipos. Comprobado fichero a fichero: los siete son PNG RGB de 1600x900.
 */
const SLUGS_CON_PORTADA = new Set([
  'siku-vs-chatgpt',
  'plantillas-siku-triatlon',
  'bloque-base-half-ironman',
  'train-link-reviews',
  'club-nautico-levante-caso',
  'sport-tech-2026',
  'conecta-garmin-90s',
]);

function conMinutos(p: PostSinMinutos): BlogPost {
  return {
    ...p,
    readMin: calcularMinutos(p.sections),
    ...(SLUGS_CON_PORTADA.has(p.slug) ? { coverSrc: `/blog/${p.slug}.png` } : {}),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Destacado
// ─────────────────────────────────────────────────────────────────────────────

export const FEATURED_POST: BlogPost = conMinutos({
  slug: 'siku-vs-chatgpt',
  category: 'siku-ai',
  categoryLabel: 'SIKU AI',
  title: 'Por qué construimos SIKU desde cero en lugar de usar ChatGPT',
  excerpt:
    'Un modelo de propósito general entiende el lenguaje del entrenamiento, pero no razona sobre la carga. Esta es la diferencia, y por qué nos obligó a construir otra cosa.',
  author: 'Laurent Olariu',
  date: '18 abril 2026',
  featured: true,
  sections: [
    {
      id: 'el-problema',
      title: '1. Una sesión no es un texto',
      body: 'Cuando empezamos, evaluamos en serio apoyarnos en un modelo de propósito general para generar las sesiones. Es lo rápido y lo que casi todo el mundo hace. Funcionó bien durante una semana y mal a partir de la segunda, y el motivo no fue la calidad de la redacción.',
      body2:
        'Una sesión estructurada no es texto creativo: es una secuencia de bloques con zonas de intensidad, duraciones, repeticiones y un propósito fisiológico detrás de cada uno. Un modelo generalista escribe algo que parece una sesión. Lo que no hace es sostener por qué esa sesión y no otra, en esta semana concreta, para esta persona concreta.',
      quote:
        'El problema nunca fue que escribiera mal. Fue que escribía igual de bien una sesión correcta que una que no tocaba.',
    },
    {
      id: 'razonar-sobre-carga',
      title: '2. El hueco: razonar sobre la carga',
      body: 'La planificación de resistencia se sostiene sobre tres números que se derivan de tu propio historial: el fondo acumulado (CTL), la fatiga reciente (ATL) y la forma que resulta de restarlas (TSB). No son etiquetas: son medias móviles del estímulo real que has hecho, y su relación es la que dice si esta semana toca apretar, sostener o soltar.',
      body2:
        'Un modelo generalista sabe recitar qué es el TSB. Lo que no hace es mirar el tuyo, ver que lleva cuatro días cayendo y proponer en consecuencia. Ese salto —de saber la definición a usar el dato— es exactamente el trabajo, y es donde se decidió que hacía falta otra pieza.',
      list: [
        {
          label: 'Notación inconsistente',
          text: 'La misma serie se escribía de tres formas distintas en tres respuestas seguidas, así que no había forma de parsearla a bloques sin perder información.',
        },
        {
          label: 'Sin memoria de la carga',
          text: 'Cada respuesta partía de cero. La sesión del jueves ignoraba lo que había pasado el martes.',
        },
        {
          label: 'Sin restricciones por deporte',
          text: 'La potencia en ciclismo, el ritmo por 100 m en natación y el desnivel en trail no son intercambiables, y un modelo genérico los trata como si lo fueran.',
        },
      ],
    },
    {
      id: 'arquitectura-siku',
      title: '3. Qué es SIKU por dentro',
      body: 'SIKU no es un chat con un prompt largo. Es una cadena con cuatro piezas separadas, y esa separación es deliberada: cada una se puede probar y corregir sin tocar las otras.',
      list: [
        {
          label: 'Lector de intención',
          text: 'Convierte lo que escribes en lenguaje natural en una petición estructurada: deporte, ventana temporal, objetivo y restricciones.',
        },
        {
          label: 'Razonador de carga',
          text: 'Lee tu CTL, tu ATL y tu TSB reales y decide la orientación de la semana antes de escribir una sola serie.',
        },
        {
          label: 'Generador con esquema',
          text: 'Emite bloques que cumplen un contrato: si no valida, no sale. Ahí se acabaron los formatos inventados.',
        },
        {
          label: 'Puerta de seguridad',
          text: 'Acota la intensidad contra tu propio historial y señala lo que debería ver un profesional en vez de proponerlo sin más.',
        },
      ],
    },
    {
      id: 'confirmacion-humana',
      title: '4. La regla que no se negocia: tú confirmas',
      body: 'SIKU nunca escribe en tu plan por su cuenta. Cada propuesta se te muestra como propuesta, con el dato en el que se apoya delante, y tú la apruebas o la descartas. No es una limitación temporal a la espera de tener más confianza en el modelo: es la forma del producto.',
      body2:
        'La razón es sencilla. Un asistente que decide solo obliga a revisar todo lo que hace para poder confiar en algo de lo que hace, y eso cuesta más tiempo del que ahorra. Uno que propone y explica en qué se basa se revisa en segundos, porque lo que enseña es su razonamiento, no solo su resultado.',
      quote:
        'Un copiloto que te explica por qué gira es útil. Un piloto automático que no lo explica hay que vigilarlo entero, y entonces ya no es automático.',
    },
    {
      id: 'sin-conexion',
      title: '5. Funciona sin conexión, en tu navegador',
      body: 'Hay una versión de SIKU que se descarga y se ejecuta dentro de tu navegador, sin enviar nada a ningún servidor. Está pensada para el caso real de un entrenador en el borde de una piscina o de un pantalán, donde la cobertura es la que es.',
      body2:
        'Tiene un coste honesto: es un modelo más pequeño, así que razona peor sobre historiales largos. Por eso no se activa a la ligera —se comprueba primero si el modelo ya está en caché y si el equipo puede moverlo— y por eso, cuando hay conexión, la versión completa es la que manda.',
    },
    {
      id: 'roadmap',
      title: '6. Lo que viene, sin fechas',
      body: 'No publicamos fechas de roadmap, porque las que publicábamos antes se incumplían. Lo que sí está en curso: ajuste de sesión en directo con los datos que ya llegan por webhook desde Garmin y Strava, y análisis específico de natación, que hoy es el deporte peor servido del catálogo.',
      body2:
        'Lo que no está en curso, por si acaso: deportes de equipo con planificación táctica. Es otro producto, no una función más.',
    },
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// Resto del hub
// ─────────────────────────────────────────────────────────────────────────────

export const BLOG_POSTS: BlogPost[] = [
  conMinutos({
    slug: 'plantillas-siku-triatlon',
    category: 'siku-ai',
    categoryLabel: 'SIKU AI',
    title: '5 formas de pedirle a SIKU una sesión de triatlón que sirva',
    excerpt:
      'La diferencia entre una propuesta que aceptas tal cual y una que reescribes entera casi nunca está en el modelo: está en lo que le has contado.',
    author: 'Laurent Olariu',
    date: '12 abril 2026',
    sections: [
      {
        id: 'contexto',
        title: '1. El contexto vale más que la instrucción',
        body: 'La petición más común que recibimos es «hazme una sesión de bici». Es la que peor funciona, y no porque SIKU no sepa: porque no le has dicho nada que le permita elegir entre las cuarenta sesiones de bici que son razonables hoy.',
        body2:
          'SIKU ya conoce tu carga, así que no hace falta que se la repitas. Lo que no puede saber es lo que no está en tus datos: cómo has dormido, si el fin de semana hay competición, si vienes de un viaje o si el gemelo lleva dos días avisando. Eso es lo que cambia la propuesta.',
        quote:
          '«Rodaje suave» y «rodaje suave porque mañana tengo series y hoy he dormido cinco horas» producen dos sesiones distintas. La segunda es la que te vas a quedar.',
      },
      {
        id: 'objetivo',
        title: '2. Di el objetivo, no el formato',
        body: 'Pedir «4x8 al umbral» es pedir un formato. Pedir «quiero llegar al medio Ironman de octubre aguantando el ritmo objetivo en la segunda mitad de la carrera» es pedir un objetivo, y deja que el razonador de carga decida si esta semana toca umbral, toca volumen o toca descargar.',
        body2:
          'El formato lo puedes fijar cuando quieras, y a veces hay que hacerlo. Pero si lo fijas siempre, estás usando SIKU como un editor de texto y no como un copiloto.',
      },
      {
        id: 'restricciones',
        title: '3. Las restricciones son parte del plan',
        body: 'El tiempo del que dispones, el material que tienes y los días que no puedes entrenar no son excusas que hay que esconder: son parte del problema. Una sesión de dos horas que no vas a hacer vale menos que una de cincuenta minutos que sí.',
        list: [
          {
            label: 'Tiempo real',
            text: '«Tengo 50 minutos» produce una sesión distinta y mejor que una de 90 recortada a mano.',
          },
          {
            label: 'Material',
            text: 'Rodillo, piscina de 25 o de 50, con o sin potenciómetro. Cambia las referencias de intensidad que tienen sentido.',
          },
          {
            label: 'Días bloqueados',
            text: 'Decir qué días no existen evita que el plan reparta la carga donde no la vas a poder hacer.',
          },
        ],
      },
      {
        id: 'iterar',
        title: '4. Discútelo, no lo reescribas',
        body: 'Cuando algo no encaja, la reacción natural es editar la sesión a mano. Funciona, pero se pierde el motivo. Si en cambio le dices «esto me deja muy tocado para el jueves», la propuesta siguiente ya lo tiene en cuenta, y la de la semana que viene también.',
        body2:
          'Es la diferencia entre corregir un resultado y corregir un criterio. Lo primero hay que repetirlo cada semana; lo segundo se queda.',
      },
      {
        id: 'cuando-no',
        title: '5. Cuándo no deberías preguntarle a SIKU',
        body: 'Si hay dolor, si hay una lesión en curso o si vienes de un parón largo por salud, la respuesta correcta no es una sesión. SIKU está construido para señalarlo y remitirte a un profesional en lugar de proponer, y Train-Link existe precisamente para que ese profesional esté a un clic y verificado.',
        body2: 'Que un asistente sepa cuándo callarse es una función, no una carencia.',
      },
    ],
  }),

  conMinutos({
    slug: 'bloque-base-half-ironman',
    category: 'periodizacion',
    categoryLabel: 'Periodización',
    title: 'Cómo se construye un bloque base de 8 semanas, y por qué casi todos fallan igual',
    excerpt:
      'El bloque base no es «hacer volumen suave durante dos meses». Es la fase donde se decide cuánta carga vas a poder absorber después.',
    author: 'Sport Lab',
    date: '8 abril 2026',
    sections: [
      {
        id: 'que-es',
        title: '1. Qué se está construyendo, en realidad',
        body: 'Un bloque base tiene un único objetivo medible: subir el fondo acumulado (CTL) sin que la fatiga reciente (ATL) se despegue tanto que la forma (TSB) se hunda semanas seguidas. Todo lo demás —el tipo de sesiones, los deportes, el reparto— son medios para eso.',
        body2:
          'Dicho al revés: si al terminar las ocho semanas tu CTL está donde empezó, el bloque no ha ocurrido, por muchas horas que haya en el calendario.',
      },
      {
        id: 'el-fallo',
        title: '2. El fallo que se repite: subir demasiado rápido',
        body: 'El error más común no es entrenar poco, es subir la carga en línea recta. Ocho semanas de incremento sostenido llevan el TSB a terreno profundamente negativo y ahí no se adapta nadie: se acumula fatiga que ya no se convierte en fondo.',
        body2:
          'La forma que sí funciona es escalonada: tres semanas de carga creciente y una de descarga real, repetido dos veces. La descarga no es media semana de rodajes cortos, es una bajada de volumen suficiente para que el TSB vuelva a asomar por encima de cero antes del siguiente escalón.',
        quote:
          'La adaptación no ocurre durante el estímulo. Ocurre en la ventana que le dejas después, y esa ventana hay que planificarla igual que el estímulo.',
      },
      {
        id: 'reparto',
        title: '3. El reparto entre los tres deportes',
        body: 'En triatlón, el reparto por horas engaña. Una hora de carrera deja mucha más fatiga estructural que una hora de bici, y una de natación deja bastante menos que las dos. Si repartes por tiempo a partes iguales, en realidad estás cargando la carrera tres veces más.',
        body2:
          'El criterio que sostiene mejor las ocho semanas es repartir por carga, no por horas: más volumen en bici, frecuencia alta y volumen moderado en natación —que es donde la técnica manda sobre el fondo—, y en carrera priorizar la constancia semanal antes que las tiradas largas, que llegan después.',
      },
      {
        id: 'intensidad',
        title: '4. Sí, hay intensidad en el bloque base',
        body: 'La idea de que la base es «todo suave» viene de una simplificación. Lo que la base pide es que la mayoría del volumen sea de baja intensidad, no que la intensidad desaparezca: una dosis pequeña y regular mantiene la economía y evita llegar a la fase específica sin haber tocado ritmos en dos meses.',
        body2:
          'Pequeña y regular quiere decir eso: un bloque corto de calidad por semana y por deporte, no una sesión dura que te obligue a arrastrar dos días.',
      },
      {
        id: 'medir',
        title: '5. Cómo saber si está funcionando',
        body: 'Tres señales, en este orden. La primera: el CTL sube semana a semana con el escalón de descarga marcado. La segunda: el TSB toca cero o lo pasa en cada semana de descarga, en vez de quedarse siempre por debajo. La tercera, y la que más gente ignora: el ritmo o la potencia a la misma frecuencia cardíaca mejora poco a poco.',
        body2:
          'Si las dos primeras van bien y la tercera no se mueve en ocho semanas, el problema casi nunca es el plan: es el sueño, la alimentación o la vida alrededor.',
      },
    ],
  }),

  conMinutos({
    slug: 'train-link-reviews',
    category: 'producto',
    categoryLabel: 'Producto',
    title: 'Reseñas que no se pueden comprar: cómo funciona Train-Link por dentro',
    excerpt:
      'Un marketplace de entrenadores se hunde el día que las reseñas dejan de significar algo. Estas son las decisiones que tomamos para que eso no pase.',
    author: 'Producto TV',
    date: '5 abril 2026',
    sections: [
      {
        id: 'problema',
        title: '1. El problema de todos los marketplaces',
        body: 'Cualquiera puede escribir una reseña de cualquiera. Ese es el modelo por defecto, y es el que convierte la puntuación media en ruido: quien tiene más amigos sale mejor que quien trabaja mejor, y el usuario acaba ignorando las estrellas.',
        body2:
          'La decisión de partida de Train-Link fue la contraria: una reseña solo existe si existe el trabajo que la origina.',
      },
      {
        id: 'verificacion',
        title: '2. Tres capas antes de aparecer',
        body: 'Un profesional no publica perfil hasta pasar tres comprobaciones distintas. No son un formulario: son tres cosas que se verifican por separado y que pueden fallar por separado.',
        list: [
          {
            label: 'Identidad',
            text: 'Que la persona es quien dice ser.',
          },
          {
            label: 'Titulación',
            text: 'Que la formación que declara existe y es suya.',
          },
          {
            label: 'Colegiación',
            text: 'Para las profesiones sanitarias, que el número de colegiado está activo. Un fisioterapeuta o un nutricionista sin esto no aparece.',
          },
        ],
      },
      {
        id: 'contrato',
        title: '3. Cada acuerdo deja un contrato con huella',
        body: 'Cuando un atleta y un profesional cierran un acuerdo, se genera un contrato con un hash inmutable. Las dos partes pueden auditarlo y ninguna de las dos puede reescribirlo después: ni el alcance, ni las fechas, ni las condiciones.',
        body2:
          'Eso resuelve dos problemas de golpe. El evidente es la disputa sobre qué se acordó. El menos evidente es que da un ancla verificable a la reseña: si no hay contrato, no hay nada que reseñar.',
      },
      {
        id: 'permisos',
        title: '4. Tú decides qué ve cada profesional',
        body: 'Contratar a un entrenador no le abre tu historial entero. Los permisos son por rol y por alcance: un nutricionista no necesita ver tus zonas de potencia y un preparador no necesita ver tus analíticas.',
        body2:
          'Y nada de esto se publica nunca en la parte social. Los datos de salud no salen al feed bajo ninguna configuración, porque no hay una configuración que los saque.',
        quote:
          'La pregunta correcta no es «¿quién puede ver esto?», sino «¿quién necesita verlo para hacer su trabajo?». Todo lo demás sobra.',
      },
      {
        id: 'cobros',
        title: '5. Lo que todavía no hace',
        body: 'Train-Link no procesa el pago entre el atleta y el profesional. Se evaluó y se descartó para el lanzamiento: montar un flujo de pagos entre terceros añade obligaciones —fiscales, de identidad y de retención— que no se sostienen sin dedicarle el producto entero.',
        body2:
          'Preferimos decirlo así, en el blog y en la página de producto, a anunciar una comisión y un método de cobro que no existen.',
      },
    ],
  }),

  conMinutos({
    slug: 'club-nautico-levante-caso',
    category: 'casos-de-exito',
    categoryLabel: 'Casos de éxito',
    title: 'De cuatro herramientas a una: el caso del Club Náutico Levante',
    excerpt:
      'Excel para los planes, WhatsApp para avisar, Calendar para las convocatorias y el correo para los padres. Así se van ocho horas de cuerpo técnico a la semana.',
    author: 'Equipo TV',
    date: '1 abril 2026',
    sections: [
      {
        id: 'punto-de-partida',
        title: '1. El punto de partida',
        body: 'Un club de natación con 320 socios y varios equipos por edad. Los planes vivían en hojas de cálculo, los cambios se avisaban por WhatsApp, las convocatorias iban al calendario compartido y las comunicaciones con las familias salían por correo. Cuatro sitios, ninguno hablando con el otro.',
        body2:
          'El coste no estaba en ninguna de las cuatro herramientas: estaba en las costuras. Cada cambio de última hora había que reflejarlo cuatro veces, y bastaba con olvidar una para que alguien se presentara a una sesión que ya no existía.',
      },
      {
        id: 'que-cambio',
        title: '2. Qué se movió, y en qué orden',
        body: 'Lo primero fue el calendario, porque es lo que todos miran. Un calendario por equipo, con las sesiones dentro y los cambios visibles para quien tiene que verlos. Solo con eso desapareció la duplicación de avisos.',
        body2:
          'Lo segundo fueron los planes. SIKU genera el borrador y el cuerpo técnico lo revisa: ese es el orden, y no al revés. Lo tercero, el reporting mensual agregado, que antes se montaba a mano copiando de las hojas.',
        list: [
          {
            label: 'Calendario compartido multi-equipo',
            text: 'Un solo sitio donde mirar, con permisos por rol.',
          },
          {
            label: 'Borrador de SIKU, revisión del coach',
            text: 'El plan lo firma siempre una persona.',
          },
          {
            label: 'Comunicación centralizada',
            text: 'Los avisos salen del mismo sitio donde está el cambio.',
          },
          {
            label: 'Reporting agregado mensual',
            text: 'Se genera solo a partir de lo que ya está registrado.',
          },
        ],
      },
      {
        id: 'resultado',
        title: '3. El resultado, y lo que significa',
        body: 'La reducción declarada por el club es de un 70 % del tiempo dedicado a gestión, que en su cuerpo técnico son unas ocho horas semanales. Es la cifra que más se cita, pero no es la más interesante.',
        body2:
          'La más interesante es dónde estaban esas ocho horas: no en planificar, sino en trasladar. Copiar de la hoja al calendario, del calendario al grupo, del grupo al correo. Ninguna de esas cuatro acciones aporta nada al entrenamiento, y todas eran obligatorias mientras hubiera cuatro sitios.',
        quote:
          'No ahorramos tiempo de entrenar. Ahorramos el tiempo que se iba en que cuatro sitios dijeran lo mismo.',
      },
      {
        id: 'lo-que-no',
        title: '4. Lo que no se resolvió',
        body: 'La migración de histórico no fue automática. Los planes antiguos vivían en hojas con estructuras distintas por temporada y hubo que decidir qué se subía y qué se quedaba archivado. Es el tipo de trabajo que ninguna herramienta hace por ti.',
        body2:
          'Y hubo un mes de convivencia con WhatsApp: la gente no cambia de canal porque exista uno mejor, cambia cuando el nuevo ya tiene dentro lo que necesita mirar.',
      },
    ],
  }),

  conMinutos({
    slug: 'sport-tech-2026',
    category: 'industria',
    categoryLabel: 'Industria',
    title: 'Cinco cosas que están cambiando en el sport-tech, y una que no',
    excerpt:
      'La IA generativa se ha comido el discurso del sector. El problema que tiene el deportista de a pie sigue siendo el mismo de hace diez años.',
    author: 'Industria',
    date: '28 marzo 2026',
    sections: [
      {
        id: 'fragmentacion',
        title: '1. La fragmentación sigue intacta',
        body: 'Empecemos por lo que no ha cambiado. El deportista medio sigue repartido entre una aplicación que registra, otra que planifica, una hoja de cálculo del entrenador y un grupo de mensajería del equipo. Cada una funciona bien por separado y ninguna sabe de las otras.',
        body2:
          'Diez años de innovación han mejorado muchísimo cada pieza y no han tocado la costura. Es, con diferencia, el problema más grande y el menos atendido, porque resolverlo no se demuestra bien en un vídeo de treinta segundos.',
      },
      {
        id: 'ia-aplicada',
        title: '2. La IA pasa de escribir a razonar',
        body: 'La primera ola fue generar texto: descripciones de sesión, resúmenes, mensajes. Impresiona una semana. La ola que importa es la que razona sobre datos propios del usuario, que es un problema bastante más difícil y bastante menos vistoso.',
        body2:
          'La señal para distinguir una de otra es simple: pregúntale en qué se basa. Si no puede citar el dato concreto, está escribiendo, no razonando.',
      },
      {
        id: 'multideporte',
        title: '3. El multi-deporte de verdad es un problema de modelo de datos',
        body: 'Casi todas las plataformas dicen soportar varios deportes. La mayoría lo hace cosiendo módulos: un modelo para carrera, otro para bici, otro para natación, y las comparativas entre ellos como se pueda.',
        body2:
          'La alternativa —un único modelo con las métricas propias de cada disciplina dentro— es más cara de construir y es la que permite responder a la única pregunta que el triatleta hace siempre: cómo se suma todo esto.',
      },
      {
        id: 'propiedad',
        title: '4. La propiedad del dato deja de ser un detalle legal',
        body: 'Durante años la exportación de datos fue una casilla de cumplimiento. Está pasando a ser un criterio de compra, y se nota en qué preguntan los clubes antes de firmar: si pueden llevarse su histórico, en qué formato y sin pedir permiso.',
        body2:
          'La respuesta razonable es un formato estándar del sector, no un volcado propietario que solo lee quien lo generó.',
      },
      {
        id: 'algoritmo',
        title: '5. El cansancio con el feed algorítmico llega al deporte',
        body: 'La parte social del deporte lleva años copiando el patrón de las redes generalistas: un algoritmo que decide qué mereces ver y que premia lo que genera reacción. En un contexto donde lo que se comparte son marcas y volúmenes, eso tiene un efecto secundario evidente sobre la gente que compara.',
        body2:
          'El movimiento contrario —orden cronológico, grupos pequeños, sin métricas de vanidad en portada— no es nostalgia. Es una decisión de producto con consecuencias medibles en cuánta gente sigue ahí a los seis meses.',
      },
      {
        id: 'apuesta',
        title: '6. Dónde creemos que está el error del sector',
        body: 'La apuesta dominante es que el diferencial estará en el modelo. Nosotros creemos que estará en el dato y en el flujo: quién lo tiene, cómo entra, quién puede leerlo y cuánto trabajo manual desaparece por el camino.',
        body2:
          'Un modelo mejor sobre datos fragmentados sigue siendo una respuesta buena a media pregunta.',
      },
    ],
  }),

  conMinutos({
    slug: 'conecta-garmin-90s',
    category: 'tutoriales',
    categoryLabel: 'Tutoriales',
    title: 'Conecta tu Garmin en menos de dos minutos (y qué hacer si no sincroniza)',
    excerpt:
      'La conexión es un par de clics. Lo que ahorra tiempo de verdad es saber qué pasa por debajo cuando algo no aparece.',
    author: 'Soporte',
    date: '25 marzo 2026',
    sections: [
      {
        id: 'conectar',
        title: '1. Conectar',
        body: 'Entra en la sección de dispositivos y sensores de tu perfil, elige Garmin y autoriza el acceso en la ventana que abre Garmin Connect. No se te pide la contraseña en ningún momento: la autorización ocurre en el lado de Garmin y lo que vuelve es un permiso revocable, no tus credenciales.',
        body2:
          'Al terminar, las actividades nuevas empiezan a entrar solas. Las que ya estaban en tu Garmin antes de conectar se importan en la primera sincronización.',
      },
      {
        id: 'como-entra',
        title: '2. Cómo entra una actividad, en realidad',
        body: 'No hay ningún proceso preguntando cada cinco minutos si hay algo nuevo. Cuando cierras la actividad en el reloj y esta sube a Garmin, Garmin avisa a TrainingView, y TrainingView la va a buscar. Es un aviso, no una consulta.',
        body2:
          'Esa diferencia explica casi todos los casos de «no me aparece»: si la actividad no ha subido del reloj al teléfono, no hay aviso que dar, y por tanto no hay nada que traer.',
      },
      {
        id: 'no-aparece',
        title: '3. Si una actividad no aparece',
        body: 'Cuatro comprobaciones, en este orden. Casi siempre se resuelve en la primera o la segunda.',
        list: [
          {
            label: 'Míralo primero en Garmin Connect',
            text: 'Si ahí tampoco está, el problema es entre el reloj y el teléfono, y no hay nada que hacer de este lado.',
          },
          {
            label: 'Comprueba la fecha',
            text: 'Una actividad con fecha anterior a la conexión entra en la importación inicial, no por aviso.',
          },
          {
            label: 'Revisa que el permiso siga activo',
            text: 'Cambiar la contraseña de Garmin o revocar accesos desde su web corta el aviso sin avisarte a ti.',
          },
          {
            label: 'Dale unos minutos',
            text: 'El aviso llega en segundos, pero el procesado de un archivo largo con muchos datos no es instantáneo.',
          },
        ],
      },
      {
        id: 'duplicadas',
        title: '4. Si aparece duplicada',
        body: 'Ocurre cuando tienes Garmin y Strava conectados a la vez y Strava recibe la misma actividad desde Garmin. Son dos fuentes contando lo mismo.',
        body2:
          'La solución no es desconectar Strava: es decidir cuál de las dos es tu fuente de registro y dejar la otra para lo social. Mezclar las dos como fuente de datos ensucia tu carga acumulada, que es justo el número sobre el que se planifica.',
      },
      {
        id: 'exportar',
        title: '5. Llevarte tus datos',
        body: 'Todo lo que entra se puede exportar en formato .FIT, que es el estándar del sector y lo lee cualquier plataforma seria. No hace falta pedirlo por soporte ni esperar a que alguien lo prepare.',
        body2:
          'Lo decimos en los tutoriales a propósito: la puerta de salida se enseña igual que la de entrada.',
      },
    ],
  }),
];

/**
 * Índice lateral de un artículo, derivado de sus propias secciones.
 *
 * Antes era `FEATURED_POST_TOC`, una lista escrita a mano que solo valía para el post
 * destacado —los otros seis se quedaban sin índice— y que había que mantener en sincronía
 * con el cuerpo a base de acordarse.
 */
export function tocDePost(post: BlogPost): ReadonlyArray<{ id: string; label: string }> {
  return post.sections.map((s) => ({ id: s.id, label: s.title }));
}

/** Todos los posts, con el destacado el primero. Para rutas estáticas y búsquedas. */
export const TODOS_LOS_POSTS: ReadonlyArray<BlogPost> = [FEATURED_POST, ...BLOG_POSTS];
