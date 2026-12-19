import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ERPProvider } from './context/ERPContext';
import { AuthGate } from './components/AuthGate';
import { ERPShell } from './components/ERPShell';
import { DashboardView } from './components/DashboardView';
import {
  DailyRatesView,
  BuyStockView,
  ProcessingView,
  StockTransferView,
  ReceiptsPaymentsView,
} from './components/OperationsViews';
import { WholesaleView, RetailPOSView } from './components/SalesViews';
import { MastersView } from './components/MastersView';
import { ReportsView } from './components/ReportsView';
import { MobileQuickEntry } from './components/MobileQuickEntry';
import { NavRoute, ReportRoute } from './types';

const REPORT_ROUTES = new Set<string>([
  'day_book',
  'sales_report',
  'purchase_report',
  'item_wise',
  'processing_report',
  'transfer_report',
  'voucher_report',
  'chart_of_accounts',
  'ledger_statement',
  'account_statement',
  'inventory_stock',
]);

const ERPWorkspace: React.FC = () => {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [mobileMode, setMobileMode] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  if (mobileMode) {
    return <MobileQuickEntry onSwitchToDesktop={() => setMobileMode(false)} />;
  }

  const renderPage = () => {
    if (activeRoute === 'dashboard') {
      return <DashboardView onNavigate={setActiveRoute} />;
    }
    if (activeRoute === 'masters_branches') return <MastersView activeTab="branches" />;
    if (activeRoute === 'masters_items') return <MastersView activeTab="items" />;
    if (activeRoute === 'masters_parties') return <MastersView activeTab="parties" />;
    if (activeRoute === 'masters_users') return <MastersView activeTab="users" />;
    if (activeRoute === 'masters_company') return <MastersView activeTab="company" />;
    if (activeRoute === 'daily_rates') return <DailyRatesView />;
    if (activeRoute === 'buy_stock') return <BuyStockView />;
    if (activeRoute === 'processing') return <ProcessingView />;
    if (activeRoute === 'stock_transfer') return <StockTransferView />;
    if (activeRoute === 'wholesale') return <WholesaleView />;
    if (activeRoute === 'retail_pos') return <RetailPOSView />;
    if (activeRoute === 'receipts_payments') return <ReceiptsPaymentsView />;
    if (REPORT_ROUTES.has(activeRoute)) {
      return <ReportsView report={activeRoute as ReportRoute} />;
    }
    return <DashboardView onNavigate={setActiveRoute} />;
  };

  return (
    <ERPShell
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      onSwitchToMobile={() => setMobileMode(true)}
    >
      {renderPage()}
    </ERPShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ERPProvider>
        <AuthGate>
          <ERPWorkspace />
        </AuthGate>
      </ERPProvider>
    </ErrorBoundary>
  );
}
