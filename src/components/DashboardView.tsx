import React, { useMemo } from 'react';
import {
  TrendingUp,
  Activity,
  Package,
  DollarSign,
  PlusCircle,
  Users,
  Monitor,
  Globe,
  BarChart2,
  PieChart as PieChartIcon,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useERP } from '../context/ERPContext';
import { computeDashboardMetrics, buildDayBook } from '../lib/analytics';
import { formatINR, formatINRCompact, formatInt, formatWeight } from '../lib/format';
import { NavRoute } from '../types';

const DONUT_COLORS = ['#4F46E5', '#D97706', '#E11D48', '#7C3AED', '#059669', '#0284C7'];

interface DashboardViewProps {
  onNavigate: (route: NavRoute) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    company,
    branches,
    items,
    dailyRates,
    sales,
    purchases,
    processing,
    transfers,
    vouchers,
    selectedBranchId,
    setSelectedBranchId,
    isAdmin,
    userProfile,
    dataLoading,
  } = useERP();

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

  const recentActivity = useMemo(() => {
    const scopedSales =
      selectedBranchId === 'ALL' ? sales : sales.filter((s) => s.branchId === selectedBranchId);
    const scopedPurchases =
      selectedBranchId === 'ALL'
        ? purchases
        : purchases.filter((p) => p.branchId === selectedBranchId);
    const scopedVouchers =
      selectedBranchId === 'ALL'
        ? vouchers
        : vouchers.filter((v) => v.branchId === selectedBranchId);
    const scopedProcessing =
      selectedBranchId === 'ALL'
        ? processing
        : processing.filter((pr) => pr.branchId === selectedBranchId);
    const scopedTransfers =
      selectedBranchId === 'ALL'
        ? transfers
        : transfers.filter(
            (t) => t.fromBranchId === selectedBranchId || t.toBranchId === selectedBranchId
          );

    return buildDayBook({
      sales: scopedSales,
      purchases: scopedPurchases,
      vouchers: scopedVouchers,
      processing: scopedProcessing,
      transfers: scopedTransfers,
    }).slice(0, 8);
  }, [sales, purchases, vouchers, processing, transfers, selectedBranchId]);

  const sym = company.currencySymbol || '₹';

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200/80 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-200/80 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 h-80 rounded-2xl bg-slate-200/80 animate-pulse" />
          <div className="xl:col-span-5 h-80 rounded-2xl bg-slate-200/80 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Action Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl sm:text-[28px] text-slate-900 tracking-tight">
            Overview & Analytics
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {company.tagline || 'Real-time performance metrics across your poultry business.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch Selector (Admin) or Locked Branch Indicator (Staff) */}
          {isAdmin ? (
            <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 h-10 shadow-2xs">
              <Globe className="w-4 h-4 text-[#3651D4] mr-2 shrink-0" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                aria-label="Filter by branch"
                className="bg-transparent text-xs font-bold text-slate-800 uppercase tracking-wide pr-2 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Branches ({branches.length})</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 h-10 text-xs font-bold text-slate-700">
              <Lock className="w-3.5 h-3.5 text-[#3651D4]" />
              <span>{userProfile?.branchName || branches[0]?.name || 'Assigned Branch'}</span>
            </div>
          )}

          {/* Quick CTAs matching reference */}
          <button
            onClick={() => onNavigate('buy_stock')}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#EA580C] hover:bg-[#D94E07] text-white text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Buy Stock</span>
          </button>

          <button
            onClick={() => onNavigate('wholesale')}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Users className="w-4 h-4" />
            <span>Wholesale</span>
          </button>

          <button
            onClick={() => onNavigate('retail_pos')}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Monitor className="w-4 h-4" />
            <span>Open POS</span>
          </button>
        </div>
      </div>

      {/* 4 Vivid Gradient KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Today's Revenue */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2B6CF6] to-[#1D4ED8] text-white p-5 shadow-sm">
          <div className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
              Today&apos;s Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 font-display font-extrabold text-2xl sm:text-[26px] tabular-nums tracking-tight">
            {formatINR(metrics.todayRevenue, sym)}
          </div>
        </div>

        {/* Card 2: Live Birds Stock */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0FA968] to-[#047857] text-white p-5 shadow-sm">
          <div className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
              Live Birds Stock
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display font-extrabold text-2xl sm:text-[26px] tabular-nums tracking-tight">
              {formatInt(metrics.liveBirdsStock)}
            </span>
            <span className="text-sm font-medium text-emerald-100">pcs</span>
          </div>
        </div>

        {/* Card 3: Total Stock Weight */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#8B46F6] to-[#6D28D9] text-white p-5 shadow-sm">
          <div className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-100">
              Total Stock Weight
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display font-extrabold text-2xl sm:text-[26px] tabular-nums tracking-tight">
              {formatWeight(metrics.totalStockWeightKg)}
            </span>
            <span className="text-sm font-medium text-purple-100">kg</span>
          </div>
        </div>

        {/* Card 4: Stock Valuation */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#E29309] to-[#B45309] text-white p-5 shadow-sm">
          <div className="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
              Stock Valuation
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 font-display font-extrabold text-2xl sm:text-[26px] tabular-nums tracking-tight">
            {formatINR(metrics.stockValuation, sym)}
          </div>
        </div>
      </div>

      {/* Charts Row: Sales Trend + Inventory Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Sales Trend */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <BarChart2 className="w-5 h-5 text-[#3651D4]" />
              <h3 className="font-display font-bold text-base text-slate-900">Sales Trend</h3>
            </div>
            <span className="text-xs text-slate-500">Last 14 Days · Live Sync</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={metrics.salesTrend}
                margin={{ top: 10, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => formatINRCompact(val, sym)}
                  width={76}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatINR(Number(value) || 0, sym),
                    name === 'revenue'
                      ? 'Total Revenue'
                      : name === 'wholesale'
                      ? 'Wholesale'
                      : 'Retail POS',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#4F46E5', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#3651D4' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Distribution Donut */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <PieChartIcon className="w-5 h-5 text-[#3651D4]" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Inventory Distribution
              </h3>
            </div>
            <button
              onClick={() => onNavigate('inventory_stock')}
              className="text-xs font-semibold text-[#3651D4] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Full Stock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {metrics.inventoryDistribution.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-400">
              <Package className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm font-medium text-slate-600">No inventory weight recorded yet</p>
              <button
                onClick={() => onNavigate('buy_stock')}
                className="mt-3 px-4 py-2 bg-[#3651D4] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Buy Initial Stock
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.inventoryDistribution}
                      dataKey="weightKg"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {metrics.inventoryDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [`${formatWeight(Number(val) || 0)} kg`, 'Stock Weight']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-100">
                {metrics.inventoryDistribution.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      <span className="text-slate-700 font-medium truncate">{item.name}</span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 ml-2 shrink-0">
                      {formatWeight(item.weightKg)} kg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Live Multi-Branch Snapshot (Admin) + Live Operations Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {isAdmin && (
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base text-slate-900">
                Branch Live Snapshot
              </h3>
              <button
                onClick={() => onNavigate('masters_branches')}
                className="text-xs font-semibold text-[#3651D4] hover:underline cursor-pointer"
              >
                Manage Branches
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 pr-3">Branch</th>
                    <th className="py-2.5 px-2 text-right">Birds</th>
                    <th className="py-2.5 px-2 text-right">Weight</th>
                    <th className="py-2.5 pl-2 text-right">Today Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.branchStockRows.map((br) => (
                    <tr
                      key={br.branchId}
                      onClick={() => setSelectedBranchId(br.branchId)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{br.branchName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{br.branchCode}</div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {formatInt(br.liveBirds)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700">
                        {formatWeight(br.totalWeightKg)} kg
                      </td>
                      <td className="py-3 pl-2 text-right font-mono tabular-nums font-semibold text-[#3651D4]">
                        {formatINRCompact(br.todayRevenue, sym)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div
          className={`${
            isAdmin ? 'xl:col-span-7' : 'xl:col-span-12'
          } bg-white border border-slate-200 rounded-2xl p-6`}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-base text-slate-900">
              Recent Real-Time Activity
            </h3>
            <button
              onClick={() => onNavigate('day_book')}
              className="text-xs font-semibold text-[#3651D4] hover:underline cursor-pointer"
            >
              Open Day Book
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No transactions recorded yet for the selected scope.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 pr-3">Date / Ref</th>
                    <th className="py-2.5 px-2">Type · Branch</th>
                    <th className="py-2.5 px-2">Particulars</th>
                    <th className="py-2.5 pl-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentActivity.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <div className="font-mono text-slate-800 font-medium">{entry.refNo}</div>
                        <div className="text-[11px] text-slate-400">{entry.date}</div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{entry.type}</div>
                        <div className="text-[11px] text-slate-400">{entry.branchName}</div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 max-w-xs truncate">
                        {entry.particulars}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        {entry.credit > 0 ? (
                          <span className="text-emerald-700">+{formatINR(entry.credit, sym)}</span>
                        ) : entry.debit > 0 ? (
                          <span className="text-rose-700">-{formatINR(entry.debit, sym)}</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
