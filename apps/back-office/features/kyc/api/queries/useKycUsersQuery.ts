import { useQuery } from '@tanstack/react-query';
import { getApiBaseUrl } from '@/shared/api-client/api-config';
import { kycUsersListSchema, KycUserCatalog } from '../contracts/kyc-users.contract';
import { fetchJson } from '@/shared/api-client/fetch-json';

export function useKycUsersQuery() {
  return useQuery<KycUserCatalog[]>({
    queryKey: ['kyc-users'],
    queryFn: async () => {
      const result = await fetchJson(\\/api/v1/backoffice/users\);
      return kycUsersListSchema.parse(result);
    },
  });
}
