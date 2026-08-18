import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  applyPlanningTemplate,
  createPlanningTemplate,
  getPlanningTemplates,
} from '../contracts/planning-templates.contract';
export const PLANNING_TEMPLATES_KEY = ['planning', 'templates'] as const;
export function usePlanningTemplatesQuery() {
  return useQuery({
    queryKey: PLANNING_TEMPLATES_KEY,
    queryFn: getPlanningTemplates,
  });
}
export function useCreatePlanningTemplateMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ planificationId, name }: { planificationId: string; name: string }) =>
      createPlanningTemplate(planificationId, name),
    onSuccess: () => client.invalidateQueries({ queryKey: PLANNING_TEMPLATES_KEY }),
  });
}
export function useApplyPlanningTemplateMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      seasonId,
      startDate,
      name,
    }: {
      templateId: string;
      seasonId: string;
      startDate: string;
      name?: string;
    }) => applyPlanningTemplate(templateId, seasonId, startDate, name),
    onSuccess: () => {
      // Invalidate the entire planning cache because applying a template touches
      // macrocycles, mesocycles, sessions, scheduled activities and calendar views.
      void client.invalidateQueries({ queryKey: ['planning'] });
    },
  });
}
