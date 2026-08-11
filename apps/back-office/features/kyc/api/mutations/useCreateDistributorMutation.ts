import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createDistributor } from "@/features/admin/api/contracts/kyc-distributors.contract";
import { KYC_DISTRIBUTORS_QUERY_KEY } from "../queries/useDistributorsQuery";

export function useCreateDistributorMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDistributor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KYC_DISTRIBUTORS_QUERY_KEY });
    },
  });
}
