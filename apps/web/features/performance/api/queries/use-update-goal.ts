import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type UpdateGoalRequest, updateGoal } from '../contracts/performance.contract';

export function useUpdateGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateGoalRequest }) => updateGoal(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['performance', 'summary'] });
    },
  });
}
