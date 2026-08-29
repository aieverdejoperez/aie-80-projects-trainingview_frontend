import type { StateCreator } from 'zustand';
import type { ChatMessage } from '../session-editor-types';
import type { ChatSlice, SessionEditorState } from './store-types';
import { nowHHmm } from './utils';

export const createChatSlice: StateCreator<SessionEditorState, [], [], ChatSlice> = (set) => ({
  sendUserMessage: (text) =>
    set((s) => {
      const msg: ChatMessage = {
        id: `u-${Date.now()}`,
        author: 'user',
        text,
        time: nowHHmm(),
      };
      const thinking: ChatMessage = {
        id: `s-${Date.now()}-thinking`,
        author: 'siku',
        text: 'Procesando tu solicitud…',
        time: nowHHmm(),
        status: 'thinking',
      };
      return {
        ...s,
        draft: {
          ...s.draft,
          chat: [...s.draft.chat, msg, thinking],
          dirty: true,
        },
      };
    }),

  receiveSikuMessage: (text) =>
    set((s) => {
      const filtered = s.draft.chat.filter((m) => m.status !== 'thinking');
      const msg: ChatMessage = {
        id: `s-${Date.now()}`,
        author: 'siku',
        text,
        time: nowHHmm(),
      };
      return {
        ...s,
        draft: { ...s.draft, chat: [...filtered, msg], dirty: true },
      };
    }),
});
