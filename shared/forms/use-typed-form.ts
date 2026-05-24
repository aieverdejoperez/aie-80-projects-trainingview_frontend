// useTypedForm — the only sanctioned entry point to react-hook-form.
//
// One hook, one shape, every form. Returns a typed `register`, `handleSubmit`,
// `formState`, and a wrapped `onSubmit` that emits the form's declared
// `eventId` automatically. ESLint (PR #6) blocks direct `useForm` outside this
// file.
//
// Usage:
//   const { register, handleSubmit, formState } = useTypedForm({
//     schema: LoginSchema,
//     eventId: 'auth.login.submit',
//     defaultValues: { email: '', password: '' },
//     onSubmit: async (values) => { ... },
//   })

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type DefaultValues, type FieldValues, type UseFormReturn, useForm } from 'react-hook-form';
import type { z } from 'zod';

import { type EventId, useTrack } from '@/shared/analytics';

interface UseTypedFormConfig<TSchema extends z.ZodTypeAny> {
  schema: TSchema;
  eventId: EventId;
  defaultValues: DefaultValues<z.infer<TSchema>>;
  /** Submission handler. Receives parsed + validated values. */
  onSubmit: (values: z.infer<TSchema>) => Promise<void> | void;
  /** Extra props merged into the emitted event when submit runs. */
  eventProps?: Record<string, unknown>;
  /** Validate on blur instead of submit-only. Default: submit. */
  mode?: 'onChange' | 'onBlur' | 'onSubmit' | 'onTouched' | 'all';
}

export interface TypedFormReturn<TSchema extends z.ZodTypeAny>
  extends UseFormReturn<z.infer<TSchema>> {
  /** Pre-wired submit handler. Pass directly to <form onSubmit>. */
  submit: (e?: React.BaseSyntheticEvent) => Promise<void>;
}

export function useTypedForm<TSchema extends z.ZodTypeAny>({
  schema,
  eventId,
  defaultValues,
  onSubmit,
  eventProps,
  mode = 'onSubmit',
}: UseTypedFormConfig<TSchema>): TypedFormReturn<TSchema> {
  type Values = z.infer<TSchema> & FieldValues;
  const track = useTrack();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues,
    mode,
  });

  const submit = form.handleSubmit(async (values) => {
    track(eventId, eventProps);
    await onSubmit(values);
  });

  return Object.assign(form, { submit }) as TypedFormReturn<TSchema>;
}
