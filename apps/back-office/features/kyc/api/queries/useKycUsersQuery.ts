import { useQuery } from '@tanstack/react-query';
import { type KycUserCatalog, fetchKycUsers } from '../contracts/kyc-users.contract';

export function useKycUsersQuery() {
  return useQuery<KycUserCatalog[]>({
    queryKey: ['kyc-users'],
    queryFn: fetchKycUsers,
  });
}
