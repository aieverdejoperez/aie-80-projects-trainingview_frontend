'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type AthleteExerciseIntensityValue,
  type AthleteIntensityZone,
  addAthleteDiscipline,
  getAthleteProfile,
  keepAthleteDisciplineAsCustom,
  removeAthleteDiscipline,
  replaceAthleteExerciseConfiguration,
  replaceAthleteIntensityZones,
  updateAthleteDisciplineFromSystem,
} from './athlete-profile.contract';

export const ATHLETE_PROFILE_QUERY_KEY = ['users', 'me', 'athlete-profile'] as const;

export function useAthleteProfileQuery() {
  return useQuery({
    queryKey: ATHLETE_PROFILE_QUERY_KEY,
    queryFn: getAthleteProfile,
    staleTime: 60 * 1000,
  });
}

export function useAthleteProfileMutations() {
  const queryClient = useQueryClient();
  const updateCache = (profile: Awaited<ReturnType<typeof getAthleteProfile>>) => {
    queryClient.setQueryData(ATHLETE_PROFILE_QUERY_KEY, profile);
  };

  const add = useMutation({
    mutationFn: addAthleteDiscipline,
    onSuccess: updateCache,
  });
  const remove = useMutation({
    mutationFn: removeAthleteDiscipline,
    onSuccess: updateCache,
  });
  const replaceZones = useMutation({
    mutationFn: ({
      athleteDisciplineId,
      zones,
    }: {
      athleteDisciplineId: string;
      zones: AthleteIntensityZone[];
    }) => replaceAthleteIntensityZones(athleteDisciplineId, zones),
    onSuccess: updateCache,
  });
  const updateFromSystem = useMutation({
    mutationFn: updateAthleteDisciplineFromSystem,
    onSuccess: updateCache,
  });
  const keepAsCustom = useMutation({
    mutationFn: keepAthleteDisciplineAsCustom,
    onSuccess: updateCache,
  });

  const replaceExerciseConfiguration = useMutation({
    mutationFn: ({
      athleteDisciplineId,
      exerciseId,
      exerciseVariantId,
      values,
    }: {
      athleteDisciplineId: string;
      exerciseId: string;
      exerciseVariantId?: string | null;
      values: AthleteExerciseIntensityValue[];
    }) =>
      replaceAthleteExerciseConfiguration(athleteDisciplineId, {
        exerciseId,
        exerciseVariantId,
        values,
      }),
    onSuccess: updateCache,
  });

  return {
    add,
    remove,
    replaceZones,
    updateFromSystem,
    keepAsCustom,
    replaceExerciseConfiguration,
  };
}
