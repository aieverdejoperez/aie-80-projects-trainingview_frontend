import { useQuery } from "@tanstack/react-query";
import { fetchDistributors } from "@/features/admin/api/contracts/kyc-distributors.contract";

export const KYC_DISTRIBUTORS_QUERY_KEY = ["kyc", "distributors"];

export function useDistributorsQuery() {
  return useQuery({
    queryKey: KYC_DISTRIBUTORS_QUERY_KEY,
    queryFn: () => fetchDistributors(),
  });
}
