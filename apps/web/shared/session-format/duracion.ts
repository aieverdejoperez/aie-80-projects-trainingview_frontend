// Interpretar lo que un entrenador escribe en un campo de TIEMPO.
//
// El fallo que arregla, dicho por Laurent: «error al introducir en el tiempo letras, o si
// ponen solo números que avise que falta indicar tiempo con comillas».
//
// Antes, el campo de descanso era una caja de texto a pelo, sin validar nada: escribías
// `treinta` y se
// guardaba «treinta»; escribías `30` y se guardaba «30», sin unidad, y el árbol pintaba
// `d./30` — que no dice si son 30 segundos o 30 minutos. Nadie avisaba de nada.
//
// La decisión de diseño, y por qué (AGY no llegó a contestar a tiempo, así que la tomo yo y
// queda dicha): **input libre que INTERPRETA, no dos campos min/seg.** Un entrenador mete
// veinte series seguidas; teclear `30` y que el campo lo entienda es un gesto, y saltar entre
// dos campos por cada serie son cuarenta. Lo que faltaba no era estructura: era que el campo
// dijera qué ha entendido, y que se queje cuando no entiende nada.
//
// Reglas, en el orden en que se aplican:
//   `30`        → 30''      (un número solo son SEGUNDOS)
//   `90`        → 1'30''    (se normaliza en cuanto pasa del minuto)
//   `1'`        → 1'
//   `1'30`      → 1'30''    (las comillas de cierre son opcionales al escribir)
//   `1:30`      → 1'30''    (el reloj también vale)
//   `1.30`      → 1'30''
//   `treinta`   → error, con el motivo escrito
//   `0`, `-5`   → error
//
// Es una función PURA y sin dependencias a propósito: la usan el editor y sus pruebas, y se
// puede razonar sobre ella sin montar un componente.

/** Lo que se guarda en el modelo: `30''`, `1'` o `1'30''`. */
export type DuracionCanonica = string;

export type LecturaDuracion =
  | { estado: 'vacio' }
  | { estado: 'ok'; valor: DuracionCanonica; segundos: number }
  | { estado: 'error'; motivo: string };

/** `95` → `1'35''`. `60` → `1'`. `45` → `45''`. */
export function formatearSegundos(segundos: number): DuracionCanonica {
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  if (min === 0) return `${seg}''`;
  if (seg === 0) return `${min}'`;
  return `${min}'${seg}''`;
}

const SOLO_CIFRAS = /^\d+$/;
/** `1'30''`, `1'30'`, `1'30`, `1'`, `1:30`, `1.30` — el minuto y, opcional, los segundos. */
const MIN_Y_SEG = /^(\d+)\s*(?:'|:|\.)\s*(\d{1,2})?\s*(?:''|")?$/;
/** Sólo segundos escritos con comillas: `30''`, `30"`. */
const SOLO_SEGUNDOS = /^(\d+)\s*(?:''|")$/;

const MAXIMO_SEGUNDOS = 24 * 3600;

/**
 * Interpreta lo que hay escrito. NUNCA lanza: devuelve el motivo para que la pantalla lo
 * enseñe. Un `catch` vacío o un `null` mudo aquí serían el mismo fallo silencioso que esto
 * viene a arreglar.
 */
export function interpretarDuracion(entrada: string): LecturaDuracion {
  const texto = entrada.trim();
  if (!texto) return { estado: 'vacio' };

  // El motivo se da ANTES de intentar parsear, porque es el caso que más se teclea mal y
  // merece un mensaje propio en vez de un «no se entiende» genérico.
  if (/[a-zA-ZáéíóúñÁÉÍÓÚÑ]/.test(texto)) {
    return {
      estado: 'error',
      motivo: "Sólo cifras: 30'' son segundos y 1' un minuto.",
    };
  }

  let segundos: number | null = null;

  const soloSeg = texto.match(SOLO_SEGUNDOS);
  if (soloSeg?.[1]) {
    segundos = Number.parseInt(soloSeg[1], 10);
  } else {
    const minSeg = texto.match(MIN_Y_SEG);
    if (minSeg?.[1]) {
      const min = Number.parseInt(minSeg[1], 10);
      const seg = minSeg[2] ? Number.parseInt(minSeg[2], 10) : 0;
      if (seg > 59) {
        return {
          estado: 'error',
          motivo: 'Los segundos van de 0 a 59. Para más, sube el minuto.',
        };
      }
      segundos = min * 60 + seg;
    } else if (SOLO_CIFRAS.test(texto)) {
      // El caso que pidió Laurent: cifra sola. Se ENTIENDE como segundos y se completa
      // la unidad, en vez de guardar un número mudo.
      segundos = Number.parseInt(texto, 10);
    }
  }

  if (segundos === null) {
    return {
      estado: 'error',
      motivo: "No lo entiendo. Escribe 30'', 1' o 1'30''.",
    };
  }
  if (segundos <= 0) {
    return { estado: 'error', motivo: 'Tiene que ser más de cero.' };
  }
  if (segundos > MAXIMO_SEGUNDOS) {
    return { estado: 'error', motivo: 'Eso pasa de un día.' };
  }

  return { estado: 'ok', valor: formatearSegundos(segundos), segundos };
}

/**
 * ¿Lo que se escribió ya estaba en su forma canónica? Sirve para decidir si la pantalla
 * enseña el aviso de «lo he entendido como…» o se calla: repetirle al usuario lo que acaba
 * de escribir, idéntico, es ruido.
 */
export function necesitaNormalizar(entrada: string): boolean {
  const lectura = interpretarDuracion(entrada);
  return lectura.estado === 'ok' && lectura.valor !== entrada.trim();
}
