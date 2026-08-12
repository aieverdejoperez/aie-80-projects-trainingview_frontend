import { fetchDistributors } from '@/features/kyc/api/contracts/kyc-distributors.contract';
import { useQuery } from '@tanstack/react-query';

export const KYC_DISTRIBUTORS_QUERY_KEY = ['kyc', 'distributors'];

export function useDistributorsQuery() {
  return useQuery({
    queryKey: KYC_DISTRIBUTORS_QUERY_KEY,
    queryFn: () => fetchDistributors(),
  });
}
