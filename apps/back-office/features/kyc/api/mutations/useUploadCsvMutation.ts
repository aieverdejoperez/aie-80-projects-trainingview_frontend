import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadDistributorCsv } from "@/features/admin/api/contracts/kyc-distributors.contract";
import { KYC_DISTRIBUTOR_USERS_QUERY_KEY } from "../queries/useDistributorUsersQuery";

export function useUploadCsvMutation(distributorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadDistributorCsv(distributorId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KYC_DISTRIBUTOR_USERS_QUERY_KEY(distributorId) });
    },
  });
}
