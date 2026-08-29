import type { StateCreator } from 'zustand';
import type { SessionBlock, V6ExerciseNode } from '../session-editor-types';
import type { BlocksSlice, SessionEditorState } from './store-types';
import { BLOCK_KIND_LABEL, clampLevel, cloneNode, nextId, withDirty } from './utils';

export const createBlocksSlice: StateCreator<SessionEditorState, [], [], BlocksSlice> = (set) => ({
  toggleBlockExpanded: (id) =>
    set((s) => ({
      ...s,
      draft: {
        ...s.draft,
        blocks: s.draft.blocks.map((b) => (b.id === id ? { ...b, expanded: !b.expanded } : b)),
      },
    })),

  toggleBlockSelected: (id) =>
    set((s) => ({
      ...s,
      draft: {
        ...s.draft,
        blocks: s.draft.blocks.map((b) => (b.id === id ? { ...b, selected: !b.selected } : b)),
      },
    })),

  toggleAllSelected: (force) =>
    set((s) => {
      const next = force ?? !s.draft.blocks.every((b) => b.selected);
      return {
        ...s,
        draft: {
          ...s.draft,
          blocks: s.draft.blocks.map((b) => ({ ...b, selected: next })),
        },
      };
    }),

  addBlock: (kind) =>
    set((s) =>
      withDirty(s, {
        blocks: [
          ...s.draft.blocks,
          {
            id: nextId(`b-${kind}`),
            kind,
            label: BLOCK_KIND_LABEL[kind],
            nodes: [],
            expanded: true,
            selected: false,
          },
        ],
      }),
    ),

  renameBlock: (id, label) =>
    set((s) =>
      withDirty(s, {
        blocks: s.draft.blocks.map((b) => (b.id === id ? { ...b, label } : b)),
      }),
    ),

  changeBlockKind: (id, kind) =>
    set((s) =>
      withDirty(s, {
        blocks: s.draft.blocks.map((b) => {
          if (b.id !== id) return b;
          const labelEraElPorDefecto = b.label === BLOCK_KIND_LABEL[b.kind];
          return {
            ...b,
            kind,
            label: labelEraElPorDefecto ? BLOCK_KIND_LABEL[kind] : b.label,
          };
        }),
      }),
    ),

  removeBlock: (id) =>
    set((s) => withDirty(s, { blocks: s.draft.blocks.filter((b) => b.id !== id) })),

  moveBlock: (id, dir) =>
    set((s) => {
      const idx = s.draft.blocks.findIndex((b) => b.id === id);
      if (idx === -1) return s;
      const target = idx + dir;
      if (target < 0 || target >= s.draft.blocks.length) return s;
      const blocks: SessionBlock[] = [...s.draft.blocks];
      const tmp = blocks[idx];
      const swap = blocks[target];
      if (!tmp || !swap) return s;
      blocks[idx] = swap;
      blocks[target] = tmp;
      return withDirty(s, { blocks });
    }),

  duplicateBlock: (id) =>
    set((s) => {
      const idx = s.draft.blocks.findIndex((b) => b.id === id);
      if (idx === -1) return s;
      const original = s.draft.blocks[idx];
      if (!original) return s;
      const clone: SessionBlock = {
        ...original,
        id: nextId(`${original.kind}-copy`),
        selected: false,
        nodes: original.nodes?.map(cloneNode),
      };
      const blocks = [...s.draft.blocks];
      blocks.splice(idx + 1, 0, clone);
      return withDirty(s, { blocks });
    }),

  resetBlocks: () => set((s) => withDirty(s, { blocks: [] })),

  updateNodeField: (blockId, nodeId, patch) =>
    set((s) => {
      const patchNodes = (nodes: ReadonlyArray<V6ExerciseNode>): V6ExerciseNode[] =>
        nodes.map((n) => {
          if (n.id === nodeId) return { ...n, ...patch };
          if (n.children && n.children.length > 0) {
            return { ...n, children: patchNodes(n.children) };
          }
          return n;
        });
      return withDirty(s, {
        blocks: s.draft.blocks.map((b) =>
          b.id === blockId && b.nodes ? { ...b, nodes: patchNodes(b.nodes) } : b,
        ),
      });
    }),

  addNode: (blockId, parentNodeId, node) =>
    set((s) => {
      const materialize = (
        n: Omit<V6ExerciseNode, 'id' | 'level'>,
        level: V6ExerciseNode['level'],
      ): V6ExerciseNode => ({
        ...n,
        id: nextId('n'),
        level,
        material: n.material ? [...n.material] : undefined,
        rest: n.rest ? { ...n.rest } : undefined,
        children: n.children?.map((c) => materialize(c, clampLevel(level + 1))),
      });
      const build = (level: V6ExerciseNode['level']): V6ExerciseNode => materialize(node, level);

      if (parentNodeId === null) {
        return withDirty(s, {
          blocks: s.draft.blocks.map((b) =>
            b.id === blockId ? { ...b, nodes: [...(b.nodes ?? []), build(1)] } : b,
          ),
        });
      }

      const insertUnder = (nodes: ReadonlyArray<V6ExerciseNode>, depth: number): V6ExerciseNode[] =>
        nodes.map((n) => {
          if (n.id === parentNodeId) {
            return {
              ...n,
              children: [...(n.children ?? []), build(clampLevel(depth + 1))],
            };
          }
          if (n.children && n.children.length > 0) {
            return { ...n, children: insertUnder(n.children, depth + 1) };
          }
          return n;
        });

      return withDirty(s, {
        blocks: s.draft.blocks.map((b) =>
          b.id === blockId && b.nodes ? { ...b, nodes: insertUnder(b.nodes, 1) } : b,
        ),
      });
    }),

  removeNode: (blockId, nodeId) =>
    set((s) => {
      const removeFrom = (nodes: ReadonlyArray<V6ExerciseNode>): V6ExerciseNode[] =>
        nodes
          .filter((n) => n.id !== nodeId)
          .map((n) => (n.children ? { ...n, children: removeFrom(n.children) } : n));
      return withDirty(s, {
        blocks: s.draft.blocks.map((b) =>
          b.id === blockId && b.nodes ? { ...b, nodes: removeFrom(b.nodes) } : b,
        ),
      });
    }),

  duplicateNode: (blockId, nodeId) =>
    set((s) => {
      const duplicateIn = (nodes: ReadonlyArray<V6ExerciseNode>): V6ExerciseNode[] => {
        const idx = nodes.findIndex((n) => n.id === nodeId);
        if (idx !== -1) {
          const original = nodes[idx];
          if (!original) return [...nodes];
          const clone = cloneNode(original);
          const next = [...nodes];
          next.splice(idx + 1, 0, clone);
          return next;
        }
        return nodes.map((n) => (n.children ? { ...n, children: duplicateIn(n.children) } : n));
      };
      return withDirty(s, {
        blocks: s.draft.blocks.map((b) =>
          b.id === blockId && b.nodes ? { ...b, nodes: duplicateIn(b.nodes) } : b,
        ),
      });
    }),

  moveNode: (blockId, nodeId, dir) =>
    set((s) => {
      const moveIn = (nodes: ReadonlyArray<V6ExerciseNode>): V6ExerciseNode[] => {
        const idx = nodes.findIndex((n) => n.id === nodeId);
        if (idx !== -1) {
          const target = idx + dir;
          if (target < 0 || target >= nodes.length) return [...nodes];
          const next = [...nodes];
          const tmp = next[idx];
          const swap = next[target];
          if (!tmp || !swap) return next;
          next[idx] = swap;
          next[target] = tmp;
          return next;
        }
        return nodes.map((n) => (n.children ? { ...n, children: moveIn(n.children) } : n));
      };
      return withDirty(s, {
        blocks: s.draft.blocks.map((b) =>
          b.id === blockId && b.nodes ? { ...b, nodes: moveIn(b.nodes) } : b,
        ),
      });
    }),

  applyGeneratedBlocks: (blocks) =>
    set((s) =>
      withDirty(s, {
        blocks: blocks.map(
          (b): SessionBlock => ({
            ...b,
            expanded: b.expanded ?? true,
            selected: b.selected ?? false,
          }),
        ),
      }),
    ),
});
