import React, { useMemo, useState } from 'react';
import {
  Monitor,
  Store,
  Users,
  ShoppingCart,
  ArrowLeftRight,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { computeDashboardMetrics, getEffectiveRate } from '../lib/analytics';
import { formatINR, formatINRCompact, formatInt, formatWeight, todayISO } from '../lib/format';
import { PaymentMethod } from '../types';

type MobileTab = 'pos' | 'wholesale' | 'buy' | 'transfer';

export const MobileQuickEntry: React.FC<{ onSwitchToDesktop: () => void }> = ({
  onSwitchToDesktop,
}) => {
  const {
    company,
    branches,
    branchDirectory,
    items,
    parties,
    dailyRates,
    sales,
    purchases,
    processing,
    transfers,
    activeBranchForEntry,
    isAdmin,
    userProfile,
    addSale,
    addPurchase,
    createStockTransfer,
    receiveStockTransfer,
    toast,
    clearToast,
    notify,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  const [tab, setTab] = useState<MobileTab>('pos');
  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const effectiveBranchId = isAdmin
    ? branchId || branches[0]?.id || ''
    : userProfile?.branchId || activeBranchForEntry?.id || '';

  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [partyId, setPartyId] = useState('');
  const [birdsCount, setBirdsCount] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [rateOverride, setRateOverride] = useState('');
  const [payMode, setPayMode] = useState<PaymentMethod>('Cash');
  const [toBranchId, setToBranchId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        branches,
        items,
        dailyRates,
        sales,
        purchases,
        processing,
        transfers,
        selectedBranchId: effectiveBranchId || 'ALL',
      }),
    [branches, items, dailyRates, sales, purchases, processing, transfers, effectiveBranchId]
  );

  const selectedItem = items.find((i) => i.id === itemId) || items[0];
  const rateMode = tab === 'buy' ? 'purchase' : tab === 'wholesale' ? 'wholesale' : 'retail';
  const liveRate = selectedItem
    ? getEffectiveRate(dailyRates, items, selectedItem.id, effectiveBranchId, rateMode)
    : 0;
  const effectiveRate = rateOverride !== '' ? Number(rateOverride) : liveRate;
  const totalAmount = Math.round((Number(weightKg) || 0) * effectiveRate * 100) / 100;

  const destinationBranches = (
    branchDirectory.length > 0
      ? branchDirectory
      : branches.map((b) => ({ id: b.id, name: b.name, code: b.code, isActive: b.isActive }))
  ).filter((b) => b.isActive && b.id !== effectiveBranchId);

  const incomingPending = useMemo(
    () =>
      transfers.filter(
        (t) =>
          t.direction === 'incoming' &&
          t.toBranchId === effectiveBranchId &&
          t.status === 'in_transit'
      ),
    [transfers, effectiveBranchId]
  );

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveBranchId || !selectedItem) return;
    if (Number(weightKg) <= 0) {
      notify('Enter valid weight in kg.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const today = todayISO();
      if (tab === 'pos' || tab === 'wholesale') {
        if (!birdsCount || Number(birdsCount) <= 0) {
          notify('Birds count is required.', 'error');
          return;
        }
        const buyer = parties.find((p) => p.id === partyId);
        await addSale({
          date: today,
          channel: tab === 'pos' ? 'retail_pos' : 'wholesale',
          branchId: effectiveBranchId,
          partyId: buyer?.id || '',
          customerName: buyer?.name || (tab === 'pos' ? 'Counter Customer' : 'Wholesale Buyer'),
          itemId: selectedItem.id,
          itemName: selectedItem.name,
          itemCategory: selectedItem.category,
          birdsCount: Number(birdsCount),
          weightKg: Number(weightKg),
          rate: effectiveRate,
          totalAmount,
          paidAmount: payMode === 'Credit' ? 0 : totalAmount,
          paymentStatus: payMode === 'Credit' ? 'Pending' : 'Paid',
          paymentMethod: payMode,
          notes: 'Mobile Quick-Entry',
        });
      } else if (tab === 'buy') {
        if (!birdsCount || Number(birdsCount) <= 0) {
          notify('Birds count is required.', 'error');
          return;
        }
        const supplier =
          parties.find((p) => p.id === partyId) ||
          parties.find((p) => p.partyType === 'supplier' || p.partyType === 'both');
        if (!supplier) {
          notify('No supplier found in Masters.', 'error');
          return;
        }
        await addPurchase({
          date: today,
          branchId: effectiveBranchId,
          partyId: supplier.id,
          supplierName: supplier.name,
          itemId: selectedItem.id,
          itemName: selectedItem.name,
          itemCategory: selectedItem.category,
          birdsCount: Number(birdsCount),
          weightKg: Number(weightKg),
          quantity: Number(weightKg),
          unit: selectedItem.unit,
          rate: effectiveRate,
          totalAmount,
          paidAmount: payMode === 'Credit' ? 0 : totalAmount,
          paymentStatus: payMode === 'Credit' ? 'Pending' : 'Paid',
          paymentMethod: payMode,
          notes: 'Mobile Quick-Entry Purchase',
        });
      } else if (tab === 'transfer') {
        const destId = toBranchId || destinationBranches[0]?.id;
        if (!destId) {
          notify('Select a destination branch.', 'error');
          return;
        }
        await createStockTransfer({
          date: today,
          fromBranchId: effectiveBranchId,
          toBranchId: destId,
          itemId: selectedItem.id,
          itemName: selectedItem.name,
          itemCategory: selectedItem.category,
          birdsCount: Number(birdsCount) || 0,
          weightKg: Number(weightKg),
          notes: 'Mobile Quick Transfer',
        });
      }

      setBirdsCount('');
      setWeightKg('');
      setRateOverride('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] pb-24 flex flex-col">
      {/* Compact Sticky Top App Bar (52px) */}
      <header className="sticky top-0 z-30 h-13 bg-[#3651D4] text-white px-4 flex items-center justify-between shadow-xs">
        <div className="min-w-0">
          <div className="font-display font-bold text-sm uppercase truncate">
            {company.companyName}
          </div>
          <div className="text-[11px] text-indigo-100 truncate">
            {branches.find((b) => b.id === effectiveBranchId)?.name || 'Quick Entry'}
          </div>
        </div>
        <button
          onClick={onSwitchToDesktop}
          className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Monitor className="w-4 h-4" />
          <span>Full ERP</span>
        </button>
      </header>

      {/* Main Content Container (Expands cleanly on desktop too) */}
      <div className="flex-1 w-full max-w-4xl mx-auto p-4 space-y-4">
        {/* Live Branch Metric Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[11px] text-slate-500 font-medium">Today Sales</div>
            <div className="font-mono tabular-nums font-bold text-sm sm:text-base text-[#3651D4] mt-0.5">
              {formatINRCompact(metrics.todayRevenue, sym)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[11px] text-slate-500 font-medium">Live Birds</div>
            <div className="font-mono tabular-nums font-bold text-sm sm:text-base text-emerald-700 mt-0.5">
              {formatInt(metrics.liveBirdsStock)} pcs
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3">
            <div className="text-[11px] text-slate-500 font-medium">Stock Wt</div>
            <div className="font-mono tabular-nums font-bold text-sm sm:text-base text-violet-700 mt-0.5">
              {formatWeight(metrics.totalStockWeightKg)} kg
            </div>
          </div>
        </div>

        {/* Incoming Transfers Banner if any */}
        {incomingPending.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-bold text-amber-900">
              Incoming Stock Arrivals ({incomingPending.length})
            </div>
            {incomingPending.map((tr) => (
              <div
                key={tr.id}
                className="bg-white border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="text-xs">
                  <div className="font-bold text-slate-900">
                    {tr.itemName} · {formatWeight(tr.weightKg)} kg ({tr.birdsCount} pcs)
                  </div>
                  <div className="text-slate-500">From {tr.fromBranchName}</div>
                </div>
                <button
                  onClick={() => receiveStockTransfer(tr)}
                  className="min-h-[44px] px-3.5 bg-emerald-600 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Receive
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Quick Entry Form Card */}
        <form
          onSubmit={handleQuickSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">
              {tab === 'pos' && 'Quick Retail POS'}
              {tab === 'wholesale' && 'Quick Wholesale'}
              {tab === 'buy' && 'Quick Buy Stock'}
              {tab === 'transfer' && 'Quick Stock Transfer'}
            </h2>
            {isAdmin && (
              <select
                value={effectiveBranchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Item Selector Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {items.slice(0, 6).map((it) => {
              const active = (selectedItem?.id || '') === it.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    setItemId(it.id);
                    setRateOverride('');
                  }}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3651D4] text-white border-[#3651D4]'
                      : 'bg-slate-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{it.name}</div>
                  <div className={`text-[11px] font-mono ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {sym}
                    {getEffectiveRate(dailyRates, items, it.id, effectiveBranchId, rateMode)}/{it.unit}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Party or Destination Branch */}
          {(tab === 'wholesale' || tab === 'buy') && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {tab === 'buy' ? 'Supplier' : 'Wholesale Buyer'}
              </label>
              <select
                value={partyId}
                onChange={(e) => setPartyId(e.target.value)}
                className="w-full h-12 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              >
                <option value="">-- Select {tab === 'buy' ? 'Supplier' : 'Buyer'} --</option>
                {parties
                  .filter((p) =>
                    tab === 'buy'
                      ? p.partyType === 'supplier' || p.partyType === 'both'
                      : p.partyType === 'buyer' || p.partyType === 'both'
                  )
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {tab === 'transfer' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Destination Branch
              </label>
              <select
                value={toBranchId || destinationBranches[0]?.id || ''}
                onChange={(e) => setToBranchId(e.target.value)}
                className="w-full h-12 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium"
              >
                {destinationBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Touch-Sized Numeric Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Birds Count (pcs) {tab !== 'transfer' && <span className="text-rose-600">*</span>}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={tab === 'transfer' ? '0' : '1'}
                required={tab !== 'transfer'}
                placeholder="0"
                value={birdsCount}
                onChange={(e) => setBirdsCount(e.target.value)}
                className="w-full h-12 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-lg font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Weight (kg) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.05"
                min="0.1"
                required
                placeholder="0.00"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-12 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-lg font-bold"
              />
            </div>
          </div>

          {tab !== 'transfer' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Rate ({sym}/{selectedItem?.unit || 'kg'})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    placeholder={String(liveRate)}
                    value={rateOverride}
                    onChange={(e) => setRateOverride(e.target.value)}
                    className="w-full h-12 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-base font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Total</label>
                  <div className="h-12 px-3 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-end font-mono tabular-nums font-extrabold text-[#3651D4] text-base">
                    {formatINR(totalAmount, sym)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(['Cash', 'UPI', 'Bank Transfer', 'Credit'] as PaymentMethod[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPayMode(mode)}
                    className={`min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      payMode === mode
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {mode === 'Bank Transfer' ? 'Bank' : mode}
                  </button>
                ))}
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#3651D4] hover:bg-[#2A42B8] disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer"
          >
            {submitting
              ? 'Syncing Live...'
              : tab === 'pos'
              ? 'Complete POS Sale'
              : tab === 'wholesale'
              ? 'Save Wholesale Bill'
              : tab === 'buy'
              ? 'Save Stock Purchase'
              : 'Dispatch Transfer'}
          </button>
        </form>
      </div>

      {/* Fixed Bottom Thumb Navigation Bar (64px) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4">
        {(
          [
            { id: 'pos', label: 'POS', icon: Store },
            { id: 'wholesale', label: 'Wholesale', icon: Users },
            { id: 'buy', label: 'Buy Stock', icon: ShoppingCart },
            { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center justify-center gap-1 cursor-pointer ${
                active ? 'text-[#3651D4] font-bold' : 'text-slate-500 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-4 right-4 z-50 flex justify-center">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            <span>{toast.text}</span>
            <button onClick={clearToast} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
