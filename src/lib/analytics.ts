import {
  Branch,
  DailyRate,
  Party,
  PoultryItem,
  ProcessingBatch,
  Purchase,
  Sale,
  StockTransfer,
  Voucher,
} from '../types';
import { daysAgoISO, todayISO } from './format';

export interface ItemStockRow {
  itemId: string;
  itemName: string;
  category: string;
  birds: number;
  weightKg: number;
  rate: number;
  valuation: number;
}

export interface BranchStockRow {
  branchId: string;
  branchName: string;
  branchCode: string;
  liveBirds: number;
  totalWeightKg: number;
  valuation: number;
  todayRevenue: number;
}

export interface DashboardMetrics {
  todayRevenue: number;
  liveBirdsStock: number;
  totalStockWeightKg: number;
  stockValuation: number;
  salesTrend: { date: string; label: string; revenue: number; wholesale: number; retail: number }[];
  inventoryDistribution: { name: string; weightKg: number; valuation: number; birds: number }[];
  itemStockRows: ItemStockRow[];
  branchStockRows: BranchStockRow[];
}

export function getEffectiveRate(
  dailyRates: DailyRate[],
  items: PoultryItem[],
  itemId: string,
  branchId: string,
  mode: 'wholesale' | 'retail' | 'purchase'
): number {
  const branchRates = dailyRates
    .filter((r) => r.isActive && r.itemId === itemId && r.branchId === branchId)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (branchRates.length > 0) {
    const r = branchRates[0];
    return mode === 'wholesale' ? r.wholesaleRate : mode === 'retail' ? r.retailRate : r.purchaseRate;
  }
  const globalRates = dailyRates
    .filter((r) => r.isActive && r.itemId === itemId && r.branchId === 'ALL')
    .sort((a, b) => b.date.localeCompare(a.date));
  if (globalRates.length > 0) {
    const r = globalRates[0];
    return mode === 'wholesale' ? r.wholesaleRate : mode === 'retail' ? r.retailRate : r.purchaseRate;
  }
  const item = items.find((i) => i.id === itemId);
  if (!item) return 0;
  if (mode === 'purchase') return Math.round(item.defaultRate * 0.78 * 100) / 100;
  if (mode === 'retail') return Math.round(item.defaultRate * 1.12 * 100) / 100;
  return item.defaultRate;
}

export function computeDashboardMetrics(params: {
  branches: Branch[];
  items: PoultryItem[];
  dailyRates: DailyRate[];
  sales: Sale[];
  purchases: Purchase[];
  processing: ProcessingBatch[];
  transfers: StockTransfer[];
  selectedBranchId: string; // 'ALL' or specific branchId
}): DashboardMetrics {
  const {
    branches,
    items,
    dailyRates,
    sales,
    purchases,
    processing,
    transfers,
    selectedBranchId,
  } = params;

  const today = todayISO();
  const visibleBranches =
    selectedBranchId === 'ALL'
      ? branches
      : branches.filter((b) => b.id === selectedBranchId);

  const scopedSales =
    selectedBranchId === 'ALL'
      ? sales
      : sales.filter((s) => s.branchId === selectedBranchId);
  const scopedPurchases =
    selectedBranchId === 'ALL'
      ? purchases
      : purchases.filter((p) => p.branchId === selectedBranchId);
  const scopedProcessing =
    selectedBranchId === 'ALL'
      ? processing
      : processing.filter((pr) => pr.branchId === selectedBranchId);
  const scopedTransfers =
    selectedBranchId === 'ALL'
      ? transfers
      : transfers.filter(
          (t) =>
            (t.direction === 'outgoing' && t.fromBranchId === selectedBranchId) ||
            (t.direction === 'incoming' && t.toBranchId === selectedBranchId)
        );

  const todayRevenue = scopedSales
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + s.totalAmount, 0);

  // Per-item stock ledger
  const liveItem = items.find((i) => i.category === 'Live') || items[0];
  const itemMap = new Map<string, ItemStockRow>();

  for (const item of items) {
    const rate = getEffectiveRate(
      dailyRates,
      items,
      item.id,
      selectedBranchId === 'ALL' ? 'ALL' : selectedBranchId,
      'purchase'
    );
    itemMap.set(item.id, {
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      birds: 0,
      weightKg: 0,
      rate: rate || item.defaultRate,
      valuation: 0,
    });
  }

  // Opening branch stock goes into primary Live item
  const openingBirds = visibleBranches.reduce((sum, b) => sum + (b.openingBirds || 0), 0);
  const openingWeight = visibleBranches.reduce((sum, b) => sum + (b.openingWeightKg || 0), 0);
  if (liveItem && itemMap.has(liveItem.id)) {
    const row = itemMap.get(liveItem.id)!;
    row.birds += openingBirds;
    row.weightKg += openingWeight;
  }

  // Add Purchases
  for (const p of scopedPurchases) {
    const row = itemMap.get(p.itemId) || {
      itemId: p.itemId,
      itemName: p.itemName,
      category: p.itemCategory,
      birds: 0,
      weightKg: 0,
      rate: p.rate,
      valuation: 0,
    };
    row.birds += p.birdsCount || 0;
    row.weightKg += p.weightKg || (p.unit === 'kg' ? p.quantity : 0);
    itemMap.set(p.itemId, row);
  }

  // Subtract Sales
  for (const s of scopedSales) {
    const row = itemMap.get(s.itemId);
    if (row) {
      row.birds -= s.birdsCount || 0;
      row.weightKg -= s.weightKg || 0;
    }
  }

  // Processing: deduct live input, add processed output
  for (const pr of scopedProcessing) {
    const inRow = itemMap.get(pr.inputItemId);
    if (inRow) {
      inRow.birds -= pr.inputBirds || 0;
      inRow.weightKg -= pr.inputWeightKg || 0;
    }
    const outRow = itemMap.get(pr.outputItemId);
    if (outRow) {
      outRow.weightKg += pr.outputWeightKg || 0;
    }
  }

  // Transfers: when scoped to a single branch, deduct outgoing (not cancelled), add incoming (received)
  if (selectedBranchId !== 'ALL') {
    for (const tr of scopedTransfers) {
      if (tr.status === 'cancelled') continue;
      const row = itemMap.get(tr.itemId);
      if (!row) continue;
      if (tr.direction === 'outgoing' && tr.fromBranchId === selectedBranchId) {
        row.birds -= tr.birdsCount || 0;
        row.weightKg -= tr.weightKg || 0;
      } else if (
        tr.direction === 'incoming' &&
        tr.toBranchId === selectedBranchId &&
        tr.status === 'received'
      ) {
        row.birds += tr.birdsCount || 0;
        row.weightKg += tr.weightKg || 0;
      }
    }
  }

  const itemStockRows: ItemStockRow[] = Array.from(itemMap.values()).map((row) => {
    const clampedBirds = Math.max(0, Math.round(row.birds));
    const clampedWeight = Math.max(0, Math.round(row.weightKg * 100) / 100);
    const valuation = Math.round(clampedWeight * (row.rate || 0) * 100) / 100;
    return {
      ...row,
      birds: clampedBirds,
      weightKg: clampedWeight,
      valuation,
    };
  });

  const liveBirdsStock = itemStockRows
    .filter((r) => r.category === 'Live')
    .reduce((sum, r) => sum + r.birds, 0);
  const totalStockWeightKg =
    Math.round(itemStockRows.reduce((sum, r) => sum + r.weightKg, 0) * 100) / 100;
  const stockValuation =
    Math.round(itemStockRows.reduce((sum, r) => sum + r.valuation, 0) * 100) / 100;

  // 14-day Sales Trend
  const salesTrend: DashboardMetrics['salesTrend'] = [];
  for (let i = 13; i >= 0; i--) {
    const iso = daysAgoISO(i);
    const d = new Date(iso + 'T00:00:00');
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const daySales = scopedSales.filter((s) => s.date === iso);
    const wholesale = daySales
      .filter((s) => s.channel === 'wholesale')
      .reduce((sum, s) => sum + s.totalAmount, 0);
    const retail = daySales
      .filter((s) => s.channel === 'retail_pos')
      .reduce((sum, s) => sum + s.totalAmount, 0);
    salesTrend.push({
      date: iso,
      label,
      revenue: Math.round((wholesale + retail) * 100) / 100,
      wholesale: Math.round(wholesale * 100) / 100,
      retail: Math.round(retail * 100) / 100,
    });
  }

  // Inventory Distribution for Donut Chart
  const inventoryDistribution = itemStockRows
    .filter((r) => r.weightKg > 0 || r.birds > 0)
    .map((r) => ({
      name: r.itemName,
      weightKg: r.weightKg,
      valuation: r.valuation,
      birds: r.birds,
    }))
    .sort((a, b) => b.weightKg - a.weightKg);

  // Per-Branch Stock Comparison
  const branchStockRows: BranchStockRow[] = visibleBranches.map((br) => {
    const bSales = sales.filter((s) => s.branchId === br.id);
    const bPurchases = purchases.filter((p) => p.branchId === br.id);
    const bProc = processing.filter((pr) => pr.branchId === br.id);
    const bTrans = transfers.filter(
      (t) =>
        (t.direction === 'outgoing' && t.fromBranchId === br.id) ||
        (t.direction === 'incoming' && t.toBranchId === br.id)
    );

    let bBirds = br.openingBirds || 0;
    let bWeight = br.openingWeightKg || 0;

    for (const p of bPurchases) {
      bBirds += p.birdsCount || 0;
      bWeight += p.weightKg || 0;
    }
    for (const s of bSales) {
      bBirds -= s.birdsCount || 0;
      bWeight -= s.weightKg || 0;
    }
    for (const pr of bProc) {
      bBirds -= pr.inputBirds || 0;
      bWeight -= pr.wastageWeightKg || 0;
    }
    for (const tr of bTrans) {
      if (tr.status === 'cancelled') continue;
      if (tr.direction === 'outgoing' && tr.fromBranchId === br.id) {
        bBirds -= tr.birdsCount || 0;
        bWeight -= tr.weightKg || 0;
      } else if (tr.direction === 'incoming' && tr.toBranchId === br.id && tr.status === 'received') {
        bBirds += tr.birdsCount || 0;
        bWeight += tr.weightKg || 0;
      }
    }

    const avgRate = liveItem
      ? getEffectiveRate(dailyRates, items, liveItem.id, br.id, 'purchase')
      : 120;
    const clampedWeight = Math.max(0, Math.round(bWeight * 100) / 100);
    return {
      branchId: br.id,
      branchName: br.name,
      branchCode: br.code,
      liveBirds: Math.max(0, Math.round(bBirds)),
      totalWeightKg: clampedWeight,
      valuation: Math.round(clampedWeight * avgRate * 100) / 100,
      todayRevenue: bSales
        .filter((s) => s.date === today)
        .reduce((sum, s) => sum + s.totalAmount, 0),
    };
  });

  return {
    todayRevenue,
    liveBirdsStock,
    totalStockWeightKg,
    stockValuation,
    salesTrend,
    inventoryDistribution,
    itemStockRows,
    branchStockRows,
  };
}

export interface DayBookEntry {
  id: string;
  date: string;
  refNo: string;
  type: 'Wholesale' | 'Retail POS' | 'Purchase' | 'Receipt' | 'Payment' | 'Processing' | 'Transfer';
  branchName: string;
  particulars: string;
  paymentMode: string;
  debit: number;
  credit: number;
}

export function buildDayBook(params: {
  sales: Sale[];
  purchases: Purchase[];
  vouchers: Voucher[];
  processing: ProcessingBatch[];
  transfers: StockTransfer[];
}): DayBookEntry[] {
  const entries: DayBookEntry[] = [];

  for (const s of params.sales) {
    entries.push({
      id: `sale_${s.id}`,
      date: s.date,
      refNo: s.invoiceNo,
      type: s.channel === 'wholesale' ? 'Wholesale' : 'Retail POS',
      branchName: s.branchName,
      particulars: `${s.customerName} — ${s.itemName} (${s.birdsCount} pcs / ${s.weightKg} kg)`,
      paymentMode: `${s.paymentMethod} (${s.paymentStatus})`,
      debit: 0,
      credit: s.totalAmount,
    });
  }

  for (const p of params.purchases) {
    entries.push({
      id: `purch_${p.id}`,
      date: p.date,
      refNo: p.billNo,
      type: 'Purchase',
      branchName: p.branchName,
      particulars: `${p.supplierName} — ${p.itemName} (${p.birdsCount} pcs / ${p.weightKg} kg)`,
      paymentMode: `${p.paymentMethod} (${p.paymentStatus})`,
      debit: p.totalAmount,
      credit: 0,
    });
  }

  for (const v of params.vouchers) {
    entries.push({
      id: `vch_${v.id}`,
      date: v.date,
      refNo: v.voucherNo,
      type: v.voucherType === 'receipt' ? 'Receipt' : 'Payment',
      branchName: v.branchName,
      particulars: `${v.partyName} · ${v.accountLedger}`,
      paymentMode: v.paymentMethod,
      debit: v.voucherType === 'payment' ? v.amount : 0,
      credit: v.voucherType === 'receipt' ? v.amount : 0,
    });
  }

  for (const pr of params.processing) {
    entries.push({
      id: `proc_${pr.id}`,
      date: pr.date,
      refNo: pr.batchNo,
      type: 'Processing',
      branchName: pr.branchName,
      particulars: `${pr.inputBirds} pcs (${pr.inputWeightKg} kg) → ${pr.outputItemName} ${pr.outputWeightKg} kg (${pr.yieldPercent}% yield)`,
      paymentMode: 'Inventory',
      debit: 0,
      credit: 0,
    });
  }

  // Deduplicate transfers by transferNo + direction === 'outgoing'
  const seenTransfers = new Set<string>();
  for (const tr of params.transfers) {
    if (seenTransfers.has(tr.transferNo)) continue;
    seenTransfers.add(tr.transferNo);
    entries.push({
      id: `tr_${tr.id}`,
      date: tr.date,
      refNo: tr.transferNo,
      type: 'Transfer',
      branchName: `${tr.fromBranchName} → ${tr.toBranchName}`,
      particulars: `${tr.itemName} (${tr.birdsCount} pcs / ${tr.weightKg} kg) — ${tr.status}`,
      paymentMode: 'Inter-Branch',
      debit: 0,
      credit: 0,
    });
  }

  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

export interface ChartAccount {
  code: string;
  name: string;
  group: 'Assets' | 'Liabilities' | 'Income' | 'Expenses';
  balance: number;
  side: 'Dr' | 'Cr';
}

export function buildChartOfAccounts(params: {
  sales: Sale[];
  purchases: Purchase[];
  vouchers: Voucher[];
  stockValuation: number;
}): ChartAccount[] {
  const { sales, purchases, vouchers, stockValuation } = params;

  const cashIn =
    sales.filter((s) => s.paymentMethod === 'Cash').reduce((a, s) => a + s.paidAmount, 0) +
    vouchers
      .filter((v) => v.voucherType === 'receipt' && v.paymentMethod === 'Cash')
      .reduce((a, v) => a + v.amount, 0);
  const cashOut =
    purchases.filter((p) => p.paymentMethod === 'Cash').reduce((a, p) => a + p.paidAmount, 0) +
    vouchers
      .filter((v) => v.voucherType === 'payment' && v.paymentMethod === 'Cash')
      .reduce((a, v) => a + v.amount, 0);

  const bankIn =
    sales
      .filter((s) => s.paymentMethod === 'UPI' || s.paymentMethod === 'Bank Transfer')
      .reduce((a, s) => a + s.paidAmount, 0) +
    vouchers
      .filter(
        (v) =>
          v.voucherType === 'receipt' &&
          (v.paymentMethod === 'UPI' || v.paymentMethod === 'Bank Transfer')
      )
      .reduce((a, v) => a + v.amount, 0);
  const bankOut =
    purchases
      .filter((p) => p.paymentMethod === 'UPI' || p.paymentMethod === 'Bank Transfer')
      .reduce((a, p) => a + p.paidAmount, 0) +
    vouchers
      .filter(
        (v) =>
          v.voucherType === 'payment' &&
          (v.paymentMethod === 'UPI' || v.paymentMethod === 'Bank Transfer')
      )
      .reduce((a, v) => a + v.amount, 0);

  const receivables = Math.max(
    0,
    sales.reduce((a, s) => a + (s.totalAmount - s.paidAmount), 0) -
      vouchers
        .filter((v) => v.voucherType === 'receipt' && v.partyId)
        .reduce((a, v) => a + v.amount, 0)
  );
  const payables = Math.max(
    0,
    purchases.reduce((a, p) => a + (p.totalAmount - p.paidAmount), 0) -
      vouchers
        .filter((v) => v.voucherType === 'payment' && v.partyId)
        .reduce((a, v) => a + v.amount, 0)
  );

  const wholesaleRevenue = sales
    .filter((s) => s.channel === 'wholesale')
    .reduce((a, s) => a + s.totalAmount, 0);
  const retailRevenue = sales
    .filter((s) => s.channel === 'retail_pos')
    .reduce((a, s) => a + s.totalAmount, 0);
  const purchaseCost = purchases.reduce((a, p) => a + p.totalAmount, 0);
  const operatingExpenses = vouchers
    .filter((v) => v.voucherType === 'payment' && !v.partyId)
    .reduce((a, v) => a + v.amount, 0);

  return [
    { code: '1001', name: 'Cash-in-Hand', group: 'Assets', balance: cashIn - cashOut, side: 'Dr' },
    { code: '1002', name: 'Bank & UPI Accounts', group: 'Assets', balance: bankIn - bankOut, side: 'Dr' },
    { code: '1100', name: 'Accounts Receivable (Buyers)', group: 'Assets', balance: receivables, side: 'Dr' },
    { code: '1200', name: 'Poultry Inventory Stock', group: 'Assets', balance: stockValuation, side: 'Dr' },
    { code: '2001', name: 'Accounts Payable (Suppliers)', group: 'Liabilities', balance: payables, side: 'Cr' },
    { code: '4001', name: 'Wholesale Chicken Sales', group: 'Income', balance: wholesaleRevenue, side: 'Cr' },
    { code: '4002', name: 'Retail POS Sales', group: 'Income', balance: retailRevenue, side: 'Cr' },
    { code: '5001', name: 'Live Birds & Feed Purchases', group: 'Expenses', balance: purchaseCost, side: 'Dr' },
    { code: '5002', name: 'Branch Operating Expenses', group: 'Expenses', balance: operatingExpenses, side: 'Dr' },
  ];
}

export interface PartyStatementRow {
  date: string;
  refNo: string;
  type: string;
  particulars: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export function buildPartyStatement(params: {
  party: Party;
  sales: Sale[];
  purchases: Purchase[];
  vouchers: Voucher[];
}): { rows: PartyStatementRow[]; closingBalance: number } {
  const raw: Omit<PartyStatementRow, 'runningBalance'>[] = [];

  for (const s of params.sales.filter((x) => x.partyId === params.party.id)) {
    raw.push({
      date: s.date,
      refNo: s.invoiceNo,
      type: 'Sale Invoice',
      particulars: `${s.itemName} (${s.birdsCount} pcs / ${s.weightKg} kg @ ${s.rate})`,
      debit: s.totalAmount,
      credit: s.paidAmount,
    });
  }

  for (const p of params.purchases.filter((x) => x.partyId === params.party.id)) {
    raw.push({
      date: p.date,
      refNo: p.billNo,
      type: 'Purchase Bill',
      particulars: `${p.itemName} (${p.birdsCount} pcs / ${p.weightKg} kg @ ${p.rate})`,
      debit: p.paidAmount,
      credit: p.totalAmount,
    });
  }

  for (const v of params.vouchers.filter((x) => x.partyId === params.party.id)) {
    raw.push({
      date: v.date,
      refNo: v.voucherNo,
      type: v.voucherType === 'receipt' ? 'Receipt Voucher' : 'Payment Voucher',
      particulars: `${v.paymentMethod} · ${v.notes || v.accountLedger}`,
      debit: v.voucherType === 'payment' ? v.amount : 0,
      credit: v.voucherType === 'receipt' ? v.amount : 0,
    });
  }

  raw.sort((a, b) => a.date.localeCompare(b.date));

  let running = params.party.openingBalance || 0;
  const rows: PartyStatementRow[] = raw.map((r) => {
    running = Math.round((running + r.debit - r.credit) * 100) / 100;
    return { ...r, runningBalance: running };
  });

  return { rows, closingBalance: running };
}
