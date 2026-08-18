import {
  inviteAllDistributorUsers,
  inviteSingleUser,
} from '@/features/kyc/api/contracts/kyc-distributors.contract';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KYC_DISTRIBUTOR_USERS_QUERY_KEY } from '../queries/useDistributorUsersQuery';

export function useInviteUsersMutation(distributorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => inviteAllDistributorUsers(distributorId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: KYC_DISTRIBUTOR_USERS_QUERY_KEY(distributorId),
      });
    },
  });
}

export function useInviteSingleUserMutation(distributorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => inviteSingleUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: KYC_DISTRIBUTOR_USERS_QUERY_KEY(distributorId),
      });
    },
  });
}
