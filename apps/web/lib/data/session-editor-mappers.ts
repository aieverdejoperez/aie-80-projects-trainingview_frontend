// Mapper: SessionDraft (editor, casing mixto — snake_case en duration_min/distance_m
// de SessionBlock, camelCase en el resto) → UpdateSessionRequest (contrato
// training-sessions, camelCase end-to-end). La única diferencia real de shape entre
// ambos modelos son esos dos campos por bloque; todo lo demás ya coincide 1:1. Ver
// features/planning/sessions/api/contracts/sessions.contract.ts.

import type {
  SessionBlock as ContractSessionBlock,
  V6ExerciseNode as ContractV6ExerciseNode,
  UpdateSessionRequest,
} from '@/features/planning/sessions/api/contracts/sessions.contract';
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

// El contrato (SessionStatusSchema) y el editor (SessionStatus | 'draft') divergieron
// por evolución independiente: el editor admite 'missed'/'live' (estados de ejecución
// real que el contrato de guardado no contempla). Si el draft está en uno de esos
// estados no se envía `status` — el backend/mock conserva el que ya tenga.
const CONTRACT_STATUSES = new Set(['draft', 'planned', 'completed', 'skipped']);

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
    status: CONTRACT_STATUSES.has(draft.status)
      ? (draft.status as UpdateSessionRequest['status'])
      : undefined,
  };
}
