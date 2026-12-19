import React, { useState } from 'react';
import {
  LayoutDashboard,
  Grid,
  ChevronDown,
  ChevronRight,
  Tag,
  ShoppingCart,
  Scissors,
  ArrowLeftRight,
  Users,
  Store,
  DollarSign,
  Calendar,
  BarChart2,
  ShoppingBag,
  Database,
  FileText,
  PieChart,
  UserCheck,
  Package,
  LogOut,
  Menu,
  Smartphone,
  User,
  Building2,
  Sliders,
  X,
} from 'lucide-react';
import { NavRoute } from '../types';
import { useERP } from '../context/ERPContext';

interface ERPShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onSwitchToMobile: () => void;
  children: React.ReactNode;
}

export const ERPShell: React.FC<ERPShellProps> = ({
  activeRoute,
  onNavigate,
  onSwitchToMobile,
  children,
}) => {
  const { company, userProfile, isAdmin, logout, toast, clearToast } = useERP();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mastersExpanded, setMastersExpanded] = useState(activeRoute.startsWith('masters_'));

  const handleNav = (route: NavRoute) => {
    onNavigate(route);
    setMobileDrawerOpen(false);
  };

  const navItemClass = (route: NavRoute) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer text-left ${
      activeRoute === route
        ? 'bg-[#3F5AE0] text-white shadow-xs'
        : 'text-indigo-100/85 hover:bg-white/10 hover:text-white'
    }`;

  const subNavItemClass = (route: NavRoute) =>
    `w-full flex items-center gap-2.5 pl-10 pr-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
      activeRoute === route
        ? 'bg-white/15 text-white font-semibold'
        : 'text-indigo-200/80 hover:bg-white/5 hover:text-white'
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#2D3868] text-white select-none">
      {/* Sidebar Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <svg
            viewBox="0 0 36 36"
            className="w-8 h-8 text-white shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 10c0-3 2-5 5-5 1.5 0 2.5.8 3.2 2 .8-.8 2-1.2 3.3-.8 1.5.5 2 2 1.5 3.5l3 2.3-2.5 1.5c.3 3.2-.5 7-3.5 9.8-2.8 2.6-6.8 3.7-11 2.7-4-1-6.5-4.5-6.5-8.5 0-3.2 1.8-6 4.5-7.2L12 10z" />
            <circle cx="20.5" cy="11.5" r="1" fill="currentColor" />
            <path d="M13 26v4M19 26v4" />
          </svg>
          <span className="font-display font-bold text-[17px] tracking-tight whitespace-nowrap">
            PoultryFlow Pro
          </span>
        </button>
        <button
          onClick={() => setMobileDrawerOpen(false)}
          className="lg:hidden p-1.5 text-indigo-200 hover:text-white cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation Links */}
      <nav className="flex-1 overflow-y-auto erp-sidebar-scroll px-3 py-3 space-y-1">
        <button onClick={() => handleNav('dashboard')} className={navItemClass('dashboard')}>
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span className="truncate">Dashboard</span>
        </button>

        {/* Masters Dropdown */}
        {isAdmin && (
          <div>
            <button
              onClick={() => setMastersExpanded((prev) => !prev)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                activeRoute.startsWith('masters_')
                  ? 'bg-white/10 text-white'
                  : 'text-indigo-100/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Grid className="w-4 h-4 shrink-0" />
                <span>Masters</span>
              </span>
              {mastersExpanded ? (
                <ChevronDown className="w-4 h-4 text-indigo-200" />
              ) : (
                <ChevronRight className="w-4 h-4 text-indigo-200" />
              )}
            </button>
            {mastersExpanded && (
              <div className="mt-1 space-y-0.5">
                <button
                  onClick={() => handleNav('masters_branches')}
                  className={subNavItemClass('masters_branches')}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Branches</span>
                </button>
                <button
                  onClick={() => handleNav('masters_items')}
                  className={subNavItemClass('masters_items')}
                >
                  <Package className="w-3.5 h-3.5 shrink-0" />
                  <span>Items & Products</span>
                </button>
                <button
                  onClick={() => handleNav('masters_parties')}
                  className={subNavItemClass('masters_parties')}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Parties (Suppliers/Buyers)</span>
                </button>
                <button
                  onClick={() => handleNav('masters_users')}
                  className={subNavItemClass('masters_users')}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Users & Branch Roles</span>
                </button>
                <button
                  onClick={() => handleNav('masters_company')}
                  className={subNavItemClass('masters_company')}
                >
                  <Sliders className="w-3.5 h-3.5 shrink-0" />
                  <span>Company Settings</span>
                </button>
              </div>
            )}
          </div>
        )}

        <button onClick={() => handleNav('daily_rates')} className={navItemClass('daily_rates')}>
          <Tag className="w-4 h-4 shrink-0" />
          <span className="truncate">Daily Rates</span>
        </button>

        <button onClick={() => handleNav('buy_stock')} className={navItemClass('buy_stock')}>
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span className="truncate">Buy Stock</span>
        </button>

        <button onClick={() => handleNav('processing')} className={navItemClass('processing')}>
          <Scissors className="w-4 h-4 shrink-0" />
          <span className="truncate">Processing</span>
        </button>

        <button
          onClick={() => handleNav('stock_transfer')}
          className={navItemClass('stock_transfer')}
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" />
          <span className="truncate">Stock Transfer</span>
        </button>

        {/* SALES */}
        <div className="pt-4 pb-1 px-3.5 text-[10px] font-bold tracking-wider uppercase text-indigo-300/75">
          Sales
        </div>
        <button onClick={() => handleNav('wholesale')} className={navItemClass('wholesale')}>
          <Users className="w-4 h-4 shrink-0" />
          <span className="truncate">Wholesale</span>
        </button>
        <button onClick={() => handleNav('retail_pos')} className={navItemClass('retail_pos')}>
          <Store className="w-4 h-4 shrink-0" />
          <span className="truncate">Retail POS</span>
        </button>

        {/* FINANCE */}
        <div className="pt-4 pb-1 px-3.5 text-[10px] font-bold tracking-wider uppercase text-indigo-300/75">
          Finance
        </div>
        <button
          onClick={() => handleNav('receipts_payments')}
          className={navItemClass('receipts_payments')}
        >
          <DollarSign className="w-4 h-4 shrink-0" />
          <span className="truncate">Receipts / Payments</span>
        </button>

        {/* REPORTS */}
        <div className="pt-4 pb-1 px-3.5 text-[10px] font-bold tracking-wider uppercase text-indigo-300/75">
          Reports
        </div>
        <button onClick={() => handleNav('day_book')} className={navItemClass('day_book')}>
          <Calendar className="w-4 h-4 shrink-0" />
          <span className="truncate">Day Book</span>
        </button>
        <button onClick={() => handleNav('sales_report')} className={navItemClass('sales_report')}>
          <BarChart2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Sales Report</span>
        </button>
        <button
          onClick={() => handleNav('purchase_report')}
          className={navItemClass('purchase_report')}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="truncate">Purchase Report</span>
        </button>
        <button onClick={() => handleNav('item_wise')} className={navItemClass('item_wise')}>
          <Database className="w-4 h-4 shrink-0" />
          <span className="truncate">Item-Wise Report</span>
        </button>
        <button
          onClick={() => handleNav('processing_report')}
          className={navItemClass('processing_report')}
        >
          <Scissors className="w-4 h-4 shrink-0" />
          <span className="truncate">Processing Report</span>
        </button>
        <button
          onClick={() => handleNav('transfer_report')}
          className={navItemClass('transfer_report')}
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" />
          <span className="truncate">Transfer Report</span>
        </button>
        <button
          onClick={() => handleNav('voucher_report')}
          className={navItemClass('voucher_report')}
        >
          <DollarSign className="w-4 h-4 shrink-0" />
          <span className="truncate">Voucher Report</span>
        </button>
        <button
          onClick={() => handleNav('chart_of_accounts')}
          className={navItemClass('chart_of_accounts')}
        >
          <PieChart className="w-4 h-4 shrink-0" />
          <span className="truncate">Chart of Accounts</span>
        </button>
        <button
          onClick={() => handleNav('ledger_statement')}
          className={navItemClass('ledger_statement')}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span className="truncate">Ledger Statement</span>
        </button>
        <button
          onClick={() => handleNav('account_statement')}
          className={navItemClass('account_statement')}
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="truncate">Account Statement</span>
        </button>
        <button
          onClick={() => handleNav('inventory_stock')}
          className={navItemClass('inventory_stock')}
        >
          <Package className="w-4 h-4 shrink-0" />
          <span className="truncate">Inventory Stock</span>
        </button>
      </nav>

      {/* Bottom Logout */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 no-print ${
          sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'
        }`}
      >
        <div className="fixed top-0 left-0 bottom-0 w-64 z-30">
          {sidebarOpen && renderSidebarContent()}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-64 h-full shadow-2xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Royal Blue Top Header Bar */}
        <header className="sticky top-0 z-20 h-14 bg-[#3651D4] text-white px-4 lg:px-6 flex items-center justify-between gap-4 shadow-xs no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileDrawerOpen(true);
                } else {
                  setSidebarOpen((prev) => !prev);
                }
              }}
              className="p-2 -ml-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-base lg:text-[17px] tracking-wide uppercase truncate">
              {company.companyName || 'MARUTI BROILER'}
            </h1>
          </div>

          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <button
              onClick={onSwitchToMobile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile Entry</span>
            </button>

            <div className="flex items-center gap-2.5 pl-3 border-l border-white/20">
              <div className="text-right leading-tight hidden sm:block">
                <div className="text-xs font-bold uppercase tracking-wide">
                  {isAdmin ? 'ADMIN' : userProfile?.displayName || 'STAFF'}
                </div>
                <div className="text-[11px] text-indigo-100/90">
                  {isAdmin ? 'Admin · All Branches' : userProfile?.branchName || 'Branch Staff'}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Real-time Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 no-print">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium border ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-700'
                : toast.type === 'info'
                ? 'bg-slate-900 text-white border-slate-800'
                : 'bg-emerald-600 text-white border-emerald-700'
            }`}
          >
            <span>{toast.text}</span>
            <button
              onClick={clearToast}
              className="p-0.5 hover:opacity-80 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
