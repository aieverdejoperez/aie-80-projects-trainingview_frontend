// API contract: Events + Tokens + Marketplace admin (R025.C18 + R025.C19 EJ-15).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Events ─────────────────────────────────────────────────────

export const EventSportSchema = z.enum([
  'running',
  'cycling',
  'swimming',
  'triathlon',
  'trail',
  'mountain',
  'cross_training',
  'other',
]);
export type EventSport = z.infer<typeof EventSportSchema>;

export const EventReviewStatusSchema = z.enum([
  'pending_review',
  'approved',
  'rejected',
  'live',
  'completed',
  'cancelled',
]);

export const EventCardSchema = z.object({
  id: z.string(),
  name: z.string(),
  sport: EventSportSchema,
  /** Riesgo según tipo deporte (alto/medio/bajo). */
  riskLevel: z.enum(['low', 'medium', 'high']),
  organizerId: z.string().uuid(),
  organizerName: z.string(),
  organizerKycStatus: z.enum(['verified', 'pending', 'failed']),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  location: z.object({
    city: z.string(),
    country: z.string(),
    venueType: z.enum(['indoor', 'outdoor', 'mixed']),
  }),
  capacity: z.number().int().nonnegative(),
  registrationsCount: z.number().int().nonnegative(),
  ticketPriceEur: z.number().nonnegative(),
  expectedRevenueEur: z.number().nonnegative(),
  refundPolicy: z.enum(['flexible', 'standard', 'strict', 'none']),
  hasInsurance: z.boolean(),
  /** Permits/certificados subidos (URLs). */
  documentsCount: z.number().int().nonnegative(),
  status: EventReviewStatusSchema,
  submittedAt: z.string().datetime(),
  ageMs: z.number().int().nonnegative(),
});
export type EventCard = z.infer<typeof EventCardSchema>;

export const EventsAdminSchema = z.object({
  events: z.array(EventCardSchema),
  metrics: z.object({
    pendingReview: z.number().int().nonnegative(),
    liveCount: z.number().int().nonnegative(),
    totalRegistrations30d: z.number().int().nonnegative(),
    totalGmvEur30d: z.number().nonnegative(),
  }),
});
export type EventsAdmin = z.infer<typeof EventsAdminSchema>;

export async function fetchEventsAdmin(): Promise<EventsAdmin> {
  const response = await apiClient.get('backoffice/events', { throwHttpErrors: false }).json();
  return EventsAdminSchema.parse(response);
}

export async function postEventDecide(
  id: string,
  decision: 'approve' | 'reject',
  reason: string,
): Promise<void> {
  await apiClient.post(`backoffice/events/${id}/decide`, {
    json: { decision, reason },
    throwHttpErrors: false,
  });
}

// ─── Tokens $HST ────────────────────────────────────────────────

export const TokenHolderSchema = z.object({
  rank: z.number().int().positive(),
  walletAddress: z.string(),
  ownerEmail: z.string().email().nullable(),
  balance: z.number().nonnegative(),
  /** % del supply total. */
  percentOfSupply: z.number().min(0).max(100),
  lastActivityAt: z.string().datetime(),
});

export const TokenTxSchema = z.object({
  id: z.string(),
  hash: z.string(),
  type: z.enum(['mint', 'burn', 'transfer', 'reward']),
  fromAddress: z.string().nullable(),
  toAddress: z.string(),
  amount: z.number().nonnegative(),
  blockNumber: z.number().int().positive(),
  timestamp: z.string().datetime(),
  blockchainExplorerUrl: z.string().url(),
});

export const TokensAdminSchema = z.object({
  supply: z.object({
    totalSupply: z.number().nonnegative(),
    circulatingSupply: z.number().nonnegative(),
    burned: z.number().nonnegative(),
    /** Reservas tesorería. */
    treasury: z.number().nonnegative(),
  }),
  /** Top 100 holders. */
  topHolders: z.array(TokenHolderSchema),
  /** Últimas N transactions. */
  recentTransactions: z.array(TokenTxSchema),
  /** Pending mints requiring 2nd super_admin approval. */
  pendingMintRequests: z.array(
    z.object({
      id: z.string(),
      requestedBy: z.string(),
      amount: z.number().nonnegative(),
      reason: z.string(),
      requestedAt: z.string().datetime(),
      approvals: z.array(z.string()),
    }),
  ),
});
export type TokensAdmin = z.infer<typeof TokensAdminSchema>;

export async function fetchTokensAdmin(): Promise<TokensAdmin> {
  const response = await apiClient.get('backoffice/tokens', { throwHttpErrors: false }).json();
  return TokensAdminSchema.parse(response);
}

export async function postMintApprove(id: string, reason: string): Promise<void> {
  await apiClient.post(`backoffice/tokens/mint/${id}/approve`, {
    json: { reason },
    throwHttpErrors: false,
  });
}

// ─── Marketplace ────────────────────────────────────────────────

export const MarketplaceCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  /** Comisión platform en %. */
  commissionPct: z.number().min(0).max(50),
  productCount: z.number().int().nonnegative(),
  active: z.boolean(),
});

export const MarketplaceProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  sellerId: z.string().uuid(),
  sellerName: z.string(),
  categorySlug: z.string(),
  priceEur: z.number().nonnegative(),
  description: z.string(),
  imagesCount: z.number().int().nonnegative(),
  status: z.enum(['pending_review', 'approved', 'rejected', 'live', 'paused']),
  submittedAt: z.string().datetime(),
  /** Disputas abiertas relacionadas. */
  openDisputes: z.number().int().nonnegative(),
});

export const MarketplaceAdminSchema = z.object({
  categories: z.array(MarketplaceCategorySchema),
  pendingProducts: z.array(MarketplaceProductSchema),
  metrics: z.object({
    pendingReview: z.number().int().nonnegative(),
    liveProducts: z.number().int().nonnegative(),
    sellersActive: z.number().int().nonnegative(),
    gmvEur30d: z.number().nonnegative(),
  }),
});
export type MarketplaceAdmin = z.infer<typeof MarketplaceAdminSchema>;
export type MarketplaceProduct = z.infer<typeof MarketplaceProductSchema>;

export async function fetchMarketplaceAdmin(): Promise<MarketplaceAdmin> {
  const response = await apiClient.get('backoffice/marketplace', { throwHttpErrors: false }).json();
  return MarketplaceAdminSchema.parse(response);
}

export async function postProductDecide(
  id: string,
  decision: 'approve' | 'reject',
  reason: string,
): Promise<void> {
  await apiClient.post(`backoffice/marketplace/products/${id}/decide`, {
    json: { decision, reason },
    throwHttpErrors: false,
  });
}
