import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type CreateGoalRequest, createGoal } from '../contracts/performance.contract';

export function useCreateGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateGoalRequest) => createGoal(data),
    onSuccess: () => {
      // Invalida el resumen para refrescar la lista de objetivos
      queryClient.invalidateQueries({ queryKey: ['performance', 'summary'] });
    },
  });
}
