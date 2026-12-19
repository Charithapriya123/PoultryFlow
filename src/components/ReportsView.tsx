import React, { useMemo, useState } from 'react';
import { Download, Printer, Search, Calendar } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import {
  buildChartOfAccounts,
  buildDayBook,
  buildPartyStatement,
  computeDashboardMetrics,
} from '../lib/analytics';
import {
  daysAgoISO,
  exportToCSV,
  formatINR,
  formatInt,
  formatWeight,
  todayISO,
} from '../lib/format';
import { ReportRoute } from '../types';

const REPORT_TITLES: Record<ReportRoute, { title: string; subtitle: string }> = {
  day_book: {
    title: 'Day Book',
    subtitle: 'Chronological register of all real-time sales, purchases, vouchers, processing, and transfers.',
  },
  sales_report: {
    title: 'Sales Report',
    subtitle: 'Detailed wholesale and retail POS sales analytics with birds count, weight, and collection totals.',
  },
  purchase_report: {
    title: 'Purchase Report',
    subtitle: 'Supplier bill register with purchased birds, weight, rates, and payment status.',
  },
  item_wise: {
    title: 'Item-Wise Report',
    subtitle: 'Aggregated performance by poultry item across sales, purchases, average rates, and current stock.',
  },
  processing_report: {
    title: 'Processing Report',
    subtitle: 'Live-to-dressed dressing line efficiency, yield percentages, and shrinkage/wastage tracking.',
  },
  transfer_report: {
    title: 'Transfer Report',
    subtitle: 'Inter-branch stock dispatch and arrival reconciliation across all hubs and outlets.',
  },
  voucher_report: {
    title: 'Voucher Report',
    subtitle: 'Cashflow summary of receipts and payments grouped by Cash, UPI, and Bank Transfer.',
  },
  chart_of_accounts: {
    title: 'Chart of Accounts',
    subtitle: 'Real-time summary of Assets, Liabilities, Income, and Expenses derived from live ERP operations.',
  },
  ledger_statement: {
    title: 'Ledger Statement',
    subtitle: 'Running debit/credit transaction ledger for any selected financial account.',
  },
  account_statement: {
    title: 'Account Statement',
    subtitle: 'Party-wise customer or supplier statement showing opening balance, invoices, settlements, and closing due.',
  },
  inventory_stock: {
    title: 'Inventory Stock',
    subtitle: 'Current live birds count, dressed stock weight, and market valuation across items and branches.',
  },
};

export const ReportsView: React.FC<{ report: ReportRoute }> = ({ report }) => {
  const {
    company,
    branches,
    items,
    parties,
    dailyRates,
    sales,
    purchases,
    processing,
    transfers,
    vouchers,
    selectedBranchId,
    setSelectedBranchId,
    isAdmin,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  const [dateFrom, setDateFrom] = useState(daysAgoISO(30));
  const [dateTo, setDateTo] = useState(todayISO());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLedger, setSelectedLedger] = useState('Cash-in-Hand');
  const [selectedPartyId, setSelectedPartyId] = useState(parties[0]?.id || '');

  const inRange = (d: string) => d >= dateFrom && d <= dateTo;
  const branchMatch = (bId: string) => selectedBranchId === 'ALL' || bId === selectedBranchId;
  const q = searchTerm.trim().toLowerCase();

  const fSales = useMemo(
    () =>
      sales.filter(
        (s) =>
          inRange(s.date) &&
          branchMatch(s.branchId) &&
          (!q ||
            s.customerName.toLowerCase().includes(q) ||
            s.invoiceNo.toLowerCase().includes(q) ||
            s.itemName.toLowerCase().includes(q))
      ),
    [sales, dateFrom, dateTo, selectedBranchId, q]
  );

  const fPurchases = useMemo(
    () =>
      purchases.filter(
        (p) =>
          inRange(p.date) &&
          branchMatch(p.branchId) &&
          (!q ||
            p.supplierName.toLowerCase().includes(q) ||
            p.billNo.toLowerCase().includes(q) ||
            p.itemName.toLowerCase().includes(q))
      ),
    [purchases, dateFrom, dateTo, selectedBranchId, q]
  );

  const fProcessing = useMemo(
    () =>
      processing.filter(
        (pr) =>
          inRange(pr.date) &&
          branchMatch(pr.branchId) &&
          (!q ||
            pr.batchNo.toLowerCase().includes(q) ||
            pr.inputItemName.toLowerCase().includes(q) ||
            pr.outputItemName.toLowerCase().includes(q))
      ),
    [processing, dateFrom, dateTo, selectedBranchId, q]
  );

  const fTransfers = useMemo(() => {
    const raw = transfers.filter(
      (t) =>
        inRange(t.date) &&
        (selectedBranchId === 'ALL'
          ? t.direction === 'outgoing'
          : (t.direction === 'outgoing' && t.fromBranchId === selectedBranchId) ||
            (t.direction === 'incoming' && t.toBranchId === selectedBranchId)) &&
        (!q ||
          t.transferNo.toLowerCase().includes(q) ||
          t.itemName.toLowerCase().includes(q) ||
          t.fromBranchName.toLowerCase().includes(q) ||
          t.toBranchName.toLowerCase().includes(q))
    );
    return raw;
  }, [transfers, dateFrom, dateTo, selectedBranchId, q]);

  const fVouchers = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          inRange(v.date) &&
          branchMatch(v.branchId) &&
          (!q ||
            v.voucherNo.toLowerCase().includes(q) ||
            v.partyName.toLowerCase().includes(q) ||
            v.accountLedger.toLowerCase().includes(q))
      ),
    [vouchers, dateFrom, dateTo, selectedBranchId, q]
  );

  const dayBookRows = useMemo(
    () =>
      buildDayBook({
        sales: fSales,
        purchases: fPurchases,
        vouchers: fVouchers,
        processing: fProcessing,
        transfers: fTransfers,
      }),
    [fSales, fPurchases, fVouchers, fProcessing, fTransfers]
  );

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
        selectedBranchId,
      }),
    [branches, items, dailyRates, sales, purchases, processing, transfers, selectedBranchId]
  );

  const chartOfAccounts = useMemo(
    () =>
      buildChartOfAccounts({
        sales: fSales,
        purchases: fPurchases,
        vouchers: fVouchers,
        stockValuation: metrics.stockValuation,
      }),
    [fSales, fPurchases, fVouchers, metrics.stockValuation]
  );

  const itemWiseRows = useMemo(() => {
    return items.map((it) => {
      const itSales = fSales.filter((s) => s.itemId === it.id);
      const itPurch = fPurchases.filter((p) => p.itemId === it.id);
      const stockRow = metrics.itemStockRows.find((r) => r.itemId === it.id);
      const soldWeight = itSales.reduce((a, s) => a + s.weightKg, 0);
      const soldBirds = itSales.reduce((a, s) => a + s.birdsCount, 0);
      const soldRev = itSales.reduce((a, s) => a + s.totalAmount, 0);
      const purchWeight = itPurch.reduce((a, p) => a + p.weightKg, 0);
      const purchAmt = itPurch.reduce((a, p) => a + p.totalAmount, 0);
      return {
        itemId: it.id,
        itemName: it.name,
        category: it.category,
        soldBirds,
        soldWeight,
        soldRev,
        avgSellRate: soldWeight > 0 ? soldRev / soldWeight : it.defaultRate,
        purchWeight,
        purchAmt,
        closingBirds: stockRow?.birds || 0,
        closingWeight: stockRow?.weightKg || 0,
      };
    });
  }, [items, fSales, fPurchases, metrics.itemStockRows]);

  const ledgerRows = useMemo(() => {
    const rows: { date: string; refNo: string; particulars: string; debit: number; credit: number }[] = [];
    if (selectedLedger === 'Cash-in-Hand') {
      fSales
        .filter((s) => s.paymentMethod === 'Cash' && s.paidAmount > 0)
        .forEach((s) =>
          rows.push({
            date: s.date,
            refNo: s.invoiceNo,
            particulars: `Cash Sale — ${s.customerName}`,
            debit: s.paidAmount,
            credit: 0,
          })
        );
      fPurchases
        .filter((p) => p.paymentMethod === 'Cash' && p.paidAmount > 0)
        .forEach((p) =>
          rows.push({
            date: p.date,
            refNo: p.billNo,
            particulars: `Cash Purchase — ${p.supplierName}`,
            debit: 0,
            credit: p.paidAmount,
          })
        );
      fVouchers
        .filter((v) => v.paymentMethod === 'Cash')
        .forEach((v) =>
          rows.push({
            date: v.date,
            refNo: v.voucherNo,
            particulars: `${v.voucherType === 'receipt' ? 'Receipt' : 'Payment'} — ${v.partyName}`,
            debit: v.voucherType === 'receipt' ? v.amount : 0,
            credit: v.voucherType === 'payment' ? v.amount : 0,
          })
        );
    } else if (selectedLedger === 'Bank & UPI Accounts') {
      fSales
        .filter((s) => (s.paymentMethod === 'UPI' || s.paymentMethod === 'Bank Transfer') && s.paidAmount > 0)
        .forEach((s) =>
          rows.push({
            date: s.date,
            refNo: s.invoiceNo,
            particulars: `${s.paymentMethod} Sale — ${s.customerName}`,
            debit: s.paidAmount,
            credit: 0,
          })
        );
      fPurchases
        .filter((p) => (p.paymentMethod === 'UPI' || p.paymentMethod === 'Bank Transfer') && p.paidAmount > 0)
        .forEach((p) =>
          rows.push({
            date: p.date,
            refNo: p.billNo,
            particulars: `${p.paymentMethod} Purchase — ${p.supplierName}`,
            debit: 0,
            credit: p.paidAmount,
          })
        );
      fVouchers
        .filter((v) => v.paymentMethod === 'UPI' || v.paymentMethod === 'Bank Transfer')
        .forEach((v) =>
          rows.push({
            date: v.date,
            refNo: v.voucherNo,
            particulars: `${v.paymentMethod} ${v.voucherType} — ${v.partyName}`,
            debit: v.voucherType === 'receipt' ? v.amount : 0,
            credit: v.voucherType === 'payment' ? v.amount : 0,
          })
        );
    } else if (selectedLedger === 'Sales Revenue') {
      fSales.forEach((s) =>
        rows.push({
          date: s.date,
          refNo: s.invoiceNo,
          particulars: `${s.channel === 'wholesale' ? 'Wholesale' : 'POS'} — ${s.customerName} (${s.itemName})`,
          debit: 0,
          credit: s.totalAmount,
        })
      );
    } else {
      fPurchases.forEach((p) =>
        rows.push({
          date: p.date,
          refNo: p.billNo,
          particulars: `Purchase — ${p.supplierName} (${p.itemName})`,
          debit: p.totalAmount,
          credit: 0,
        })
      );
    }

    rows.sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    return rows.map((r) => {
      running = Math.round((running + r.debit - r.credit) * 100) / 100;
      return { ...r, balance: running };
    });
  }, [selectedLedger, fSales, fPurchases, fVouchers]);

  const activeParty = parties.find((p) => p.id === selectedPartyId) || parties[0];
  const partyStatement = useMemo(() => {
    if (!activeParty) return { rows: [], closingBalance: 0 };
    return buildPartyStatement({
      party: activeParty,
      sales: fSales,
      purchases: fPurchases,
      vouchers: fVouchers,
    });
  }, [activeParty, fSales, fPurchases, fVouchers]);

  const handleExport = () => {
    switch (report) {
      case 'day_book':
        exportToCSV(
          'day_book',
          ['Date', 'Ref No', 'Type', 'Branch', 'Particulars', 'Mode', 'Debit', 'Credit'],
          dayBookRows.map((r) => [r.date, r.refNo, r.type, r.branchName, r.particulars, r.paymentMode, r.debit, r.credit])
        );
        break;
      case 'sales_report':
        exportToCSV(
          'sales_report',
          ['Date', 'Invoice', 'Channel', 'Branch', 'Customer', 'Item', 'Birds', 'WeightKg', 'Rate', 'Total', 'Paid', 'Status'],
          fSales.map((s) => [s.date, s.invoiceNo, s.channel, s.branchName, s.customerName, s.itemName, s.birdsCount, s.weightKg, s.rate, s.totalAmount, s.paidAmount, s.paymentStatus])
        );
        break;
      case 'purchase_report':
        exportToCSV(
          'purchase_report',
          ['Date', 'Bill', 'Branch', 'Supplier', 'Item', 'Birds', 'WeightKg', 'Rate', 'Total', 'Paid', 'Status'],
          fPurchases.map((p) => [p.date, p.billNo, p.branchName, p.supplierName, p.itemName, p.birdsCount, p.weightKg, p.rate, p.totalAmount, p.paidAmount, p.paymentStatus])
        );
        break;
      case 'item_wise':
        exportToCSV(
          'item_wise_report',
          ['Item', 'Category', 'SoldBirds', 'SoldWeightKg', 'SalesRevenue', 'PurchasedWeightKg', 'ClosingBirds', 'ClosingWeightKg'],
          itemWiseRows.map((r) => [r.itemName, r.category, r.soldBirds, r.soldWeight, r.soldRev, r.purchWeight, r.closingBirds, r.closingWeight])
        );
        break;
      case 'processing_report':
        exportToCSV(
          'processing_report',
          ['Date', 'Batch', 'Branch', 'InputItem', 'InputBirds', 'InputKg', 'OutputItem', 'OutputKg', 'WastageKg', 'YieldPct'],
          fProcessing.map((b) => [b.date, b.batchNo, b.branchName, b.inputItemName, b.inputBirds, b.inputWeightKg, b.outputItemName, b.outputWeightKg, b.wastageWeightKg, b.yieldPercent])
        );
        break;
      case 'transfer_report':
        exportToCSV(
          'transfer_report',
          ['Date', 'TransferNo', 'FromBranch', 'ToBranch', 'Item', 'Birds', 'WeightKg', 'Status'],
          fTransfers.map((t) => [t.date, t.transferNo, t.fromBranchName, t.toBranchName, t.itemName, t.birdsCount, t.weightKg, t.status])
        );
        break;
      case 'voucher_report':
        exportToCSV(
          'voucher_report',
          ['Date', 'VoucherNo', 'Type', 'Branch', 'Party', 'Ledger', 'Mode', 'Amount'],
          fVouchers.map((v) => [v.date, v.voucherNo, v.voucherType, v.branchName, v.partyName, v.accountLedger, v.paymentMethod, v.amount])
        );
        break;
      case 'chart_of_accounts':
        exportToCSV(
          'chart_of_accounts',
          ['Code', 'Account', 'Group', 'Side', 'Balance'],
          chartOfAccounts.map((c) => [c.code, c.name, c.group, c.side, c.balance])
        );
        break;
      case 'ledger_statement':
        exportToCSV(
          `ledger_${selectedLedger.replace(/\s+/g, '_')}`,
          ['Date', 'RefNo', 'Particulars', 'Debit', 'Credit', 'Balance'],
          ledgerRows.map((r) => [r.date, r.refNo, r.particulars, r.debit, r.credit, r.balance])
        );
        break;
      case 'account_statement':
        exportToCSV(
          `party_statement_${activeParty?.name || 'account'}`,
          ['Date', 'RefNo', 'Type', 'Particulars', 'Debit', 'Credit', 'RunningBalance'],
          partyStatement.rows.map((r) => [r.date, r.refNo, r.type, r.particulars, r.debit, r.credit, r.runningBalance])
        );
        break;
      case 'inventory_stock':
        exportToCSV(
          'inventory_stock',
          ['Item', 'Category', 'LiveBirds', 'WeightKg', 'ValuationRate', 'StockValuation'],
          metrics.itemStockRows.map((r) => [r.itemName, r.category, r.birds, r.weightKg, r.rate, r.valuation])
        );
        break;
    }
  };

  const meta = REPORT_TITLES[report];

  return (
    <div className="space-y-6">
      {/* Report Header & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900">{meta.title}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={handleExport}
            className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="h-9 px-3.5 bg-[#3651D4] hover:bg-[#2A42B8] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3 no-print">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
        </div>

        {isAdmin && (
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}

        {report === 'ledger_statement' && (
          <select
            value={selectedLedger}
            onChange={(e) => setSelectedLedger(e.target.value)}
            className="h-9 px-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-semibold text-[#3651D4]"
          >
            <option value="Cash-in-Hand">Cash-in-Hand</option>
            <option value="Bank & UPI Accounts">Bank & UPI Accounts</option>
            <option value="Sales Revenue">Sales Revenue</option>
            <option value="Purchase Cost">Purchase Cost</option>
          </select>
        )}

        {report === 'account_statement' && (
          <select
            value={activeParty?.id || ''}
            onChange={(e) => setSelectedPartyId(e.target.value)}
            className="h-9 px-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-semibold text-[#3651D4]"
          >
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.partyType})
              </option>
            ))}
          </select>
        )}

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search invoice, party, item, branch..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-9 pl-8 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Report Body */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* 1. DAY BOOK */}
        {report === 'day_book' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Date · Ref</th>
                  <th className="py-3.5 px-3">Type</th>
                  <th className="py-3.5 px-3">Branch</th>
                  <th className="py-3.5 px-3">Particulars</th>
                  <th className="py-3.5 px-3">Mode</th>
                  <th className="py-3.5 px-3 text-right">Debit ({sym})</th>
                  <th className="py-3.5 px-4 text-right">Credit ({sym})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dayBookRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{r.refNo}</div>
                      <div className="text-[11px] text-slate-400">{r.date}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">{r.type}</td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{r.branchName}</td>
                    <td className="py-3 px-3 text-slate-700">{r.particulars}</td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{r.paymentMode}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-700">
                      {r.debit > 0 ? formatINR(r.debit, sym) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {r.credit > 0 ? formatINR(r.credit, sym) : '—'}
                    </td>
                  </tr>
                ))}
                {dayBookRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No day book entries in the selected date range.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. SALES REPORT */}
        {report === 'sales_report' && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Total Sales</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatINR(fSales.reduce((a, s) => a + s.totalAmount, 0), sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Collected</div>
                <div className="font-mono tabular-nums font-bold text-base text-emerald-700 mt-0.5">
                  {formatINR(fSales.reduce((a, s) => a + s.paidAmount, 0), sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Birds Sold</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatInt(fSales.reduce((a, s) => a + s.birdsCount, 0))} pcs
                </div>
              </div>
              <div>
                <div className="text-slate-500">Weight Sold</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatWeight(fSales.reduce((a, s) => a + s.weightKg, 0))} kg
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Invoice · Date</th>
                    <th className="py-3 px-3">Channel · Branch</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Item</th>
                    <th className="py-3 px-3 text-right">Birds</th>
                    <th className="py-3 px-3 text-right">Weight</th>
                    <th className="py-3 px-3 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fSales.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{s.invoiceNo}</div>
                        <div className="text-[11px] text-slate-400">{s.date}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">
                          {s.channel === 'wholesale' ? 'Wholesale' : 'Retail POS'}
                        </div>
                        <div className="text-[11px] text-slate-400">{s.branchName}</div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{s.customerName}</td>
                      <td className="py-3 px-3 text-slate-700">{s.itemName}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatInt(s.birdsCount)}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatWeight(s.weightKg)} kg</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(s.rate, sym)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatINR(s.totalAmount, sym)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PURCHASE REPORT */}
        {report === 'purchase_report' && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Total Purchases</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatINR(fPurchases.reduce((a, p) => a + p.totalAmount, 0), sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Paid to Suppliers</div>
                <div className="font-mono tabular-nums font-bold text-base text-emerald-700 mt-0.5">
                  {formatINR(fPurchases.reduce((a, p) => a + p.paidAmount, 0), sym)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Birds Purchased</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatInt(fPurchases.reduce((a, p) => a + p.birdsCount, 0))} pcs
                </div>
              </div>
              <div>
                <div className="text-slate-500">Weight Purchased</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatWeight(fPurchases.reduce((a, p) => a + p.weightKg, 0))} kg
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Bill · Date</th>
                    <th className="py-3 px-3">Branch</th>
                    <th className="py-3 px-3">Supplier</th>
                    <th className="py-3 px-3">Item</th>
                    <th className="py-3 px-3 text-right">Birds</th>
                    <th className="py-3 px-3 text-right">Weight</th>
                    <th className="py-3 px-3 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fPurchases.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{p.billNo}</div>
                        <div className="text-[11px] text-slate-400">{p.date}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{p.branchName}</td>
                      <td className="py-3 px-3 font-medium text-slate-900">{p.supplierName}</td>
                      <td className="py-3 px-3 text-slate-700">{p.itemName}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatInt(p.birdsCount)}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatWeight(p.weightKg)} {p.unit}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(p.rate, sym)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatINR(p.totalAmount, sym)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. ITEM-WISE REPORT */}
        {report === 'item_wise' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Item · Category</th>
                  <th className="py-3.5 px-3 text-right">Purchased Wt</th>
                  <th className="py-3.5 px-3 text-right">Sold Birds</th>
                  <th className="py-3.5 px-3 text-right">Sold Weight</th>
                  <th className="py-3.5 px-3 text-right">Avg Sell Rate</th>
                  <th className="py-3.5 px-3 text-right">Sales Revenue</th>
                  <th className="py-3.5 px-4 text-right">Closing Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemWiseRows.map((r) => (
                  <tr key={r.itemId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{r.itemName}</div>
                      <div className="text-[11px] text-slate-400">{r.category}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatWeight(r.purchWeight)} kg</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatInt(r.soldBirds)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatWeight(r.soldWeight)} kg</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(r.avgSellRate, sym)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                      {formatINR(r.soldRev, sym)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatInt(r.closingBirds)} pcs · {formatWeight(r.closingWeight)} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. PROCESSING REPORT */}
        {report === 'processing_report' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Batch · Date</th>
                  <th className="py-3.5 px-3">Branch</th>
                  <th className="py-3.5 px-3">Conversion</th>
                  <th className="py-3.5 px-3 text-right">Input Live</th>
                  <th className="py-3.5 px-3 text-right">Output Dressed</th>
                  <th className="py-3.5 px-3 text-right">Wastage</th>
                  <th className="py-3.5 px-4 text-right">Yield %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fProcessing.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-slate-900">{b.batchNo}</div>
                      <div className="text-[11px] text-slate-400">{b.date}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">{b.branchName}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {b.inputItemName} → {b.outputItemName}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatInt(b.inputBirds)} pcs · {formatWeight(b.inputWeightKg)} kg
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatWeight(b.outputWeightKg)} kg
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700">
                      {formatWeight(b.wastageWeightKg)} kg
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                      {b.yieldPercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. TRANSFER REPORT */}
        {report === 'transfer_report' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Transfer · Date</th>
                  <th className="py-3.5 px-3">From Branch</th>
                  <th className="py-3.5 px-3">To Branch</th>
                  <th className="py-3.5 px-3">Item</th>
                  <th className="py-3.5 px-3 text-right">Birds</th>
                  <th className="py-3.5 px-3 text-right">Weight</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fTransfers.map((t) => (
                  <tr key={`${t.direction}_${t.id}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-slate-900">{t.transferNo}</div>
                      <div className="text-[11px] text-slate-400">{t.date}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{t.fromBranchName}</td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{t.toBranchName}</td>
                    <td className="py-3 px-3 text-slate-700">{t.itemName}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatInt(t.birdsCount)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatWeight(t.weightKg)} kg</td>
                    <td className="py-3 px-4 text-right font-semibold uppercase text-[11px]">
                      {t.status.replace('_', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. VOUCHER REPORT */}
        {report === 'voucher_report' && (
          <div>
            <div className="grid grid-cols-3 gap-4 p-5 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Total Receipts</div>
                <div className="font-mono tabular-nums font-bold text-base text-emerald-700 mt-0.5">
                  {formatINR(
                    fVouchers.filter((v) => v.voucherType === 'receipt').reduce((a, v) => a + v.amount, 0),
                    sym
                  )}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Payments</div>
                <div className="font-mono tabular-nums font-bold text-base text-rose-700 mt-0.5">
                  {formatINR(
                    fVouchers.filter((v) => v.voucherType === 'payment').reduce((a, v) => a + v.amount, 0),
                    sym
                  )}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Net Voucher Cashflow</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-0.5">
                  {formatINR(
                    fVouchers.reduce((a, v) => a + (v.voucherType === 'receipt' ? v.amount : -v.amount), 0),
                    sym
                  )}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Voucher · Date</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Branch</th>
                    <th className="py-3 px-3">Party / Ledger</th>
                    <th className="py-3 px-3">Mode</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-slate-900">{v.voucherNo}</div>
                        <div className="text-[11px] text-slate-400">{v.date}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold uppercase text-[11px]">{v.voucherType}</td>
                      <td className="py-3 px-3 text-slate-600">{v.branchName}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{v.partyName}</div>
                        <div className="text-[11px] text-slate-400">{v.accountLedger}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{v.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                        {formatINR(v.amount, sym)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. CHART OF ACCOUNTS */}
        {report === 'chart_of_accounts' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-3">Account Ledger</th>
                  <th className="py-3.5 px-3">Group</th>
                  <th className="py-3.5 px-3 text-center">Normal Side</th>
                  <th className="py-3.5 px-4 text-right">Live Balance ({sym})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chartOfAccounts.map((acc) => (
                  <tr key={acc.code} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-600">{acc.code}</td>
                    <td className="py-3.5 px-3 font-semibold text-slate-900">{acc.name}</td>
                    <td className="py-3.5 px-3 text-slate-600">{acc.group}</td>
                    <td className="py-3.5 px-3 text-center font-mono text-slate-500">{acc.side}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                      {formatINR(acc.balance, sym)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 9. LEDGER STATEMENT */}
        {report === 'ledger_statement' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-4">Date · Ref</th>
                  <th className="py-3.5 px-3">Particulars ({selectedLedger})</th>
                  <th className="py-3.5 px-3 text-right">Debit ({sym})</th>
                  <th className="py-3.5 px-3 text-right">Credit ({sym})</th>
                  <th className="py-3.5 px-4 text-right">Running Balance ({sym})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerRows.map((r, i) => (
                  <tr key={`${r.refNo}_${i}`} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{r.refNo}</div>
                      <div className="text-[11px] text-slate-400">{r.date}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{r.particulars}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                      {r.debit > 0 ? formatINR(r.debit, sym) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-700">
                      {r.credit > 0 ? formatINR(r.credit, sym) : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                      {formatINR(r.balance, sym)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 10. ACCOUNT STATEMENT (PARTY STATEMENT) */}
        {report === 'account_statement' && (
          <div>
            {activeParty && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 bg-slate-50 border-b border-slate-200 text-xs">
                <div>
                  <div className="text-slate-500">Party Account</div>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">
                    {activeParty.name} ({activeParty.partyType})
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Opening Balance</div>
                  <div className="font-mono tabular-nums font-bold text-sm text-slate-800 mt-0.5">
                    {formatINR(activeParty.openingBalance, sym)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Closing Balance (+ Receivable / - Payable)</div>
                  <div
                    className={`font-mono tabular-nums font-bold text-base mt-0.5 ${
                      partyStatement.closingBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatINR(partyStatement.closingBalance, sym)}
                  </div>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Date · Ref</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Particulars</th>
                    <th className="py-3 px-3 text-right">Debit ({sym})</th>
                    <th className="py-3 px-3 text-right">Credit ({sym})</th>
                    <th className="py-3 px-4 text-right">Balance ({sym})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partyStatement.rows.map((r, idx) => (
                    <tr key={`${r.refNo}_${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{r.refNo}</div>
                        <div className="text-[11px] text-slate-400">{r.date}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700">{r.type}</td>
                      <td className="py-3 px-3 text-slate-600">{r.particulars}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {r.debit > 0 ? formatINR(r.debit, sym) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {r.credit > 0 ? formatINR(r.credit, sym) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatINR(r.runningBalance, sym)}
                      </td>
                    </tr>
                  ))}
                  {partyStatement.rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No transactions for this party in the selected range.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 11. INVENTORY STOCK */}
        {report === 'inventory_stock' && (
          <div>
            <div className="grid grid-cols-3 gap-4 p-5 bg-slate-50 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Live Birds On-Hand</div>
                <div className="font-mono tabular-nums font-bold text-base text-emerald-700 mt-0.5">
                  {formatInt(metrics.liveBirdsStock)} pcs
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Stock Weight</div>
                <div className="font-mono tabular-nums font-bold text-base text-violet-700 mt-0.5">
                  {formatWeight(metrics.totalStockWeightKg)} kg
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Stock Valuation</div>
                <div className="font-mono tabular-nums font-bold text-base text-amber-700 mt-0.5">
                  {formatINR(metrics.stockValuation, sym)}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3.5 px-4">Item · Category</th>
                    <th className="py-3.5 px-3 text-right">Birds (pcs)</th>
                    <th className="py-3.5 px-3 text-right">Stock Weight (kg)</th>
                    <th className="py-3.5 px-3 text-right">Valuation Rate ({sym})</th>
                    <th className="py-3.5 px-4 text-right">Stock Valuation ({sym})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.itemStockRows.map((row) => (
                    <tr key={row.itemId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{row.itemName}</div>
                        <div className="text-[11px] text-slate-400">{row.category}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                        {formatInt(row.birds)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatWeight(row.weightKg)} kg
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatINR(row.rate, sym)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatINR(row.valuation, sym)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
