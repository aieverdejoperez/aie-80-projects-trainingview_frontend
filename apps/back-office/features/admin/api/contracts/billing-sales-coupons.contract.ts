// BE-REAL: GET/POST/PUT /api/v1/backoffice/billing-sales/coupons[/{id}]
// Fuente: BackofficeApi/Endpoints/BillingSales/CouponEndpoints.cs
// Módulo `billing-sales` confirmado activo en Railway (CSP logs).

import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/billing-sales/coupons';

export const CouponDiscountTypeSchema = z.enum(['Percent', 'Amount']);
export type CouponDiscountType = z.infer<typeof CouponDiscountTypeSchema>;

export const CouponViewSchema = z
  .object({
    id: z.string().uuid(),
    code: z.string(),
    discountType: CouponDiscountTypeSchema,
    discountValue: z.number(),
    startsOn: z.string().nullable(),
    expiresOn: z.string().nullable(),
    maxRedemptions: z.number().int().nullable(),
    redemptionCount: z.number().int(),
    isActive: z.boolean(),
  })
  .strict();
export type CouponView = z.infer<typeof CouponViewSchema>;

export const CreateCouponRequestSchema = z
  .object({
    code: z.string().min(1).max(50),
    discountType: CouponDiscountTypeSchema,
    discountValue: z.number().positive(),
    startsOn: z.string().nullable().optional(),
    expiresOn: z.string().nullable().optional(),
    maxRedemptions: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .strict();
export type CreateCouponRequest = z.infer<typeof CreateCouponRequestSchema>;

export const UpdateCouponRequestSchema = z
  .object({
    code: z.string().min(1).max(50).optional(),
    discountType: CouponDiscountTypeSchema.optional(),
    discountValue: z.number().positive().optional(),
    startsOn: z.string().nullable().optional(),
    expiresOn: z.string().nullable().optional(),
    maxRedemptions: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
export type UpdateCouponRequest = z.infer<typeof UpdateCouponRequestSchema>;

export async function fetchCoupons(): Promise<CouponView[]> {
  const response = await apiClient.get(GROUP, { throwHttpErrors: false }).json();
  return z.array(CouponViewSchema).parse(response);
}

export async function fetchCoupon(id: string): Promise<CouponView> {
  const response = await apiClient.get(`${GROUP}/${id}`, { throwHttpErrors: false }).json();
  return CouponViewSchema.parse(response);
}

export async function createCoupon(input: CreateCouponRequest): Promise<CouponView> {
  const body = CreateCouponRequestSchema.parse(input);
  const response = await apiClient.post(GROUP, { json: body, throwHttpErrors: false }).json();
  return CouponViewSchema.parse(response);
}

export async function updateCoupon(id: string, input: UpdateCouponRequest): Promise<CouponView> {
  const body = UpdateCouponRequestSchema.parse(input);
  const response = await apiClient
    .put(`${GROUP}/${id}`, { json: body, throwHttpErrors: false })
    .json();
  return CouponViewSchema.parse(response);
}
