import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type LibrarySession,
  type SaveLibrarySessionRequest,
  saveLibrarySession,
} from '../contracts/library.contract';

export function useSaveLibrarySession() {
  const queryClient = useQueryClient();

  return useMutation<LibrarySession, Error, SaveLibrarySessionRequest>({
    mutationFn: (request) => saveLibrarySession(request),
    onSuccess: () => {
      // Invalidar las queries de la biblioteca para refrescar el listado
      queryClient.invalidateQueries({
        queryKey: ['planning', 'library'],
      });
    },
  });
}
