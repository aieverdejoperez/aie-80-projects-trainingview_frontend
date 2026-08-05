// Mappers entre el editor y el contrato training-sessions (ida y vuelta):
//   · SessionDraft → UpdateSessionRequest / CreateSessionRequest (guardado)
//   · TrainingSession → SessionDraft (hidratación del store desde el detalle o
//     desde la respuesta entera del PATCH/POST)
// El editor usa casing mixto (snake_case en duration_min/distance_m de SessionBlock,
// camelCase en el resto); el contrato es camelCase end-to-end. Esa es la única
// diferencia real de shape: todo lo demás coincide 1:1. Ver
// features/planning/sessions/api/contracts/sessions.contract.ts.

import type {
  SessionBlock as ContractSessionBlock,
  V6ExerciseNode as ContractV6ExerciseNode,
  CreateSessionRequest,
  TrainingSession,
  UpdateSessionRequest,
} from '@/features/planning/sessions/api/contracts/sessions.contract';
import type { IntensityZone } from './calendar-types';
import type { SessionBlock, SessionDraft, V6ExerciseNode } from './session-editor-types';

function toContractNode(node: V6ExerciseNode): ContractV6ExerciseNode {
  return {
    ...node,
    material: node.material ? [...node.material] : undefined,
    children: node.children?.map(toContractNode),
  };
}

function toContractBlock(block: SessionBlock): ContractSessionBlock {
  return {
    id: block.id,
    kind: block.kind,
    label: block.label,
    nodes: block.nodes?.map(toContractNode),
    preview: block.preview && {
      ...block.preview,
      bars: block.preview.bars?.map((b) => ({ ...b })),
    },
    durationMin: block.duration_min,
    distanceM: block.distance_m,
    intensity: block.intensity,
    expanded: block.expanded,
    selected: block.selected,
  };
}

// Estados que el PATCH admite. `assigned` (asignación coach→atleta, inexistente en
// AppApi) y `completed` (lo provoca el enlace con la actividad ejecutada) responden
// 409 invalid_status_transition: si el draft está en uno de ellos no se envía
// `status` y el backend conserva el que ya tenga.
const PATCH_STATUSES = new Set<SessionDraft['status']>(['draft', 'confirmed', 'skipped']);

export function toUpdateSessionRequest(draft: SessionDraft): UpdateSessionRequest {
  return {
    date: draft.date,
    time: draft.time,
    sportId: draft.sportId,
    specificSportId: draft.specificSportId,
    intensityProfileId: draft.intensityProfileId,
    materialProfileId: draft.materialProfileId,
    title: draft.title,
    blocks: draft.blocks.map(toContractBlock),
    status: PATCH_STATUSES.has(draft.status)
      ? (draft.status as UpdateSessionRequest['status'])
      : undefined,
  };
}

/**
 * Alta: el cuerpo NO lleva `status` (toda sesión nace en `draft`) ni `chat`, y
 * `seasonId` es el identificador de temporada ya resuelto, nunca el slug.
 */
export function toCreateSessionRequest(
  draft: Pick<
    SessionDraft,
    | 'date'
    | 'time'
    | 'seasonId'
    | 'sportId'
    | 'specificSportId'
    | 'intensityProfileId'
    | 'materialProfileId'
    | 'title'
  > & { blocks?: SessionDraft['blocks'] },
): CreateSessionRequest {
  return {
    date: draft.date,
    time: draft.time,
    seasonId: draft.seasonId,
    sportId: draft.sportId,
    specificSportId: draft.specificSportId,
    intensityProfileId: draft.intensityProfileId,
    materialProfileId: draft.materialProfileId,
    title: draft.title,
    blocks: draft.blocks?.map(toContractBlock),
  };
}

// ─── Vuelta: contrato → editor ─────────────────────────────────────

const INTENSITY_ZONES = new Set<string>(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']);

function toDraftNode(node: ContractV6ExerciseNode): V6ExerciseNode {
  return {
    ...node,
    // El contrato tipa `prefix` como string libre (el documento es opaco para el
    // backend); el editor lo estrecha a su unión de prefijos V6.
    prefix: node.prefix as V6ExerciseNode['prefix'],
    material: node.material ? [...node.material] : undefined,
    children: node.children?.map(toDraftNode),
  };
}

function toDraftBlock(block: ContractSessionBlock): SessionBlock {
  return {
    id: block.id,
    kind: block.kind,
    label: block.label,
    nodes: block.nodes?.map(toDraftNode),
    preview: block.preview && {
      ...block.preview,
      bars: block.preview.bars?.map((b) => ({ ...b })),
    },
    duration_min: block.durationMin,
    distance_m: block.distanceM,
    intensity:
      block.intensity && INTENSITY_ZONES.has(block.intensity)
        ? (block.intensity as IntensityZone)
        : undefined,
    expanded: block.expanded,
    selected: block.selected,
  };
}

/**
 * Detalle / respuesta del alta / respuesta del PATCH → draft del editor. El
 * servidor devuelve SIEMPRE el recurso entero, así que esto sustituye el draft,
 * no lo mergea. `dirty` vuelve a false: lo que hay en pantalla es lo persistido.
 */
export function toSessionDraft(session: TrainingSession): SessionDraft {
  return {
    id: session.id,
    athleteId: session.athleteId,
    seasonId: session.seasonId,
    date: session.date,
    time: session.time,
    sportId: session.sportId as SessionDraft['sportId'],
    specificSportId: session.specificSportId,
    intensityProfileId: session.intensityProfileId,
    materialProfileId: session.materialProfileId,
    title: session.title,
    blocks: session.blocks.map(toDraftBlock),
    chat: session.chat.map((m) => ({
      ...m,
      attachments: m.attachments?.map((a) => ({ ...a })),
    })),
    status: session.status,
    dirty: false,
  };
}
