export type UserRole = 'admin' | 'branch_staff' | 'pending';
export type ItemCategory = 'Live' | 'Processed' | 'Feed' | 'Medicine' | 'Supplies';
export type ItemUnit = 'kg' | 'pcs' | 'bags' | 'boxes';
export type PartyType = 'supplier' | 'buyer' | 'both';
export type PaymentStatus = 'Paid' | 'Pending' | 'Partial';
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Credit';
export type VoucherMethod = 'Cash' | 'UPI' | 'Bank Transfer';
export type SaleChannel = 'wholesale' | 'retail_pos';
export type TransferStatus = 'in_transit' | 'received' | 'cancelled';
export type TransferDirection = 'outgoing' | 'incoming';
export type VoucherType = 'receipt' | 'payment';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sivasampathgottapu123@gmail.com';

// Blueprint max-length constants (synchronized verbatim with firebase-blueprint.json)
export const FIELD_LIMITS = {
  companyName: 80,
  tagline: 120,
  currencySymbol: 5,
  taxId: 40,
  address: 200,
  phone: 30,
  displayName: 80,
  branchName: 80,
  branchCode: 20,
  location: 160,
  itemName: 60,
  partyName: 100,
  docNo: 40,
  notes: 300,
  accountLedger: 60,
} as const;

export interface CompanySettings {
  companyName: string;
  tagline: string;
  currencySymbol: string;
  taxId: string;
  address: string;
  phone: string;
  updatedByUid: string;
  updatedAt?: unknown;
}

export interface BranchDirectoryEntry {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl: string;
  role: UserRole;
  branchId: string;
  branchName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  location: string;
  phone: string;
  openingBirds: number;
  openingWeightKg: number;
  isActive: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PoultryItem {
  id: string;
  name: string;
  category: ItemCategory;
  unit: ItemUnit;
  defaultRate: number;
  isActive: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Party {
  id: string;
  name: string;
  partyType: PartyType;
  phone: string;
  address: string;
  openingBalance: number;
  isActive: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyRate {
  id: string;
  date: string;
  branchId: string; // 'ALL' or specific branchId
  itemId: string;
  itemName: string;
  wholesaleRate: number;
  retailRate: number;
  purchaseRate: number;
  isActive: boolean;
  updatedByUid: string;
  updatedAt?: unknown;
}

export interface Sale {
  id: string;
  date: string;
  invoiceNo: string;
  channel: SaleChannel;
  branchId: string;
  branchName: string;
  partyId: string;
  customerName: string;
  itemId: string;
  itemName: string;
  itemCategory: ItemCategory;
  birdsCount: number;
  weightKg: number;
  rate: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  notes: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Purchase {
  id: string;
  date: string;
  billNo: string;
  branchId: string;
  branchName: string;
  partyId: string;
  supplierName: string;
  itemId: string;
  itemName: string;
  itemCategory: ItemCategory;
  birdsCount: number;
  weightKg: number;
  quantity: number;
  unit: ItemUnit;
  rate: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  notes: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProcessingBatch {
  id: string;
  date: string;
  batchNo: string;
  branchId: string;
  branchName: string;
  inputItemId: string;
  inputItemName: string;
  inputBirds: number;
  inputWeightKg: number;
  outputItemId: string;
  outputItemName: string;
  outputWeightKg: number;
  wastageWeightKg: number;
  yieldPercent: number;
  notes: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockTransfer {
  id: string;
  date: string;
  transferNo: string;
  direction: TransferDirection;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  itemId: string;
  itemName: string;
  itemCategory: ItemCategory;
  birdsCount: number;
  weightKg: number;
  status: TransferStatus;
  notes: string;
  createdByUid: string;
  createdByName: string;
  receivedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Voucher {
  id: string;
  date: string;
  voucherNo: string;
  voucherType: VoucherType;
  branchId: string;
  branchName: string;
  partyId: string;
  partyName: string;
  accountLedger: string;
  paymentMethod: VoucherMethod;
  amount: number;
  notes: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MasterTab = 'branches' | 'items' | 'parties' | 'users' | 'company';

export type ReportRoute =
  | 'day_book'
  | 'sales_report'
  | 'purchase_report'
  | 'item_wise'
  | 'processing_report'
  | 'transfer_report'
  | 'voucher_report'
  | 'chart_of_accounts'
  | 'ledger_statement'
  | 'account_statement'
  | 'inventory_stock';

export type NavRoute =
  | 'dashboard'
  | 'masters_branches'
  | 'masters_items'
  | 'masters_parties'
  | 'masters_users'
  | 'masters_company'
  | 'daily_rates'
  | 'buy_stock'
  | 'processing'
  | 'stock_transfer'
  | 'wholesale'
  | 'retail_pos'
  | 'receipts_payments'
  | ReportRoute;
