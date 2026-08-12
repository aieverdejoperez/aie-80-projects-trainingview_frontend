import { apiClient } from "@/lib/api/client";
import {
	GetApiV1UserContractsContractIdResponse,
	GetApiV1UserContractsResponse,
	PostApiV1UserContractsBody,
	PostApiV1UserContractsContractIdRulesBody,
	PostApiV1UserContractsContractIdRulesResponse,
	PostApiV1UserContractsResponse,
} from "@/lib/api/generated/app-api/user-contracts/user-contracts.zod";
import type { z } from "zod";

export type UserContract = z.infer<typeof PostApiV1UserContractsResponse>;
export type CreateUserContractInput = z.infer<
	typeof PostApiV1UserContractsBody
>;
export type AddUserContractRuleInput = z.infer<
	typeof PostApiV1UserContractsContractIdRulesBody
>;

/** GET /api/v1/user-contracts — Obtiene los contratos del usuario. */
export async function getUserContracts(): Promise<UserContract[]> {
	const response = await apiClient.get("user-contracts").json();
	return GetApiV1UserContractsResponse.parse(response);
}

/** POST /api/v1/user-contracts — Crea un nuevo contrato entre usuarios. */
export async function createUserContract(
	input: CreateUserContractInput,
): Promise<UserContract> {
	const body = PostApiV1UserContractsBody.parse(input);
	const response = await apiClient
		.post("user-contracts", { json: body })
		.json();
	return PostApiV1UserContractsResponse.parse(response);
}

/** GET /api/v1/user-contracts/{contractId} — Obtiene el detalle de un contrato. */
export async function getUserContract(
	contractId: string,
): Promise<UserContract> {
	const response = await apiClient.get(`user-contracts/${contractId}`).json();
	return GetApiV1UserContractsContractIdResponse.parse(response);
}

/** POST /api/v1/user-contracts/{contractId}/rules — Añade una regla al contrato. */
export async function addUserContractRule(
	contractId: string,
	input: AddUserContractRuleInput,
): Promise<UserContract> {
	const body = PostApiV1UserContractsContractIdRulesBody.parse(input);
	const response = await apiClient
		.post(`user-contracts/${contractId}/rules`, { json: body })
		.json();
	return PostApiV1UserContractsContractIdRulesResponse.parse(response);
}

/** POST /api/v1/user-contracts/{contractId}/confirm-my-rules — Confirma reglas pendientes. */
export async function confirmMyUserContractRules(
	contractId: string,
): Promise<UserContract> {
	const response = await apiClient
		.post(`user-contracts/${contractId}/confirm-my-rules`)
		.json();
	return GetApiV1UserContractsContractIdResponse.parse(response);
}

/** POST /api/v1/user-contracts/{contractId}/revoke — Revoca un contrato. */
export async function revokeUserContract(
	contractId: string,
): Promise<UserContract> {
	const response = await apiClient
		.post(`user-contracts/${contractId}/revoke`)
		.json();
	return GetApiV1UserContractsContractIdResponse.parse(response);
}

/** POST /api/v1/user-contracts/{contractId}/rules/{ruleId}/revoke — Revoca una regla de un contrato. */
export async function revokeUserContractRule(
	contractId: string,
	ruleId: string,
): Promise<UserContract> {
	const response = await apiClient
		.post(`user-contracts/${contractId}/rules/${ruleId}/revoke`)
		.json();
	return GetApiV1UserContractsContractIdResponse.parse(response);
}
