"use client";

// useValidatePromoMutation — wrap del contract `validatePromoRequest`.
// Usado por PromoToggle para validar cupón/licencia inline al pulsar Aplicar.

import { useMutation } from "@tanstack/react-query";

import {
	type AuthValidatePromoRequest,
	type AuthValidatePromoResponse,
	validatePromoRequest,
} from "../contracts";

export interface UseValidatePromoMutationOptions {
	onSuccess?: (
		data: AuthValidatePromoResponse,
		vars: AuthValidatePromoRequest,
	) => void;
	onError?: (error: unknown) => void;
}

export function useValidatePromoMutation(
	options: UseValidatePromoMutationOptions = {},
) {
	return useMutation<
		AuthValidatePromoResponse,
		unknown,
		AuthValidatePromoRequest
	>({
		mutationFn: (input) => validatePromoRequest(input),
		onSuccess: options.onSuccess,
		onError: options.onError,
	});
}
