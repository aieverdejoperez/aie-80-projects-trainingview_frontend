import type { TopologicalZone } from '@/features/performance/api/contracts/physiological-profile.contract';
import type {
  BlockKind,
  EditorTab,
  GeneratedSessionBlock,
  SessionDraft,
  V6ExerciseNode,
} from '../session-editor-types';

export interface UISlice {
  activeTab: EditorTab;
  selectedNodeId: { blockId: string; nodeId: string } | null;
  isChatOpen: boolean;
  isLibraryOpen: boolean;
  topologicalBands: TopologicalZone[];
  setTopologicalBands: (bands: TopologicalZone[]) => void;
  toggleChat: () => void;
  toggleLibrary: () => void;
  setActiveTab: (t: EditorTab) => void;
  setSelectedNode: (blockId: string, nodeId: string) => void;
  clearSelectedNode: () => void;
}

export interface HeaderSlice {
  setAthlete: (id: string) => void;
  setSeason: (id: string) => void;
  setDate: (iso: string) => void;
  setTime: (hhmm: string) => void;
  setSport: (id: string) => void;
  setSpecificSport: (id: string) => void;
  setIntensityProfile: (id: string) => void;
  setMaterialProfile: (id: string) => void;
  setRawText: (text: string) => void;
  applyNotationText: () => void;
  syncTextFromBlocks: () => void;
}

export interface BlocksSlice {
  toggleBlockExpanded: (id: string) => void;
  toggleBlockSelected: (id: string) => void;
  toggleAllSelected: (force?: boolean) => void;
  addBlock: (kind: BlockKind) => void;
  renameBlock: (id: string, label: string) => void;
  changeBlockKind: (id: string, kind: BlockKind) => void;
  removeBlock: (id: string) => void;
  moveBlock: (id: string, dir: -1 | 1) => void;
  duplicateBlock: (id: string) => void;
  resetBlocks: () => void;
  updateNodeField: (blockId: string, nodeId: string, patch: Partial<V6ExerciseNode>) => void;
  addNode: (
    blockId: string,
    parentNodeId: string | null,
    node: Omit<V6ExerciseNode, 'id' | 'level'>,
  ) => void;
  removeNode: (blockId: string, nodeId: string) => void;
  duplicateNode: (blockId: string, nodeId: string) => void;
  moveNode: (blockId: string, nodeId: string, dir: -1 | 1) => void;
  applyGeneratedBlocks: (blocks: GeneratedSessionBlock[]) => void;
}

export interface ChatSlice {
  sendUserMessage: (text: string) => void;
  receiveSikuMessage: (text: string) => void;
}

export interface RootSlice {
  draft: SessionDraft;
  hydrate: (session: SessionDraft) => void;
  reset: () => void;
}

export type SessionEditorState = UISlice & HeaderSlice & BlocksSlice & ChatSlice & RootSlice;
