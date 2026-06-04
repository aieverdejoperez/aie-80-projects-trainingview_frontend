'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type MarketplaceAdmin,
  type TokensAdmin,
  fetchMarketplaceAdmin,
  fetchTokensAdmin,
  postMintApprove,
  postProductDecide,
} from '@/features/admin/api/contracts/events-tokens.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C19-tokens-marketplace — Tokens $HST (super_admin) + Marketplace approval queue.

type Tab = 'tokens' | 'marketplace';

export default function AdminTokensMarketplacePage() {
  useRequirePermission('tokens.read');
  const [tab, setTab] = useState<Tab>('tokens');
  const [tokensData, setTokensData] = useState<TokensAdmin | null>(null);
  const [marketData, setMarketData] = useState<MarketplaceAdmin | null>(null);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    try {
      const [t, m] = await Promise.all([fetchTokensAdmin(), fetchMarketplaceAdmin()]);
      setTokensData(t);
      setMarketData(m);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  if (loading || !tokensData || !marketData) {
    return (
      <AdminShell pageTitle="Tokens · Marketplace" crumb="R025 · C19">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Tokens · Marketplace" crumb="R025 · C19">
      <div className="flex flex-col gap-4">
        {/* Tabs */}
        <div
          className="flex items-center gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
          role="tablist"
          data-component-id="CMP-R025.C19-Tabs"
        >
          {(['tokens', 'marketplace'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-colors',
                tab === t
                  ? 'bg-[color:var(--color-primary)]'
                  : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
              )}
              style={tab === t ? { color: 'rgb(255 255 255)' } : undefined}
              data-component-id={`CMP-R025.C19-Tab-${t}`}
            >
              {t === 'tokens'
                ? `$HST tokens (${tokensData.pendingMintRequests.length} mints pdtes.)`
                : `Marketplace (${marketData.metrics.pendingReview} pdtes.)`}
            </button>
          ))}
        </div>

        {tab === 'tokens' && <TokensSection data={tokensData} onReload={reload} />}
        {tab === 'marketplace' && <MarketplaceSection data={marketData} onReload={reload} />}
      </div>
    </AdminShell>
  );
}

// ─── Tokens section ─────────────────────────────────────────────

function TokensSection({ data, onReload }: { data: TokensAdmin; onReload: () => Promise<void> }) {
  const [searchHash, setSearchHash] = useState('');
  const filteredTx = useMemo(() => {
    if (!searchHash.trim()) return data.recentTransactions;
    return data.recentTransactions.filter(
      (t) =>
        t.hash.toLowerCase().includes(searchHash.toLowerCase()) ||
        t.fromAddress?.toLowerCase().includes(searchHash.toLowerCase()) ||
        t.toAddress.toLowerCase().includes(searchHash.toLowerCase()),
    );
  }, [data.recentTransactions, searchHash]);

  async function handleApproveMint(id: string, amount: number) {
    await postMintApprove(id, `Mint approval ${amount.toLocaleString('en-US')} $HST`);
    await emitAudit({
      action: 'admin.tokens.mint_approve',
      entity: { type: 'mint_request', id },
      severity: 'CRITICAL',
      reason: `Mint ${amount.toLocaleString('en-US')} $HST aprobado (segundo super_admin)`,
    });
    void onReload();
  }

  return (
    <>
      {/* Supply metrics */}
      <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C19-TokensSupply">
        <Metric label="Total supply" value={`${(data.supply.totalSupply / 1e6).toFixed(0)}M`} />
        <Metric
          label="Circulating"
          value={`${(data.supply.circulatingSupply / 1e6).toFixed(1)}M`}
        />
        <Metric label="Burned" value={`${(data.supply.burned / 1e6).toFixed(2)}M`} />
        <Metric label="Treasury" value={`${(data.supply.treasury / 1e6).toFixed(0)}M`} />
      </div>

      {/* Pending mints (super_admin only · 2-of-2 approval) */}
      {data.pendingMintRequests.length > 0 && (
        <section
          className="rounded-xl border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C19-PendingMints"
        >
          <header className="border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Pending mints · super_admin only · doble aprobación
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Cada mint requiere 2 super_admin distintos. Audit log severity CRITICAL.
            </p>
          </header>
          <ul>
            {data.pendingMintRequests.map((m) => {
              const fullyApproved = m.approvals.length >= 2;
              return (
                <li
                  key={m.id}
                  className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 last:border-b-0"
                  data-component-id={`CMP-R025.C19-MintItem-${m.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                        {m.id}
                      </code>
                      <span className="font-[family-name:var(--font-display)] text-[15px] font-bold tracking-[-0.015em] text-[color:var(--color-primary-deep)] tabular-nums">
                        {m.amount.toLocaleString('en-US')} $HST
                      </span>
                      <span
                        className="rounded-sm bg-[color:var(--color-primary-deep)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                        style={{ color: 'rgb(255 255 255)' }}
                      >
                        2-OF-2
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[color:var(--color-text-muted)]">
                      Requested by {m.requestedBy.split('@')[0]} ·{' '}
                      {new Date(m.requestedAt).toLocaleString('es-ES')}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text)]">
                      Razón: {m.reason}
                    </p>
                    <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                      Approvals: {m.approvals.length}/2 ·{' '}
                      {m.approvals.map((a) => a.split('@')[0]).join(', ') || 'ninguna'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={fullyApproved}
                    onClick={() => void handleApproveMint(m.id, m.amount)}
                    className="shrink-0 rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-40"
                    style={{ color: 'rgb(255 255 255)' }}
                    data-component-id={`CMP-R025.C19-MintApproveBtn-${m.id}`}
                  >
                    {fullyApproved ? 'Ready to mint' : 'Aprobar (2nd)'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-[1fr_1fr] gap-4">
        {/* Top holders */}
        <section
          className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C19-TopHolders"
        >
          <header className="border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Top holders
            </h3>
          </header>
          <ul>
            {data.topHolders.map((h) => (
              <li
                key={h.walletAddress}
                className="grid grid-cols-[28px_1fr_auto] items-center gap-2 border-b border-[color:var(--color-border-soft)] px-3 py-2 last:border-b-0"
                data-component-id={`CMP-R025.C19-Holder-${h.rank}`}
              >
                <span className="font-mono text-[11px] font-bold tabular-nums text-[color:var(--color-text-muted)]">
                  #{h.rank}
                </span>
                <div className="min-w-0">
                  <code className="block truncate font-mono text-[10.5px] text-[color:var(--color-text)]">
                    {h.walletAddress}
                  </code>
                  {h.ownerEmail && (
                    <span className="font-mono text-[9.5px] text-[color:var(--color-text-muted)]">
                      {h.ownerEmail}
                    </span>
                  )}
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[11.5px] font-semibold">{(h.balance / 1e6).toFixed(2)}M</div>
                  <div className="text-[9.5px] text-[color:var(--color-text-muted)]">
                    {h.percentOfSupply.toFixed(2)}%
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Recent tx */}
        <section
          className="flex flex-col rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C19-Transactions"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Recent transactions
            </h3>
            <input
              type="search"
              value={searchHash}
              onChange={(e) => setSearchHash(e.target.value)}
              placeholder="Search hash/address…"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-R025.C19-TxSearch"
            />
          </header>
          <ul>
            {filteredTx.map((t) => (
              <li
                key={t.id}
                className="border-b border-[color:var(--color-border-soft)] px-3 py-2 last:border-b-0"
                data-component-id={`CMP-R025.C19-Tx-${t.id}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                    style={{
                      background:
                        t.type === 'burn'
                          ? 'var(--color-primary-deep)'
                          : t.type === 'mint'
                            ? 'var(--color-primary)'
                            : t.type === 'reward'
                              ? 'var(--color-accent)'
                              : 'var(--color-text-muted)',
                      color: 'rgb(255 255 255)',
                    }}
                  >
                    {t.type}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                    {t.amount.toLocaleString('en-US')}
                  </span>
                  <span className="ml-auto font-mono text-[9.5px] text-[color:var(--color-text-muted)]">
                    block #{t.blockNumber.toLocaleString('en-US')}
                  </span>
                </div>
                <code className="mt-0.5 block truncate font-mono text-[10px] text-[color:var(--color-text-muted)]">
                  {t.hash}
                </code>
                <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] text-[color:var(--color-text-faint)]">
                  <span className="truncate">
                    {t.fromAddress ? `${t.fromAddress.slice(0, 12)}…` : '—'} →{' '}
                    {t.toAddress.slice(0, 12)}…
                  </span>
                  <a
                    href={t.blockchainExplorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[color:var(--color-primary)] hover:underline"
                  >
                    explorer ↗
                  </a>
                </div>
              </li>
            ))}
            {filteredTx.length === 0 && (
              <li className="px-3 py-6 text-center font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                Sin tx coincidentes
              </li>
            )}
          </ul>
        </section>
      </div>
    </>
  );
}

// ─── Marketplace section ────────────────────────────────────────

function MarketplaceSection({
  data,
  onReload,
}: {
  data: MarketplaceAdmin;
  onReload: () => Promise<void>;
}) {
  const visibleProducts = useMemo(
    () => data.pendingProducts.filter((p) => p.status === 'pending_review'),
    [data.pendingProducts],
  );
  const [selectedId, setSelectedId] = useState<string | null>(visibleProducts[0]?.id ?? null);
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');

  const selected = visibleProducts.find((p) => p.id === selectedId) ?? null;

  async function handleDecide() {
    if (!selected || !decision || reason.trim().length < 20) return;
    await postProductDecide(selected.id, decision, reason.trim());
    await emitAudit({
      action: `admin.marketplace.${decision}`,
      entity: { type: 'marketplace_product', id: selected.id },
      severity: decision === 'reject' ? 'WARN' : 'INFO',
      reason: `Product "${selected.name}" ${decision}: ${reason.trim()}`,
    });
    setDecision(null);
    setReason('');
    void onReload();
  }

  return (
    <>
      {/* Métricas */}
      <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C19-MarketMetrics">
        <Metric label="Pending review" value={`${data.metrics.pendingReview}`} />
        <Metric label="Live products" value={`${data.metrics.liveProducts}`} />
        <Metric label="Active sellers" value={`${data.metrics.sellersActive}`} />
        <Metric label="GMV 30d" value={`€${data.metrics.gmvEur30d.toLocaleString('es-ES')}`} />
      </div>

      {/* Categorías */}
      <section
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
        data-component-id="CMP-R025.C19-Categories"
      >
        <header className="border-b border-[color:var(--color-border-soft)] px-4 py-3">
          <h3 className="font-[family-name:var(--font-display)] text-[14px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            Categorías · comisiones
          </h3>
        </header>
        <ul>
          {data.categories.map((c) => (
            <li
              key={c.id}
              className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-2 last:border-b-0"
              data-component-id={`CMP-R025.C19-Category-${c.id}`}
            >
              <div>
                <div className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
                  {c.name}
                </div>
                <code className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                  /{c.slug}
                </code>
              </div>
              <span className="font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                {c.productCount} productos
              </span>
              <span className="font-mono text-[11px] font-bold tabular-nums text-[color:var(--color-primary)]">
                {c.commissionPct}%
              </span>
              <span
                className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                style={{
                  background: c.active ? 'var(--color-accent)' : 'var(--color-text-muted)',
                  color: 'rgb(255 255 255)',
                }}
              >
                {c.active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Approval queue */}
      <div className="grid grid-cols-[400px_1fr] gap-4">
        <ul
          className="flex flex-col gap-1 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C19-ProductQueue"
        >
          <li className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            {visibleProducts.length} pending review
          </li>
          {visibleProducts.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(p.id);
                  setDecision(null);
                  setReason('');
                }}
                className={cn(
                  'flex w-full flex-col gap-0.5 rounded-md border px-2.5 py-2 text-left transition-colors',
                  selectedId === p.id
                    ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                    : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                )}
                data-component-id={`CMP-R025.C19-ProductItem-${p.id}`}
              >
                <div className="flex items-center gap-1.5">
                  <code className="font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                    {p.categorySlug}
                  </code>
                  <span className="font-[family-name:var(--font-display)] text-[12.5px] font-bold text-[color:var(--color-text-strong)]">
                    €{p.priceEur}
                  </span>
                  {p.openDisputes > 0 && (
                    <span
                      className="rounded-sm bg-[color:var(--color-primary-deep)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                      style={{ color: 'rgb(255 255 255)' }}
                    >
                      ⚠ {p.openDisputes} dispute
                    </span>
                  )}
                </div>
                <div className="text-[12px] font-semibold leading-tight text-[color:var(--color-text)]">
                  {p.name}
                </div>
                <div className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                  {p.sellerName} · {p.imagesCount} imágenes
                </div>
              </button>
            </li>
          ))}
        </ul>

        <div
          className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C19-ProductDetail"
        >
          {selected ? (
            <>
              <header>
                <code className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                  {selected.id} · {selected.categorySlug}
                </code>
                <h3 className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  {selected.name}
                </h3>
                <p className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {selected.sellerName} · €{selected.priceEur} · {selected.imagesCount} imágenes
                </p>
              </header>
              <p className="rounded-md bg-[color:var(--color-surface-muted)] p-3 text-[12.5px] leading-relaxed text-[color:var(--color-text)]">
                {selected.description}
              </p>

              {selected.openDisputes > 0 && (
                <div
                  className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)] p-3 text-[11.5px] text-[color:var(--color-primary-deep)]"
                  role="alert"
                >
                  <strong className="font-mono text-[10px] uppercase tracking-[0.12em]">
                    ⚠ {selected.openDisputes} dispute{selected.openDisputes > 1 ? 's' : ''}{' '}
                    pendientes
                  </strong>
                  <p className="mt-1">
                    Existen disputas abiertas relacionadas con este vendedor. Revisar en{' '}
                    <a className="underline" href={ADMIN_ROUTES.disputes()}>
                      /admin/disputes
                    </a>{' '}
                    antes de aprobar.
                  </p>
                </div>
              )}

              {decision ? (
                <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_4%,transparent)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                      Motivo decisión <strong>{decision}</strong> (≥20 chars)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDecision(null);
                        setReason('');
                      }}
                      className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
                      data-component-id="CMP-R025.C19-CancelProductDecideBtn"
                    >
                      Cancelar
                    </button>
                  </div>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="min-h-[80px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
                    placeholder="Producto cumple política · imágenes nítidas · descripción suficiente · vendedor con histórico ok…"
                    data-component-id="CMP-R025.C19-ProductReasonInput"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => void handleDecide()}
                    disabled={reason.trim().length < 20}
                    className="self-end rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
                    style={{ color: 'rgb(255 255 255)' }}
                    data-component-id="CMP-R025.C19-ConfirmProductDecideBtn"
                  >
                    Confirmar {decision}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2" data-component-id="CMP-R025.C19-ProductActions">
                  <button
                    type="button"
                    onClick={() => setDecision('reject')}
                    className="flex-1 rounded-md border border-[color:var(--color-primary-deep)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)]"
                    data-component-id="CMP-R025.C19-RejectProductBtn"
                  >
                    ✗ Rechazar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('approve')}
                    className="flex-1 rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                    style={{ color: 'rgb(255 255 255)' }}
                    data-component-id="CMP-R025.C19-ApproveProductBtn"
                  >
                    ✓ Aprobar producto
                  </button>
                </div>
              )}
            </>
          ) : (
            <span className="text-[12px] text-[color:var(--color-text-muted)]">
              Sin producto seleccionado
            </span>
          )}
        </div>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color: 'var(--color-text-strong)' }}
      >
        {value}
      </div>
    </div>
  );
}
