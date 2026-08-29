import type { StateCreator } from 'zustand';
import type { SessionEditorState, UISlice } from './store-types';

export const createUISlice: StateCreator<SessionEditorState, [], [], UISlice> = (set) => ({
  activeTab: 'training',
  selectedNodeId: null,
  isChatOpen: true,
  isLibraryOpen: false,
  topologicalBands: [],

  setTopologicalBands: (bands) => set({ topologicalBands: bands }),

  toggleChat: () =>
    set((s) => ({
      isChatOpen: !s.isChatOpen,
      isLibraryOpen: !s.isChatOpen ? false : s.isLibraryOpen,
    })),
  toggleLibrary: () =>
    set((s) => ({
      isLibraryOpen: !s.isLibraryOpen,
      isChatOpen: !s.isLibraryOpen ? false : s.isChatOpen,
    })),

  setActiveTab: (t) => set({ activeTab: t }),
  setSelectedNode: (blockId, nodeId) => set({ selectedNodeId: { blockId, nodeId } }),
  clearSelectedNode: () => set({ selectedNodeId: null }),
});
