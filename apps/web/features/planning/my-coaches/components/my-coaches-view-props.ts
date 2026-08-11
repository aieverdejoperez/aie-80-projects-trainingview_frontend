// my-coaches-view-props.ts — contrato visual de la pantalla planning/my-coaches
// (R014). Archivo propio (guard B10) para que un re-export de diseño regenere el
// view sin pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/.

import type {
  Coach,
  CoachRequest,
  CoachRequestDecision,
} from '../api/contracts/my-coaches.contract';

export interface MyCoachesViewProps {
  coaches: Coach[];
  /** Solicitudes entrantes: coaches que quieren entrenarme. */
  requests: CoachRequest[];
  loading: boolean;
  error: boolean;
  /**
   * Instante ÚNICO de este render. Baja como prop en vez de leerse en cada fila para
   * que dos filas no puedan caer a lados distintos de la medianoche y decir "hoy" y
   * "ayer" del mismo instante (ver features/planning/roster-dates.ts).
   */
  now: Date;
  /**
   * Abre el hilo CON ESA PERSONA. Antes esto era un `messagesHref` fijo a la bandeja
   * entera: un botón con el nombre de alguien al lado que llevaba a la lista de todas las
   * conversaciones. El hilo lo resuelve la capa de composición
   * (`components/coaches/my-coaches-with-messaging.tsx`), porque cruza a otra feature.
   */
  onMessageCoach: (coachId: string) => void;
  /** Hay un hilo abriéndose: la fila que lo pidió se bloquea. */
  messagingBusy: boolean;
  /** id del coach o solicitud con una mutación en vuelo: su fila se bloquea. */
  pendingId: string | null;
  onRetry: () => void;
  /** Abre el flujo de invitar a un coach. */
  /**
   * Abre el flujo de invitar. Con un `coach` delante —«Volver a invitar»— el modal llega
   * PRECARGADO con lo que ya se sabía de esa persona.
   *
   * Antes «Volver a invitar» llamaba al mismo `onInvite()` vacío que el botón de la
   * cabecera: prometía reanudar una relación y abría un formulario en blanco, con lo que
   * había que volver a escribir el correo de alguien que ya estuvo en tu equipo.
   */
  onInvite: (coach?: Coach) => void;
  onResendInvite: (coachId: string) => void;
  onDecideRequest: (requestId: string, decision: CoachRequestDecision) => void;
  /**
   * Abre el panel de "qué ve de ti" DE UNA CONCESIÓN concreta.
   *
   * El `grantId` no es opcional: una misma persona puede tener acceso a todo tu
   * entrenamiento y, aparte, a una temporada suelta con otros permisos. Abrir «sus
   * permisos» sin decir cuáles obligaba a elegir uno en silencio, y guardar sobre el que
   * no era.
   */
  onOpenAccess: (coachId: string, grantId: string) => void;
  /**
   * DAR acceso a otra temporada (o a todo el entrenamiento) a alguien que ya está.
   *
   * Faltaba, y dejaba el modelo a medias: se podían cambiar los permisos de un ámbito que
   * ya existía y retirarlo, pero no ELEGIR a qué temporadas o calendarios entra una
   * persona. Ampliar el alcance obligaba a volver a invitarla, lo que crea otra relación.
   */
  onAddGrant: (coachId: string) => void;
  /**
   * Sacar a alguien de UNA temporada dejando viva la relación. No es lo mismo que apagar
   * sus cuatro permisos: eso deja la concesión ahí, y se vuelve a encender por descuido.
   */
  onRemoveGrant: (coachId: string, grantId: string) => void;
  /**
   * Abre LA FICHA de una persona: quién es, qué ve de ti, sobre qué temporadas y QUÉ HA
   * HECHO. Lo último no cabe en la fila —es una lista con fecha— y es justo la pregunta
   * que la pantalla no contestaba: la fila sólo sabe decir cuándo alguien ESCRIBIÓ.
   */
  onOpenPerson: (coachId: string) => void;
  /** Abre la confirmación de finalizar relación / cancelar invitación. */
  onEndRelationship: (coachId: string) => void;
}
