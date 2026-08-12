// messaging — TanStack Query hooks (barrel).
export { messagingKeys } from './query-keys';
export {
  LIVE_POLL_MS,
  currentUserIdOf,
  flattenMessages,
  markMessagesReadInCache,
  peerTypingLabelOf,
  upsertMessageInCache,
  useMarkThreadReadMutation,
  useOpenThreadMutation,
  useSendMessageMutation,
  useSetThreadMutedMutation,
  useThreadMessagesQuery,
  useThreadsQuery,
  useTypingMutation,
  useUploadAttachmentMutation,
} from './use-messaging';
export { useMessagingLiveSync } from './use-messaging-stream';
export type { MessagingLiveSync } from './use-messaging-stream';
