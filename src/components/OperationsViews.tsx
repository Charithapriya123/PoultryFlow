import React, { useMemo, useState } from 'react';
import {
  Tag,
  ShoppingCart,
  Scissors,
  ArrowLeftRight,
  DollarSign,
  CheckCircle2,
  XCircle,
  Trash2,
  Save,
  Plus,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { getEffectiveRate } from '../lib/analytics';
import { formatINR, formatInt, formatWeight, todayISO } from '../lib/format';
import { PaymentMethod, PaymentStatus, VoucherMethod, VoucherType } from '../types';

// ==================== 1. DAILY RATES ====================
export const DailyRatesView: React.FC = () => {
  const { company, branches, items, dailyRates, isAdmin, selectedBranchId, saveDailyRate } = useERP();
  const sym = company.currencySymbol || '₹';
  const [rateBranch, setRateBranch] = useState<string>(isAdmin ? 'ALL' : selectedBranchId);
  const [date, setDate] = useState(todayISO());
  const [drafts, setDrafts] = useState<
    Record<string, { purchase: string; wholesale: string; retail: string }>
  >({});
  const [savingItem, setSavingItem] = useState<string | null>(null);

  const getDraft = (itemId: string) => {
    if (drafts[itemId]) return drafts[itemId];
    return {
      purchase: String(getEffectiveRate(dailyRates, items, itemId, rateBranch, 'purchase')),
      wholesale: String(getEffectiveRate(dailyRates, items, itemId, rateBranch, 'wholesale')),
      retail: String(getEffectiveRate(dailyRates, items, itemId, rateBranch, 'retail')),
    };
  };

  const updateDraft = (
    itemId: string,
    field: 'purchase' | 'wholesale' | 'retail',
    val: string
  ) => {
    const cur = getDraft(itemId);
    setDrafts((prev) => ({ ...prev, [itemId]: { ...cur, [field]: val } }));
  };

  const handleSave = async (itemId: string, itemName: string) => {
    setSavingItem(itemId);
    const d = getDraft(itemId);
    try {
      await saveDailyRate({
        date,
        branchId: rateBranch,
        itemId,
        itemName,
        purchaseRate: Number(d.purchase) || 0,
        wholesaleRate: Number(d.wholesale) || 0,
        retailRate: Number(d.retail) || 0,
      });
    } finally {
      setSavingItem(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <Tag className="w-6 h-6 text-[#3651D4]" />
            <span>Daily Market Rates</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? 'Update daily purchase, wholesale, and retail POS rates — synced instantaneously to all branches.'
              : 'Live active poultry market rates published by Head Office.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={!isAdmin}
            className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
          />
          {isAdmin && (
            <select
              value={rateBranch}
              onChange={(e) => {
                setRateBranch(e.target.value);
                setDrafts({});
              }}
              className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              <option value="ALL">Global (All Branches)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Override: {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3.5 px-5">Item / Product</th>
                <th className="py-3.5 px-4">Category · Unit</th>
                <th className="py-3.5 px-4 text-right">Purchase Rate ({sym})</th>
                <th className="py-3.5 px-4 text-right">Wholesale Rate ({sym})</th>
                <th className="py-3.5 px-4 text-right">Retail POS Rate ({sym})</th>
                {isAdmin && <th className="py-3.5 px-5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const d = getDraft(item.id);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{item.name}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {item.category} · per {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isAdmin ? (
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={d.purchase}
                          onChange={(e) => updateDraft(item.id, 'purchase', e.target.value)}
                          className="w-28 h-9 px-2.5 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#3651D4]"
                        />
                      ) : (
                        <span className="font-mono tabular-nums font-semibold text-slate-800">
                          {formatINR(Number(d.purchase), sym)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isAdmin ? (
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={d.wholesale}
                          onChange={(e) => updateDraft(item.id, 'wholesale', e.target.value)}
                          className="w-28 h-9 px-2.5 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#3651D4]"
                        />
                      ) : (
                        <span className="font-mono tabular-nums font-semibold text-violet-700">
                          {formatINR(Number(d.wholesale), sym)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isAdmin ? (
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={d.retail}
                          onChange={(e) => updateDraft(item.id, 'retail', e.target.value)}
                          className="w-28 h-9 px-2.5 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#3651D4]"
                        />
                      ) : (
                        <span className="font-mono tabular-nums font-semibold text-[#3651D4]">
                          {formatINR(Number(d.retail), sym)}
                        </span>
                      )}
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => handleSave(item.id, item.name)}
                          disabled={savingItem === item.id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#3651D4] hover:bg-[#2A42B8] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingItem === item.id ? 'Saving...' : 'Save Rate'}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. BUY STOCK (PURCHASES) ====================
export const BuyStockView: React.FC = () => {
  const {
    company,
    branches,
    items,
    parties,
    dailyRates,
    purchases,
    selectedBranchId,
    activeBranchForEntry,
    isAdmin,
    addPurchase,
    updatePurchasePayment,
    deletePurchase,
    notify,
  } = useERP();

  const sym = company.currencySymbol || '₹';
  const suppliers = useMemo(
    () => parties.filter((p) => p.partyType === 'supplier' || p.partyType === 'both'),
    [parties]
  );

  const [date, setDate] = useState(todayISO());
  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const [partyId, setPartyId] = useState(suppliers[0]?.id || '');
  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [birdsCount, setBirdsCount] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [rate, setRate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Paid');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveBranchId = isAdmin ? branchId || branches[0]?.id || '' : activeBranchForEntry?.id || '';
  const selectedItem = items.find((i) => i.id === itemId) || items[0];
  const selectedSupplier = suppliers.find((s) => s.id === partyId) || suppliers[0];

  const autoRate = selectedItem
    ? getEffectiveRate(dailyRates, items, selectedItem.id, effectiveBranchId, 'purchase')
    : 0;
  const effectiveRate = rate !== '' ? Number(rate) : autoRate;
  const qtyVal = Number(weightKg) || 0;
  const totalAmount = Math.round(qtyVal * effectiveRate * 100) / 100;

  const scopedPurchases = useMemo(
    () =>
      selectedBranchId === 'ALL'
        ? purchases
        : purchases.filter((p) => p.branchId === selectedBranchId),
    [purchases, selectedBranchId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveBranchId || !selectedItem || !selectedSupplier) {
      notify('Select branch, supplier, and item before saving.', 'error');
      return;
    }
    if (!birdsCount || Number(birdsCount) <= 0) {
      notify('Number of birds is required and must be greater than 0.', 'error');
      return;
    }
    if (!weightKg || Number(weightKg) <= 0) {
      notify('Enter a valid stock weight / quantity.', 'error');
      return;
    }

    const computedPaid =
      paymentStatus === 'Paid'
        ? totalAmount
        : paymentStatus === 'Pending'
        ? 0
        : Math.min(totalAmount, Number(paidAmount) || 0);

    setSubmitting(true);
    try {
      await addPurchase({
        date,
        branchId: effectiveBranchId,
        partyId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        itemCategory: selectedItem.category,
        birdsCount: Number(birdsCount),
        weightKg: Number(weightKg),
        quantity: Number(weightKg),
        unit: selectedItem.unit,
        rate: effectiveRate,
        totalAmount,
        paidAmount: computedPaid,
        paymentStatus,
        paymentMethod,
        notes,
      });
      setBirdsCount('');
      setWeightKg('');
      setPaidAmount('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <ShoppingCart className="w-6 h-6 text-[#EA580C]" />
          <span>Buy Stock (Purchases)</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Log farm bird arrivals and supplier bills — live stock updates across the branch and head office immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-bold text-base text-slate-900">Record Stock Purchase</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
              <select
                value={effectiveBranchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={!isAdmin}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium disabled:opacity-70"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier</label>
            <select
              value={selectedSupplier?.id || ''}
              onChange={(e) => setPartyId(e.target.value)}
              required
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Item / Stock Type</label>
            <select
              value={selectedItem?.id || ''}
              onChange={(e) => {
                setItemId(e.target.value);
                setRate('');
              }}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Birds Count (pcs) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 500"
                value={birdsCount}
                onChange={(e) => setBirdsCount(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Weight / Qty ({selectedItem?.unit || 'kg'}) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="e.g. 920.5"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rate ({sym} / {selectedItem?.unit || 'kg'})
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder={String(autoRate)}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Total Bill</label>
              <div className="h-10 px-3 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-end font-mono tabular-nums font-bold text-slate-900 text-sm">
                {formatINR(totalAmount, sym)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Payment Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mode</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Credit">Credit</option>
              </select>
            </div>
          </div>

          {paymentStatus === 'Partial' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Paid Now ({sym})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={totalAmount}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              maxLength={300}
              placeholder="Vehicle no., batch quality, farm notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#EA580C] hover:bg-[#D94E07] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Saving Stock...' : 'Save Stock Purchase'}</span>
          </button>
        </form>

        {/* Live Purchase Register */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-slate-900">
              Live Purchase Register ({scopedPurchases.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Date · Bill No</th>
                  <th className="py-3 px-2">Supplier · Branch</th>
                  <th className="py-3 px-2">Item</th>
                  <th className="py-3 px-2 text-right">Birds</th>
                  <th className="py-3 px-2 text-right">Weight</th>
                  <th className="py-3 px-2 text-right">Amount</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedPurchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{p.billNo}</div>
                      <div className="text-[11px] text-slate-400">{p.date}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{p.supplierName}</div>
                      <div className="text-[11px] text-slate-400">{p.branchName}</div>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{p.itemName}</td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {formatInt(p.birdsCount)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700">
                      {formatWeight(p.weightKg)} {p.unit}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                      {formatINR(p.totalAmount, sym)}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          p.paymentStatus === 'Paid'
                            ? 'text-emerald-700'
                            : p.paymentStatus === 'Partial'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                      <div className="text-[11px] text-slate-400">{p.paymentMethod}</div>
                    </td>
                    <td className="py-3 pl-2 text-right whitespace-nowrap space-x-2">
                      {p.paymentStatus !== 'Paid' && (
                        <button
                          onClick={() =>
                            updatePurchasePayment(p.branchId, p.id, {
                              paidAmount: p.totalAmount,
                              paymentStatus: 'Paid',
                              paymentMethod: p.paymentMethod === 'Credit' ? 'Bank Transfer' : p.paymentMethod,
                              notes: p.notes,
                            })
                          }
                          className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => deletePurchase(p.branchId, p.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete purchase"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {scopedPurchases.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No purchases logged yet for this branch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 3. PROCESSING (LIVE -> DRESSED/CUTS) ====================
export const ProcessingView: React.FC = () => {
  const {
    branches,
    items,
    processing,
    selectedBranchId,
    activeBranchForEntry,
    isAdmin,
    addProcessingBatch,
    deleteProcessingBatch,
    notify,
  } = useERP();

  const liveItems = items.filter((i) => i.category === 'Live');
  const processedItems = items.filter((i) => i.category === 'Processed');

  const [date, setDate] = useState(todayISO());
  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const [inputItemId, setInputItemId] = useState(liveItems[0]?.id || items[0]?.id || '');
  const [outputItemId, setOutputItemId] = useState(processedItems[0]?.id || items[1]?.id || '');
  const [inputBirds, setInputBirds] = useState('');
  const [inputWeightKg, setInputWeightKg] = useState('');
  const [outputWeightKg, setOutputWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveBranchId = isAdmin ? branchId || branches[0]?.id || '' : activeBranchForEntry?.id || '';
  const inWt = Number(inputWeightKg) || 0;
  const outWt = Number(outputWeightKg) || 0;
  const wastage = Math.max(0, Math.round((inWt - outWt) * 100) / 100);
  const yieldPct = inWt > 0 ? Math.min(100, Math.round((outWt / inWt) * 10000) / 100) : 0;

  const scopedBatches = useMemo(
    () =>
      selectedBranchId === 'ALL'
        ? processing
        : processing.filter((b) => b.branchId === selectedBranchId),
    [processing, selectedBranchId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inItem = items.find((i) => i.id === inputItemId) || liveItems[0];
    const outItem = items.find((i) => i.id === outputItemId) || processedItems[0];
    if (!effectiveBranchId || !inItem || !outItem) {
      notify('Select branch, input live item, and output processed item.', 'error');
      return;
    }
    if (Number(inputBirds) <= 0 || inWt <= 0 || outWt <= 0) {
      notify('Enter valid positive birds count, live weight, and dressed output weight.', 'error');
      return;
    }
    if (outWt > inWt) {
      notify('Dressed output weight cannot exceed live input weight.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await addProcessingBatch({
        date,
        branchId: effectiveBranchId,
        inputItemId: inItem.id,
        inputItemName: inItem.name,
        inputBirds: Number(inputBirds),
        inputWeightKg: inWt,
        outputItemId: outItem.id,
        outputItemName: outItem.name,
        outputWeightKg: outWt,
        notes,
      });
      setInputBirds('');
      setInputWeightKg('');
      setOutputWeightKg('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <Scissors className="w-6 h-6 text-[#3651D4]" />
          <span>Poultry Processing & Dressing</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Convert live birds into dressed, skinless, or cut poultry stock with automatic yield % and shrinkage tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-bold text-base text-slate-900">New Processing Batch</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
              <select
                value={effectiveBranchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={!isAdmin}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium disabled:opacity-70"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Input Live Item</label>
            <select
              value={inputItemId}
              onChange={(e) => setInputItemId(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {(liveItems.length > 0 ? liveItems : items).map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Input Birds (pcs) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="e.g. 200"
                value={inputBirds}
                onChange={(e) => setInputBirds(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Live Weight (kg) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="e.g. 360"
                value={inputWeightKg}
                onChange={(e) => setInputWeightKg(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Output Product</label>
              <select
                value={outputItemId}
                onChange={(e) => setOutputItemId(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                {(processedItems.length > 0 ? processedItems : items).map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Dressed Output (kg) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="e.g. 270"
                value={outputWeightKg}
                onChange={(e) => setOutputWeightKg(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs">
            <div>
              <div className="text-slate-500">Calculated Yield</div>
              <div className="font-mono tabular-nums font-bold text-emerald-700 text-base">
                {yieldPct.toFixed(1)}%
              </div>
            </div>
            <div className="text-right">
              <div className="text-slate-500">Shrinkage / Wastage</div>
              <div className="font-mono tabular-nums font-bold text-amber-700 text-base">
                {formatWeight(wastage)} kg
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              maxLength={300}
              placeholder="Line supervisor, dressing batch note..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#3651D4] hover:bg-[#2A42B8] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
          >
            {submitting ? 'Recording Batch...' : 'Record Processing Batch'}
          </button>
        </form>

        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4">
            Processing History ({scopedBatches.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Batch · Date</th>
                  <th className="py-3 px-2">Branch</th>
                  <th className="py-3 px-2 text-right">Input (Live)</th>
                  <th className="py-3 px-2 text-right">Output (Dressed)</th>
                  <th className="py-3 px-2 text-right">Wastage</th>
                  <th className="py-3 px-2 text-right">Yield %</th>
                  {isAdmin && <th className="py-3 pl-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{b.batchNo}</div>
                      <div className="text-[11px] text-slate-400">{b.date}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-800">{b.branchName}</div>
                      <div className="text-[11px] text-slate-400">
                        {b.inputItemName} → {b.outputItemName}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums">
                      <div>{formatInt(b.inputBirds)} pcs</div>
                      <div className="text-[11px] text-slate-500">{formatWeight(b.inputWeightKg)} kg</div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatWeight(b.outputWeightKg)} kg
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-amber-700">
                      {formatWeight(b.wastageWeightKg)} kg
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-slate-900">
                      {b.yieldPercent.toFixed(1)}%
                    </td>
                    {isAdmin && (
                      <td className="py-3 pl-2 text-right">
                        <button
                          onClick={() => deleteProcessingBatch(b.branchId, b.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete batch"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {scopedBatches.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No processing batches recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 4. STOCK TRANSFER ====================
export const StockTransferView: React.FC = () => {
  const {
    branches,
    branchDirectory,
    items,
    transfers,
    selectedBranchId,
    activeBranchForEntry,
    isAdmin,
    userProfile,
    createStockTransfer,
    receiveStockTransfer,
    cancelStockTransfer,
    notify,
  } = useERP();

  const allTargets = useMemo(() => {
    if (branchDirectory.length > 0) return branchDirectory.filter((b) => b.isActive);
    return branches.map((b) => ({ id: b.id, name: b.name, code: b.code, isActive: b.isActive }));
  }, [branchDirectory, branches]);

  const [date, setDate] = useState(todayISO());
  const [fromBranchId, setFromBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const [toBranchId, setToBranchId] = useState('');
  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [birdsCount, setBirdsCount] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveFromId = isAdmin
    ? fromBranchId || branches[0]?.id || ''
    : userProfile?.branchId || activeBranchForEntry?.id || '';

  const destinationOptions = allTargets.filter((b) => b.id !== effectiveFromId);
  const effectiveToId =
    toBranchId && toBranchId !== effectiveFromId ? toBranchId : destinationOptions[0]?.id || '';

  // Deduplicate for Admin "All Branches" view (show outgoing copy as canonical); for single branch show both incoming & outgoing
  const visibleTransfers = useMemo(() => {
    if (isAdmin && selectedBranchId === 'ALL') {
      return transfers.filter((t) => t.direction === 'outgoing');
    }
    const targetBranch = isAdmin ? selectedBranchId : userProfile?.branchId || '';
    return transfers.filter(
      (t) =>
        (t.direction === 'outgoing' && t.fromBranchId === targetBranch) ||
        (t.direction === 'incoming' && t.toBranchId === targetBranch)
    );
  }, [transfers, isAdmin, selectedBranchId, userProfile?.branchId]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const item = items.find((i) => i.id === itemId) || items[0];
    if (!effectiveFromId || !effectiveToId || !item) {
      notify('Select source branch, destination branch, and item.', 'error');
      return;
    }
    if (effectiveFromId === effectiveToId) {
      notify('Source and destination branches must be different.', 'error');
      return;
    }
    if (Number(weightKg) <= 0) {
      notify('Enter a valid transfer weight in kg.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createStockTransfer({
        date,
        fromBranchId: effectiveFromId,
        toBranchId: effectiveToId,
        itemId: item.id,
        itemName: item.name,
        itemCategory: item.category,
        birdsCount: Number(birdsCount) || 0,
        weightKg: Number(weightKg),
        notes,
      });
      setBirdsCount('');
      setWeightKg('');
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <ArrowLeftRight className="w-6 h-6 text-[#3651D4]" />
          <span>Inter-Branch Stock Transfer</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Dispatch live or dressed stock between branches with atomic real-time arrival confirmation.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleDispatch}
          className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-bold text-base text-slate-900">Dispatch Stock Transfer</h3>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Dispatch Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">From Branch</label>
            <select
              value={effectiveFromId}
              onChange={(e) => setFromBranchId(e.target.value)}
              disabled={!isAdmin}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium disabled:opacity-70"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">To Branch</label>
            <select
              value={effectiveToId}
              onChange={(e) => setToBranchId(e.target.value)}
              required
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {destinationOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Item</label>
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Birds (pcs)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 150"
                value={birdsCount}
                onChange={(e) => setBirdsCount(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Weight (kg) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="e.g. 240"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Dispatch Notes</label>
            <input
              type="text"
              maxLength={300}
              placeholder="Van number, driver name, crate count..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || destinationOptions.length === 0}
            className="w-full h-11 bg-[#3651D4] hover:bg-[#2A42B8] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
          >
            {submitting ? 'Dispatching...' : 'Dispatch Stock Transfer'}
          </button>
        </form>

        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4">
            Live Transfers ({visibleTransfers.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Transfer · Date</th>
                  <th className="py-3 px-2">Route</th>
                  <th className="py-3 px-2">Item</th>
                  <th className="py-3 px-2 text-right">Qty</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTransfers.map((tr) => {
                  const canReceive =
                    tr.status === 'in_transit' &&
                    (isAdmin || userProfile?.branchId === tr.toBranchId);
                  const canCancel =
                    tr.status === 'in_transit' &&
                    (isAdmin || userProfile?.branchId === tr.fromBranchId);

                  return (
                    <tr key={`${tr.direction}_${tr.id}`} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">
                          {tr.transferNo}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {tr.date} · {tr.direction}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-semibold text-slate-900">
                          {tr.fromBranchName} → {tr.toBranchName}
                        </div>
                        {tr.notes && <div className="text-[11px] text-slate-400">{tr.notes}</div>}
                      </td>
                      <td className="py-3 px-2 text-slate-700">{tr.itemName}</td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        <div>{formatInt(tr.birdsCount)} pcs</div>
                        <div className="text-[11px] text-slate-500">
                          {formatWeight(tr.weightKg)} kg
                        </div>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap font-semibold">
                        {tr.status === 'received' && (
                          <span className="text-emerald-700">Received</span>
                        )}
                        {tr.status === 'in_transit' && (
                          <span className="text-amber-700">In Transit</span>
                        )}
                        {tr.status === 'cancelled' && (
                          <span className="text-rose-600">Cancelled</span>
                        )}
                      </td>
                      <td className="py-3 pl-2 text-right whitespace-nowrap space-x-2">
                        {canReceive && (
                          <button
                            onClick={() => receiveStockTransfer(tr)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm Receipt</span>
                          </button>
                        )}
                        {canCancel && (
                          <button
                            onClick={() => cancelStockTransfer(tr)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visibleTransfers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No inter-branch transfers recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 5. RECEIPTS / PAYMENTS (VOUCHERS) ====================
export const ReceiptsPaymentsView: React.FC = () => {
  const {
    company,
    branches,
    parties,
    vouchers,
    selectedBranchId,
    activeBranchForEntry,
    isAdmin,
    addVoucher,
    deleteVoucher,
    notify,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  const [voucherType, setVoucherType] = useState<VoucherType>('receipt');
  const [date, setDate] = useState(todayISO());
  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const [partyId, setPartyId] = useState('');
  const [customName, setCustomName] = useState('');
  const [accountLedger, setAccountLedger] = useState('Accounts Receivable (Buyers)');
  const [paymentMethod, setPaymentMethod] = useState<VoucherMethod>('UPI');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveBranchId = isAdmin ? branchId || branches[0]?.id || '' : activeBranchForEntry?.id || '';

  const scopedVouchers = useMemo(
    () =>
      selectedBranchId === 'ALL'
        ? vouchers
        : vouchers.filter((v) => v.branchId === selectedBranchId),
    [vouchers, selectedBranchId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const party = parties.find((p) => p.id === partyId);
    const partyName = party ? party.name : customName.trim();
    if (!effectiveBranchId || !partyName) {
      notify('Select a party or enter a payee/payer name.', 'error');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      notify('Enter a valid positive voucher amount.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addVoucher({
        date,
        voucherType,
        branchId: effectiveBranchId,
        partyId: party?.id || '',
        partyName,
        accountLedger,
        paymentMethod,
        amount: Number(amount),
        notes,
      });
      setAmount('');
      setNotes('');
      setCustomName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <DollarSign className="w-6 h-6 text-[#059669]" />
          <span>Receipts & Payments</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Record buyer collections, supplier settlements, and branch operating payouts with live accounting updates.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setVoucherType('receipt');
                setAccountLedger('Accounts Receivable (Buyers)');
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                voucherType === 'receipt'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Receipt (Money In)
            </button>
            <button
              type="button"
              onClick={() => {
                setVoucherType('payment');
                setAccountLedger('Accounts Payable (Suppliers)');
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                voucherType === 'payment'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Payment (Money Out)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
              <select
                value={effectiveBranchId}
                onChange={(e) => setBranchId(e.target.value)}
                disabled={!isAdmin}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium disabled:opacity-70"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Party Account (Optional for Expenses)
            </label>
            <select
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              <option value="">-- Direct Expense / Other Party --</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.partyType})
                </option>
              ))}
            </select>
          </div>

          {!partyId && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Payee / Payer Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required={!partyId}
                placeholder="e.g. Van Diesel, Electricity Bill, Counter Cash"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Ledger</label>
              <select
                value={accountLedger}
                onChange={(e) => setAccountLedger(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Accounts Receivable (Buyers)">Accounts Receivable</option>
                <option value="Accounts Payable (Suppliers)">Accounts Payable</option>
                <option value="Branch Operating Expenses">Operating Expenses</option>
                <option value="Transport & Logistics">Transport & Logistics</option>
                <option value="Staff Wages">Staff Wages</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mode</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as VoucherMethod)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Amount ({sym}) <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono tabular-nums font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Narration</label>
            <input
              type="text"
              maxLength={300}
              placeholder="UPI reference, invoice reference, remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full h-11 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer ${
              voucherType === 'receipt'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {submitting
              ? 'Saving Voucher...'
              : voucherType === 'receipt'
              ? 'Save Receipt Voucher'
              : 'Save Payment Voucher'}
          </button>
        </form>

        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4">
            Voucher Register ({scopedVouchers.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Voucher · Date</th>
                  <th className="py-3 px-2">Type · Branch</th>
                  <th className="py-3 px-2">Party / Ledger</th>
                  <th className="py-3 px-2">Mode</th>
                  <th className="py-3 px-2 text-right">Amount</th>
                  {isAdmin && <th className="py-3 pl-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedVouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{v.voucherNo}</div>
                      <div className="text-[11px] text-slate-400">{v.date}</div>
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <div
                        className={`font-semibold ${
                          v.voucherType === 'receipt' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {v.voucherType === 'receipt' ? 'Receipt' : 'Payment'}
                      </div>
                      <div className="text-[11px] text-slate-400">{v.branchName}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{v.partyName}</div>
                      <div className="text-[11px] text-slate-400">
                        {v.accountLedger}
                        {v.notes ? ` · ${v.notes}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{v.paymentMethod}</td>
                    <td
                      className={`py-3 px-2 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        v.voucherType === 'receipt' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {v.voucherType === 'receipt' ? '+' : '-'}
                      {formatINR(v.amount, sym)}
                    </td>
                    {isAdmin && (
                      <td className="py-3 pl-2 text-right">
                        <button
                          onClick={() => deleteVoucher(v.branchId, v.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete voucher"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {scopedVouchers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No receipts or payments recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
