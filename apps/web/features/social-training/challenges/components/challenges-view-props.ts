// challenges-view-props.ts — contrato visual de social-training/challenges (R024).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.
//
// La vista es PURA (guard B8): no hay ni una consulta ni una mutación dentro. Todo lo que
// pasa —apuntarse, salir de la liga, crear un reto— entra por prop desde el contenedor.

import type { CreateChallengeInput, TrainingChallenge } from '../api/contracts/challenges.contract';
import type { League } from '../api/contracts/league.contract';
import type { SponsoredChallenge } from '../api/contracts/sponsored.contract';

export interface ChallengesViewProps {
  challenges: TrainingChallenge[];
  loading: boolean;
  error: boolean;
  /** id del reto con una acción join en curso (o null). */
  pendingId: string | null;
  onJoin: (challenge: TrainingChallenge) => void;

  /** La liga (`19150:7779`). `null` = no estás en ninguna, que es un estado legítimo. */
  liga: League | null;
  ligaCargando: boolean;
  saliendoDeLaLiga: boolean;
  onSalirDeLaLiga: () => void;

  /** Retos con premio de marcas y organizadores (`19150:7955`). */
  patrocinados: SponsoredChallenge[];
  patrocinadoPendienteId: string | null;
  onApuntarsePatrocinado: (item: SponsoredChallenge) => void;

  /** «Crear un reto» (`19150:7777`). */
  crearAbierto: boolean;
  creando: boolean;
  onAbrirCrear: () => void;
  onCerrarCrear: () => void;
  onCrear: (input: CreateChallengeInput) => void;

  /** «Ver histórico» (`19150:7865`): tus retos ya terminados. */
  historicoAbierto: boolean;
  onAlternarHistorico: () => void;
}
