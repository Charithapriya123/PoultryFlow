import React, { useMemo, useState } from 'react';
import {
  Users,
  Store,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { getEffectiveRate } from '../lib/analytics';
import { formatINR, formatInt, formatWeight, todayISO } from '../lib/format';
import { PaymentMethod, PaymentStatus, Sale } from '../types';

// ==================== 1. WHOLESALE SALES ====================
export const WholesaleView: React.FC = () => {
  const {
    company,
    branches,
    items,
    parties,
    dailyRates,
    sales,
    selectedBranchId,
    activeBranchForEntry,
    isAdmin,
    addSale,
    updateSalePayment,
    deleteSale,
    notify,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  const buyers = useMemo(
    () => parties.filter((p) => p.partyType === 'buyer' || p.partyType === 'both'),
    [parties]
  );

  const [date, setDate] = useState(todayISO());
  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const [partyId, setPartyId] = useState(buyers[0]?.id || '');
  const [customBuyer, setCustomBuyer] = useState('');
  const [itemId, setItemId] = useState(items[0]?.id || '');
  const [birdsCount, setBirdsCount] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [rate, setRate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Paid');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [printSale, setPrintSale] = useState<Sale | null>(null);

  const effectiveBranchId = isAdmin ? branchId || branches[0]?.id || '' : activeBranchForEntry?.id || '';
  const selectedItem = items.find((i) => i.id === itemId) || items[0];
  const selectedBuyer = buyers.find((b) => b.id === partyId);

  const autoRate = selectedItem
    ? getEffectiveRate(dailyRates, items, selectedItem.id, effectiveBranchId, 'wholesale')
    : 0;
  const effectiveRate = rate !== '' ? Number(rate) : autoRate;
  const totalAmount = Math.round((Number(weightKg) || 0) * effectiveRate * 100) / 100;

  const wholesaleSales = useMemo(
    () =>
      sales.filter(
        (s) =>
          s.channel === 'wholesale' &&
          (selectedBranchId === 'ALL' || s.branchId === selectedBranchId)
      ),
    [sales, selectedBranchId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const customerName = selectedBuyer ? selectedBuyer.name : customBuyer.trim();
    if (!effectiveBranchId || !selectedItem || !customerName) {
      notify('Select branch, buyer, and poultry item.', 'error');
      return;
    }
    if (!birdsCount || Number(birdsCount) <= 0) {
      notify('Number of birds is required and must be greater than 0.', 'error');
      return;
    }
    if (!weightKg || Number(weightKg) <= 0) {
      notify('Enter a valid weight in kg.', 'error');
      return;
    }

    const paid =
      paymentStatus === 'Paid'
        ? totalAmount
        : paymentStatus === 'Pending'
        ? 0
        : Math.min(totalAmount, Number(paidAmount) || 0);

    setSubmitting(true);
    try {
      const created = await addSale({
        date,
        channel: 'wholesale',
        branchId: effectiveBranchId,
        partyId: selectedBuyer?.id || '',
        customerName,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        itemCategory: selectedItem.category,
        birdsCount: Number(birdsCount),
        weightKg: Number(weightKg),
        rate: effectiveRate,
        totalAmount,
        paidAmount: paid,
        paymentStatus,
        paymentMethod,
        notes,
      });
      setBirdsCount('');
      setWeightKg('');
      setPaidAmount('');
      setNotes('');
      setPrintSale(created);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <Users className="w-6 h-6 text-[#7C3AED]" />
          <span>Wholesale Dispatch & Billing</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Create B2B wholesale invoices with live daily wholesale rates, credit tracking, and instant stock deduction.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display font-bold text-base text-slate-900">New Wholesale Invoice</h3>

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
            <label className="block text-xs font-semibold text-slate-600 mb-1">Wholesale Buyer</label>
            <select
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            >
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
              <option value="">-- Other Walk-In Wholesale Buyer --</option>
            </select>
          </div>

          {!partyId && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Buyer Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Enter buyer name"
                value={customBuyer}
                onChange={(e) => setCustomBuyer(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Item</label>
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
                placeholder="e.g. 250"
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
                placeholder="e.g. 460"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Wholesale Rate ({sym}/kg)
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">Total Invoice</label>
              <div className="h-10 px-3 bg-violet-50 border border-violet-200 rounded-xl flex items-center justify-end font-mono tabular-nums font-bold text-violet-900 text-sm">
                {formatINR(totalAmount, sym)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending (Credit)</option>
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
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Credit">Credit</option>
              </select>
            </div>
          </div>

          {paymentStatus === 'Partial' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Received Now ({sym})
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
              placeholder="Cage count, driver, delivery slot..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Generating Invoice...' : 'Create Wholesale Invoice'}</span>
          </button>
        </form>

        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="font-display font-bold text-base text-slate-900 mb-4">
            Wholesale Invoices ({wholesaleSales.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Invoice · Date</th>
                  <th className="py-3 px-2">Buyer · Branch</th>
                  <th className="py-3 px-2">Item</th>
                  <th className="py-3 px-2 text-right">Birds · Wt</th>
                  <th className="py-3 px-2 text-right">Total</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wholesaleSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{s.invoiceNo}</div>
                      <div className="text-[11px] text-slate-400">{s.date}</div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{s.customerName}</div>
                      <div className="text-[11px] text-slate-400">{s.branchName}</div>
                    </td>
                    <td className="py-3 px-2 text-slate-700">
                      {s.itemName}
                      <div className="text-[11px] text-slate-400 font-mono">
                        @ {formatINR(s.rate, sym)}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <div>{formatInt(s.birdsCount)} pcs</div>
                      <div className="text-[11px] text-slate-500">{formatWeight(s.weightKg)} kg</div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                      {formatINR(s.totalAmount, sym)}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          s.paymentStatus === 'Paid'
                            ? 'text-emerald-700'
                            : s.paymentStatus === 'Partial'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {s.paymentStatus}
                      </span>
                      <div className="text-[11px] text-slate-400">{s.paymentMethod}</div>
                    </td>
                    <td className="py-3 pl-2 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => setPrintSale(s)}
                        className="text-[#3651D4] hover:underline font-semibold cursor-pointer"
                        title="Print invoice"
                      >
                        <Printer className="w-3.5 h-3.5 inline" />
                      </button>
                      {s.paymentStatus !== 'Paid' && (
                        <button
                          onClick={() =>
                            updateSalePayment(s.branchId, s.id, {
                              paidAmount: s.totalAmount,
                              paymentStatus: 'Paid',
                              paymentMethod: s.paymentMethod === 'Credit' ? 'UPI' : s.paymentMethod,
                              notes: s.notes,
                            })
                          }
                          className="text-emerald-700 hover:underline font-semibold cursor-pointer"
                        >
                          Settle
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => deleteSale(s.branchId, s.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {wholesaleSales.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No wholesale invoices recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Printable Invoice Modal */}
      {printSale && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-display font-bold text-lg text-slate-900 uppercase">
                  {company.companyName}
                </h4>
                <p className="text-xs text-slate-500">
                  {printSale.branchName} · Tax Invoice
                </p>
              </div>
              <button
                onClick={() => setPrintSale(null)}
                className="p-1 text-slate-400 hover:text-slate-700 no-print cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500">Invoice:</span>{' '}
                <strong className="font-mono">{printSale.invoiceNo}</strong>
              </div>
              <div className="text-right">
                <span className="text-slate-500">Date:</span> <strong>{printSale.date}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Buyer:</span>{' '}
                <strong>{printSale.customerName}</strong>
              </div>
            </div>
            <div className="border-y border-slate-200 py-3 text-xs space-y-1.5">
              <div className="flex justify-between font-semibold text-slate-900">
                <span>{printSale.itemName}</span>
                <span className="font-mono tabular-nums">{formatINR(printSale.totalAmount, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-mono">
                <span>
                  {formatInt(printSale.birdsCount)} pcs · {formatWeight(printSale.weightKg)} kg @{' '}
                  {formatINR(printSale.rate, sym)}
                </span>
                <span>
                  {printSale.paymentStatus} ({printSale.paymentMethod})
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center text-sm font-bold">
              <span>Net Payable</span>
              <span className="font-mono tabular-nums text-lg text-[#3651D4]">
                {formatINR(printSale.totalAmount, sym)}
              </span>
            </div>
            <div className="flex gap-2 pt-2 no-print">
              <button
                onClick={() => window.print()}
                className="flex-1 h-10 bg-[#3651D4] hover:bg-[#2A42B8] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Invoice
              </button>
              <button
                onClick={() => setPrintSale(null)}
                className="px-4 h-10 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 2. RETAIL POS ====================
interface POSCartLine {
  id: string;
  itemId: string;
  itemName: string;
  itemCategory: 'Live' | 'Processed' | 'Feed' | 'Medicine' | 'Supplies';
  birdsCount: number;
  weightKg: number;
  rate: number;
  total: number;
}

export const RetailPOSView: React.FC = () => {
  const {
    company,
    branches,
    items,
    dailyRates,
    sales,
    activeBranchForEntry,
    isAdmin,
    addSale,
    notify,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  const [branchId, setBranchId] = useState(activeBranchForEntry?.id || branches[0]?.id || '');
  const effectiveBranchId = isAdmin ? branchId || branches[0]?.id || '' : activeBranchForEntry?.id || '';

  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id || '');
  const [weightKg, setWeightKg] = useState('1.5');
  const [birdsCount, setBirdsCount] = useState('1');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [cart, setCart] = useState<POSCartLine[]>([]);
  const [checkingOut, setCheckingOut] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{
    lines: POSCartLine[];
    total: number;
    customer: string;
    method: string;
    branchName: string;
  } | null>(null);

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0];
  const liveRetailRate = selectedItem
    ? getEffectiveRate(dailyRates, items, selectedItem.id, effectiveBranchId, 'retail')
    : 0;

  const addToCart = () => {
    if (!selectedItem) return;
    const wt = Number(weightKg) || 0;
    const birds = Number(birdsCount) || 0;
    if (wt <= 0) {
      notify('Enter weight in kg to add to bill.', 'error');
      return;
    }
    const lineTotal = Math.round(wt * liveRetailRate * 100) / 100;
    setCart((prev) => [
      ...prev,
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        itemCategory: selectedItem.category,
        birdsCount: birds,
        weightKg: wt,
        rate: liveRetailRate,
        total: lineTotal,
      },
    ]);
  };

  const cartTotal = cart.reduce((sum, l) => sum + l.total, 0);

  const handleCheckout = async () => {
    if (!effectiveBranchId || cart.length === 0) return;
    setCheckingOut(true);
    try {
      const today = todayISO();
      for (const line of cart) {
        await addSale({
          date: today,
          channel: 'retail_pos',
          branchId: effectiveBranchId,
          partyId: '',
          customerName: customerName.trim() || 'Walk-in Customer',
          itemId: line.itemId,
          itemName: line.itemName,
          itemCategory: line.itemCategory,
          birdsCount: line.birdsCount,
          weightKg: line.weightKg,
          rate: line.rate,
          totalAmount: line.total,
          paidAmount: line.total,
          paymentStatus: 'Paid',
          paymentMethod,
          notes: 'Retail POS Counter Sale',
        });
      }
      const bName = branches.find((b) => b.id === effectiveBranchId)?.name || 'Counter';
      setLastReceipt({
        lines: [...cart],
        total: cartTotal,
        customer: customerName.trim() || 'Walk-in Customer',
        method: paymentMethod,
        branchName: bName,
      });
      setCart([]);
      setCustomerName('Walk-in Customer');
    } finally {
      setCheckingOut(false);
    }
  };

  const todayPosSales = useMemo(
    () =>
      sales
        .filter(
          (s) =>
            s.channel === 'retail_pos' &&
            s.date === todayISO() &&
            (!effectiveBranchId || s.branchId === effectiveBranchId)
        )
        .slice(0, 6),
    [sales, effectiveBranchId]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <Store className="w-6 h-6 text-[#2563EB]" />
            <span>Retail POS Counter</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Fast walk-in billing with live retail rates and real-time branch stock deduction.
          </p>
        </div>

        {isAdmin && (
          <select
            value={effectiveBranchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                POS Counter: {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Item Tile Grid & Weight Scale Entry */}
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-display font-bold text-sm text-slate-800 mb-3.5">
              1. Tap Poultry Item (Live Retail Rate)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {items
                .filter((i) => i.category === 'Live' || i.category === 'Processed')
                .map((it) => {
                  const r = getEffectiveRate(dailyRates, items, it.id, effectiveBranchId, 'retail');
                  const active = (selectedItem?.id || '') === it.id;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setSelectedItemId(it.id)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                      }`}
                    >
                      <div className="text-xs font-bold truncate">{it.name}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {it.category}
                      </div>
                      <div className="mt-2 font-mono tabular-nums font-bold text-base">
                        {formatINR(r, sym)}
                        <span className="text-[11px] font-normal">/{it.unit}</span>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-slate-800">
              2. Enter Weight & Birds for{' '}
              <span className="text-[#2563EB]">{selectedItem?.name}</span>
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-base font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Birds (pcs)
                </label>
                <input
                  type="number"
                  min="0"
                  value={birdsCount}
                  onChange={(e) => setBirdsCount(e.target.value)}
                  className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums text-base font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Line Total</label>
                <div className="h-11 px-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-end font-mono tabular-nums font-bold text-[#2563EB] text-base">
                  {formatINR((Number(weightKg) || 0) * liveRetailRate, sym)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {['0.5', '1', '1.5', '2', '5'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWeightKg(preset)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
                  >
                    {preset} kg
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={addToCart}
                className="h-10 px-5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add to Bill
              </button>
            </div>
          </div>

          {/* Recent Today POS Sales */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-display font-bold text-sm text-slate-800 mb-3">
              Today&apos;s Counter Bills ({todayPosSales.length})
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {todayPosSales.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-semibold text-slate-900">{s.invoiceNo}</span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-700">
                      {s.itemName} ({formatWeight(s.weightKg)} kg)
                    </span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-emerald-700">
                    {formatINR(s.totalAmount, sym)} · {s.paymentMethod}
                  </div>
                </div>
              ))}
              {todayPosSales.length === 0 && (
                <p className="py-4 text-center text-slate-400">No counter bills yet today.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Active POS Bill Cart */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between h-fit space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#2563EB]" />
                <h3 className="font-display font-bold text-base text-slate-900">Current Bill</h3>
              </div>
              <span className="text-xs font-mono text-slate-500">{cart.length} items</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {cart.map((line) => (
                <div key={line.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{line.itemName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {line.birdsCount} pcs · {formatWeight(line.weightKg)} kg @ {sym}
                      {line.rate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {formatINR(line.total, sym)}
                    </span>
                    <button
                      onClick={() => setCart((prev) => prev.filter((x) => x.id !== line.id))}
                      className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="py-10 text-center text-slate-400 text-xs">
                  Select an item and click &ldquo;Add to Bill&rdquo; to start checkout.
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-200 pt-4">
            <div className="grid grid-cols-3 gap-2">
              {(['Cash', 'UPI', 'Bank Transfer'] as PaymentMethod[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMethod(mode)}
                  className={`h-9 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    paymentMethod === mode
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">Grand Total</span>
              <span className="font-display font-extrabold text-2xl font-mono tabular-nums text-slate-900">
                {formatINR(cartTotal, sym)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0 || checkingOut}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{checkingOut ? 'Completing Sale...' : 'Complete Sale & Print Receipt'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Thermal Receipt Preview */}
      {lastReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 space-y-4 shadow-xl">
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <h4 className="font-display font-bold text-base uppercase text-slate-900">
                {company.companyName}
              </h4>
              <p className="text-xs text-slate-500">{lastReceipt.branchName}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {todayISO()} · {lastReceipt.customer}
              </p>
            </div>
            <div className="space-y-1.5 text-xs font-mono">
              {lastReceipt.lines.map((l) => (
                <div key={l.id} className="flex justify-between">
                  <span>
                    {l.itemName} ({l.weightKg}kg)
                  </span>
                  <span>{formatINR(l.total, sym)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed border-slate-300 pt-3 flex justify-between font-bold text-sm">
              <span>PAID ({lastReceipt.method})</span>
              <span className="font-mono tabular-nums">{formatINR(lastReceipt.total, sym)}</span>
            </div>
            <div className="flex gap-2 pt-2 no-print">
              <button
                onClick={() => window.print()}
                className="flex-1 h-10 bg-[#3651D4] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <button
                onClick={() => setLastReceipt(null)}
                className="px-4 h-10 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
