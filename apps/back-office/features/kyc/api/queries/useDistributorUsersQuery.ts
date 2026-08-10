import { useQuery } from "@tanstack/react-query";
import { fetchDistributorUsers } from "@/features/admin/api/contracts/kyc-distributors.contract";

export const KYC_DISTRIBUTOR_USERS_QUERY_KEY = (id: string) => ["kyc", "distributors", id, "users"];

export function useDistributorUsersQuery(id: string) {
  return useQuery({
    queryKey: KYC_DISTRIBUTOR_USERS_QUERY_KEY(id),
    queryFn: () => fetchDistributorUsers(id),
    enabled: !!id,
  });
}
