// social-training/challenges — TanStack Query hooks (barrel).
export {
  useCreateChallengeMutation,
  useJoinChallengeMutation,
  useTrainingChallengesQuery,
} from './use-challenges';
export type { UseJoinChallengeMutationOptions } from './use-challenges';
export {
  CLAVE_LIGA,
  CLAVE_PATROCINADOS,
  useJoinSponsoredMutation,
  useLeaveLeagueMutation,
  useMyLeagueQuery,
  useSponsoredChallengesQuery,
} from './use-league';
