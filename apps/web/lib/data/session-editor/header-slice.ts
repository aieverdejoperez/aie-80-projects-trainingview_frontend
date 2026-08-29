import { parseSession, renderSession, validateSession } from '@tv/notation';
import type { StateCreator } from 'zustand';
import type { SessionDraft } from '../session-editor-types';
import { bridgeNotationToV6, bridgeV6ToNotation } from '../session-notation-bridge';
import type { HeaderSlice, SessionEditorState } from './store-types';
import { withDirty } from './utils';

export const createHeaderSlice: StateCreator<SessionEditorState, [], [], HeaderSlice> = (set) => ({
  applyNotationText: () =>
    set((s) => {
      if (s.draft.rawText && s.draft.rawText.trim() !== '') {
        try {
          const parsed = parseSession(s.draft.rawText);
          const blocks = bridgeNotationToV6(parsed);
          const issues = validateSession(parsed);
          return {
            draft: {
              ...s.draft,
              blocks,
              validationIssues: issues,
              dirty: true,
            },
          };
        } catch (e) {
          console.error('Error parsing notation:', e);
        }
      }
      return { draft: { ...s.draft, validationIssues: [] } };
    }),
  syncTextFromBlocks: () =>
    set((s) => {
      try {
        const ast = bridgeV6ToNotation(s.draft.blocks);
        const text = renderSession(ast);
        return { draft: { ...s.draft, rawText: text, dirty: true } };
      } catch (e) {
        console.error('Error generating text:', e);
        return {};
      }
    }),

  setAthlete: (athleteId) => set((s) => withDirty(s, { athleteId })),
  setSeason: (seasonId) => set((s) => withDirty(s, { seasonId })),
  setDate: (date) => set((s) => withDirty(s, { date })),
  setTime: (time) => set((s) => withDirty(s, { time })),

  setSport: (sportId) =>
    set((s) =>
      withDirty(s, {
        sportId: sportId as SessionDraft['sportId'],
        specificSportId: undefined,
      }),
    ),
  setSpecificSport: (specificSportId) => set((s) => withDirty(s, { specificSportId })),
  setIntensityProfile: (intensityProfileId) => set((s) => withDirty(s, { intensityProfileId })),
  setMaterialProfile: (materialProfileId) => set((s) => withDirty(s, { materialProfileId })),
  setRawText: (rawText) => set((s) => withDirty(s, { rawText })),
});
