import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  Branch,
  BranchDirectoryEntry,
  CompanySettings,
  DailyRate,
  FIELD_LIMITS,
  ItemCategory,
  ItemUnit,
  Party,
  PartyType,
  PaymentMethod,
  PaymentStatus,
  PoultryItem,
  ProcessingBatch,
  Purchase,
  Sale,
  SaleChannel,
  StockTransfer,
  UserProfile,
  UserRole,
  Voucher,
  VoucherMethod,
  VoucherType,
} from '../types';
import { clampNonNeg, clampStr, daysAgoISO, makeDocNo, makeSafeId, todayISO } from '../lib/format';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface ERPContextValue {
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  dataLoading: boolean;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  company: CompanySettings;
  branches: Branch[];
  branchDirectory: BranchDirectoryEntry[];
  items: PoultryItem[];
  parties: Party[];
  dailyRates: DailyRate[];
  allUsers: UserProfile[];

  sales: Sale[];
  purchases: Purchase[];
  processing: ProcessingBatch[];
  transfers: StockTransfer[];
  vouchers: Voucher[];

  selectedBranchId: string; // 'ALL' or specific branchId
  setSelectedBranchId: (branchId: string) => void;
  activeBranchForEntry: Branch | null;

  toast: ToastMessage | null;
  notify: (text: string, type?: ToastMessage['type']) => void;
  clearToast: () => void;

  // Mutations
  saveCompanySettings: (payload: Omit<CompanySettings, 'updatedByUid' | 'updatedAt'>) => Promise<void>;
  saveBranch: (
    payload: Omit<Branch, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteBranch: (branchId: string) => Promise<void>;
  saveItem: (
    payload: Omit<PoultryItem, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteItem: (itemId: string) => Promise<void>;
  saveParty: (
    payload: Omit<Party, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteParty: (partyId: string) => Promise<void>;
  assignUserRoleAndBranch: (
    targetUser: UserProfile,
    newRole: UserRole,
    newBranchId: string
  ) => Promise<void>;
  saveDailyRate: (payload: {
    date: string;
    branchId: string;
    itemId: string;
    itemName: string;
    wholesaleRate: number;
    retailRate: number;
    purchaseRate: number;
    existingId?: string;
  }) => Promise<void>;
  addSale: (payload: {
    date: string;
    channel: SaleChannel;
    branchId: string;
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
  }) => Promise<Sale>;
  updateSalePayment: (
    branchId: string,
    saleId: string,
    updates: {
      paidAmount: number;
      paymentStatus: PaymentStatus;
      paymentMethod: PaymentMethod;
      notes: string;
    }
  ) => Promise<void>;
  deleteSale: (branchId: string, saleId: string) => Promise<void>;
  addPurchase: (payload: {
    date: string;
    branchId: string;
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
  }) => Promise<void>;
  updatePurchasePayment: (
    branchId: string,
    purchaseId: string,
    updates: {
      paidAmount: number;
      paymentStatus: PaymentStatus;
      paymentMethod: PaymentMethod;
      notes: string;
    }
  ) => Promise<void>;
  deletePurchase: (branchId: string, purchaseId: string) => Promise<void>;
  addProcessingBatch: (payload: {
    date: string;
    branchId: string;
    inputItemId: string;
    inputItemName: string;
    inputBirds: number;
    inputWeightKg: number;
    outputItemId: string;
    outputItemName: string;
    outputWeightKg: number;
    notes: string;
  }) => Promise<void>;
  deleteProcessingBatch: (branchId: string, batchId: string) => Promise<void>;
  createStockTransfer: (payload: {
    date: string;
    fromBranchId: string;
    toBranchId: string;
    itemId: string;
    itemName: string;
    itemCategory: ItemCategory;
    birdsCount: number;
    weightKg: number;
    notes: string;
  }) => Promise<void>;
  receiveStockTransfer: (transfer: StockTransfer) => Promise<void>;
  cancelStockTransfer: (transfer: StockTransfer) => Promise<void>;
  addVoucher: (payload: {
    date: string;
    voucherType: VoucherType;
    branchId: string;
    partyId: string;
    partyName: string;
    accountLedger: string;
    paymentMethod: VoucherMethod;
    amount: number;
    notes: string;
  }) => Promise<void>;
  deleteVoucher: (branchId: string, voucherId: string) => Promise<void>;
}

const DEFAULT_COMPANY: CompanySettings = {
  companyName: 'MARUTI BROILER',
  tagline: 'Real-time performance metrics across your poultry business.',
  currencySymbol: '₹',
  taxId: '',
  address: '',
  phone: '',
  updatedByUid: '',
};

const ERPContext = createContext<ERPContextValue | null>(null);

export const useERP = () => {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used inside ERPProvider');
  return ctx;
};

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const [company, setCompany] = useState<CompanySettings>(DEFAULT_COMPANY);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesLoaded, setBranchesLoaded] = useState(false);
  const [branchDirectory, setBranchDirectory] = useState<BranchDirectoryEntry[]>([]);
  const [items, setItems] = useState<PoultryItem[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [dailyRates, setDailyRates] = useState<DailyRate[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Per-branch live operational maps
  const [salesByBranch, setSalesByBranch] = useState<Record<string, Sale[]>>({});
  const [purchasesByBranch, setPurchasesByBranch] = useState<Record<string, Purchase[]>>({});
  const [processingByBranch, setProcessingByBranch] = useState<Record<string, ProcessingBatch[]>>({});
  const [transfersByBranch, setTransfersByBranch] = useState<Record<string, StockTransfer[]>>({});
  const [vouchersByBranch, setVouchersByBranch] = useState<Record<string, Voucher[]>>({});

  const [selectedBranchId, setSelectedBranchIdState] = useState<string>('ALL');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const seededRef = useRef(false);

  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const isAdmin = isBootstrappedAdmin || isAdminDoc || userProfile?.role === 'admin';

  const notify = (text: string, type: ToastMessage['type'] = 'success') => {
    setToast({ id: makeSafeId('toast'), text, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const setSelectedBranchId = (branchId: string) => {
    if (!isAdmin && userProfile?.branchId) {
      setSelectedBranchIdState(userProfile.branchId);
      return;
    }
    setSelectedBranchIdState(branchId);
  };

  // Auth listener & profile provisioning
  useEffect(() => {
    let profileUnsub: Unsubscribe | null = null;

    const authUnsub = onAuthStateChanged(auth, async (fbUser) => {
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }

      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setIsAdminDoc(false);
        setBranches([]);
        setBranchesLoaded(false);
        setSalesByBranch({});
        setPurchasesByBranch({});
        setProcessingByBranch({});
        setTransfersByBranch({});
        setVouchersByBranch({});
        setAuthReady(true);
        setDataLoading(false);
        return;
      }

      try {
        const ownerEmailMatch =
          Boolean(fbUser.emailVerified) &&
          fbUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        // Check /admins/{uid}
        const adminRef = doc(db, 'admins', fbUser.uid);
        let hasAdminDoc = false;
        try {
          const adminSnap = await getDoc(adminRef);
          hasAdminDoc = adminSnap.exists();
        } catch {
          hasAdminDoc = false;
        }
        setIsAdminDoc(hasAdminDoc || ownerEmailMatch);

        // Ensure bootstrapped owner has an /admins/{uid} record
        if (ownerEmailMatch && !hasAdminDoc) {
          try {
            await setDoc(adminRef, {
              email: clampStr(fbUser.email || BOOTSTRAPPED_ADMIN_EMAIL, 120),
              grantedByUid: fbUser.uid,
              createdAt: serverTimestamp(),
            });
          } catch (err) {
            console.warn('Could not create bootstrap admin doc:', err);
          }
        }

        // Check or create /users/{uid}
        const userRef = doc(db, 'users', fbUser.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          const isUserAdmin = ownerEmailMatch || hasAdminDoc;
          await setDoc(userRef, {
            uid: fbUser.uid,
            email: clampStr(fbUser.email || 'user@poultryflow.local', 120),
            displayName: clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'User', FIELD_LIMITS.displayName),
            photoUrl: clampStr(fbUser.photoURL || '', 500),
            role: isUserAdmin ? 'admin' : 'pending',
            branchId: '',
            branchName: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (ownerEmailMatch && userSnap.data().role !== 'admin') {
          await updateDoc(userRef, {
            role: 'admin',
            updatedAt: serverTimestamp(),
          });
        }

        profileUnsub = onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const prof = snap.data() as UserProfile;
              setUserProfile(prof);
              if (prof.role === 'branch_staff' && prof.branchId) {
                setSelectedBranchIdState(prof.branchId);
              }
            }
            setAuthReady(true);
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
          }
        );
      } catch (err) {
        setAuthReady(true);
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
      }
    });

    return () => {
      authUnsub();
      if (profileUnsub) profileUnsub();
    };
  }, []);

  // Global masters subscriptions once user is authorized (Admin or assigned Branch Staff)
  const isAuthorized =
    Boolean(firebaseUser) &&
    Boolean(userProfile) &&
    (isAdmin || (userProfile?.role === 'branch_staff' && Boolean(userProfile?.branchId)));

  useEffect(() => {
    if (!isAuthorized || !firebaseUser || !userProfile) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const unsubs: Unsubscribe[] = [];

    // 1. Company settings
    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'company'),
        (snap) => {
          if (snap.exists()) {
            setCompany(snap.data() as CompanySettings);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/company')
      )
    );

    // 2. Branch directory (for transfer target dropdowns)
    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'branchDirectory'),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setBranchDirectory(Array.isArray(d.entries) ? d.entries : []);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/branchDirectory')
      )
    );

    // 3. Poultry Items
    const itemsQuery = isAdmin
      ? collection(db, 'items')
      : query(collection(db, 'items'), where('isActive', '==', true));
    unsubs.push(
      onSnapshot(
        itemsQuery,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<PoultryItem, 'id'>) }))
            .sort((a, b) => a.name.localeCompare(b.name));
          setItems(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'items')
      )
    );

    // 4. Parties
    const partiesQuery = isAdmin
      ? collection(db, 'parties')
      : query(collection(db, 'parties'), where('isActive', '==', true));
    unsubs.push(
      onSnapshot(
        partiesQuery,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Party, 'id'>) }))
            .sort((a, b) => a.name.localeCompare(b.name));
          setParties(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'parties')
      )
    );

    // 5. Daily Rates
    const ratesQuery = isAdmin
      ? collection(db, 'dailyRates')
      : query(collection(db, 'dailyRates'), where('isActive', '==', true));
    unsubs.push(
      onSnapshot(
        ratesQuery,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<DailyRate, 'id'>) }))
            .sort((a, b) => b.date.localeCompare(a.date));
          setDailyRates(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'dailyRates')
      )
    );

    // 6. Branches (Admin lists all; Staff gets own branch doc)
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'branches'),
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Branch, 'id'>) }))
              .sort((a, b) => a.code.localeCompare(b.code));
            setBranches(list);
            setBranchesLoaded(true);
            setDataLoading(false);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'branches')
        )
      );

      // Admin also lists all users for Users & Roles management
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as UserProfile)
              .sort((a, b) => a.displayName.localeCompare(b.displayName));
            setAllUsers(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );
    } else if (userProfile.branchId) {
      unsubs.push(
        onSnapshot(
          doc(db, 'branches', userProfile.branchId),
          (snap) => {
            if (snap.exists()) {
              setBranches([{ id: snap.id, ...(snap.data() as Omit<Branch, 'id'>) }]);
            } else {
              setBranches([]);
            }
            setBranchesLoaded(true);
            setDataLoading(false);
          },
          (err) => handleFirestoreError(err, OperationType.GET, `branches/${userProfile.branchId}`)
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAuthorized, isAdmin, firebaseUser, userProfile?.branchId]);

  // First-boot starter data seeding for Admin when database is empty
  useEffect(() => {
    if (!isAdmin || !firebaseUser || !branchesLoaded || branches.length > 0 || seededRef.current) {
      return;
    }
    seededRef.current = true;

    const seedStarterERP = async () => {
      const uid = firebaseUser.uid;
      const authorName = clampStr(firebaseUser.displayName || 'Admin', FIELD_LIMITS.displayName);
      const today = todayISO();

      // Batch 1: Settings, Branches, Items, Parties, Daily Rates
      const b1 = writeBatch(db);

      b1.set(doc(db, 'settings', 'company'), {
        companyName: 'MARUTI BROILER',
        tagline: 'Real-time performance metrics across your poultry business.',
        currencySymbol: '₹',
        taxId: '37AABCM4521K1Z8',
        address: 'Industrial Poultry Zone, Main Market Road',
        phone: '+91 98480 11223',
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });

      const starterBranches = [
        {
          id: 'br_central',
          name: 'Main Hub — Central',
          code: 'HUB-01',
          location: 'Central Market Yard, Block A',
          phone: '+91 98480 11223',
          openingBirds: 11200,
          openingWeightKg: 1850,
          isActive: true,
        },
        {
          id: 'br_north',
          name: 'North Retail Outlet',
          code: 'NRT-02',
          location: 'North Ring Road, Counter 4',
          phone: '+91 98480 22334',
          openingBirds: 5600,
          openingWeightKg: 820,
          isActive: true,
        },
        {
          id: 'br_east',
          name: 'East Wholesale Depot',
          code: 'EWD-03',
          location: 'East Highway Logistics Park',
          phone: '+91 98480 33445',
          openingBirds: 4800,
          openingWeightKg: 640,
          isActive: true,
        },
      ];

      for (const br of starterBranches) {
        const { id, ...rest } = br;
        b1.set(doc(db, 'branches', id), {
          ...rest,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      b1.set(doc(db, 'settings', 'branchDirectory'), {
        entries: starterBranches.map((b) => ({
          id: b.id,
          name: b.name,
          code: b.code,
          isActive: b.isActive,
        })),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });

      const starterItems: {
        id: string;
        name: string;
        category: ItemCategory;
        unit: ItemUnit;
        defaultRate: number;
      }[] = [
        { id: 'item_live', name: 'Live Broiler', category: 'Live', unit: 'kg', defaultRate: 132 },
        { id: 'item_dressed', name: 'Dressed Chicken', category: 'Processed', unit: 'kg', defaultRate: 198 },
        { id: 'item_skinless', name: 'Skinless Chicken', category: 'Processed', unit: 'kg', defaultRate: 225 },
        { id: 'item_parts', name: 'Chicken Parts', category: 'Processed', unit: 'kg', defaultRate: 245 },
        { id: 'item_country', name: 'Country Bird', category: 'Live', unit: 'kg', defaultRate: 310 },
        { id: 'item_feed', name: 'Broiler Starter Feed', category: 'Feed', unit: 'bags', defaultRate: 1650 },
      ];

      for (const it of starterItems) {
        const { id, ...rest } = it;
        b1.set(doc(db, 'items', id), {
          ...rest,
          isActive: true,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        b1.set(doc(db, 'dailyRates', `rate_ALL_${id}`), {
          date: today,
          branchId: 'ALL',
          itemId: id,
          itemName: it.name,
          wholesaleRate: it.defaultRate,
          retailRate: Math.round(it.defaultRate * 1.12),
          purchaseRate: Math.round(it.defaultRate * 0.8),
          isActive: true,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      }

      const starterParties: {
        id: string;
        name: string;
        partyType: PartyType;
        phone: string;
        address: string;
        openingBalance: number;
      }[] = [
        { id: 'pty_venky', name: 'Venkateswara Breeder Farms', partyType: 'supplier', phone: '+91 98491 10011', address: 'Hatchery Highway, Zone 2', openingBalance: -42000 },
        { id: 'pty_suguna', name: 'Deccan Poultry Suppliers', partyType: 'supplier', phone: '+91 98491 20022', address: 'Rural Agro Park, Phase 1', openingBalance: -18500 },
        { id: 'pty_metro', name: 'Metro Chicken Wholesalers', partyType: 'buyer', phone: '+91 98491 30033', address: 'City Wholesale Market Stall 12', openingBalance: 35000 },
        { id: 'pty_regency', name: 'Hotel Regency & Caterers', partyType: 'buyer', phone: '+91 98491 40044', address: 'MG Road Commercial Plaza', openingBalance: 14200 },
        { id: 'pty_golden', name: 'Golden Farms Trading', partyType: 'both', phone: '+91 98491 50055', address: 'Outer Ring Agro Hub', openingBalance: 0 },
      ];

      for (const pt of starterParties) {
        const { id, ...rest } = pt;
        b1.set(doc(db, 'parties', id), {
          ...rest,
          isActive: true,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await b1.commit();
      } catch (err) {
        console.error('Seed batch 1 failed:', err);
        return;
      }

      // Batch 2: Starter Operational Records (after branches exist)
      const b2 = writeBatch(db);

      const sampleSales = [
        { brId: 'br_central', brName: 'Main Hub — Central', daysAgo: 0, ch: 'wholesale' as SaleChannel, partyId: 'pty_metro', cust: 'Metro Chicken Wholesalers', itemId: 'item_live', itemName: 'Live Broiler', cat: 'Live' as ItemCategory, birds: 240, wt: 445, rate: 132, paid: 58740, status: 'Paid' as PaymentStatus, method: 'Bank Transfer' as PaymentMethod },
        { brId: 'br_north', brName: 'North Retail Outlet', daysAgo: 0, ch: 'retail_pos' as SaleChannel, partyId: '', cust: 'Counter Retail Customers', itemId: 'item_dressed', itemName: 'Dressed Chicken', cat: 'Processed' as ItemCategory, birds: 110, wt: 175, rate: 222, paid: 38850, status: 'Paid' as PaymentStatus, method: 'UPI' as PaymentMethod },
        { brId: 'br_east', brName: 'East Wholesale Depot', daysAgo: 0, ch: 'wholesale' as SaleChannel, partyId: 'pty_regency', cust: 'Hotel Regency & Caterers', itemId: 'item_skinless', itemName: 'Skinless Chicken', cat: 'Processed' as ItemCategory, birds: 130, wt: 199.1, rate: 225, paid: 25000, status: 'Partial' as PaymentStatus, method: 'UPI' as PaymentMethod },
        { brId: 'br_central', brName: 'Main Hub — Central', daysAgo: 1, ch: 'wholesale' as SaleChannel, partyId: 'pty_metro', cust: 'Metro Chicken Wholesalers', itemId: 'item_live', itemName: 'Live Broiler', cat: 'Live' as ItemCategory, birds: 320, wt: 590, rate: 130, paid: 76700, status: 'Paid' as PaymentStatus, method: 'Bank Transfer' as PaymentMethod },
        { brId: 'br_north', brName: 'North Retail Outlet', daysAgo: 2, ch: 'retail_pos' as SaleChannel, partyId: '', cust: 'Retail POS Batch', itemId: 'item_parts', itemName: 'Chicken Parts', cat: 'Processed' as ItemCategory, birds: 95, wt: 145, rate: 274, paid: 39730, status: 'Paid' as PaymentStatus, method: 'Cash' as PaymentMethod },
        { brId: 'br_east', brName: 'East Wholesale Depot', daysAgo: 3, ch: 'wholesale' as SaleChannel, partyId: 'pty_golden', cust: 'Golden Farms Trading', itemId: 'item_live', itemName: 'Live Broiler', cat: 'Live' as ItemCategory, birds: 410, wt: 760, rate: 134, paid: 101840, status: 'Paid' as PaymentStatus, method: 'Bank Transfer' as PaymentMethod },
        { brId: 'br_central', brName: 'Main Hub — Central', daysAgo: 5, ch: 'wholesale' as SaleChannel, partyId: 'pty_metro', cust: 'Metro Chicken Wholesalers', itemId: 'item_dressed', itemName: 'Dressed Chicken', cat: 'Processed' as ItemCategory, birds: 280, wt: 440, rate: 198, paid: 87120, status: 'Paid' as PaymentStatus, method: 'UPI' as PaymentMethod },
        { brId: 'br_north', brName: 'North Retail Outlet', daysAgo: 7, ch: 'retail_pos' as SaleChannel, partyId: '', cust: 'Weekend Counter Sales', itemId: 'item_skinless', itemName: 'Skinless Chicken', cat: 'Processed' as ItemCategory, birds: 210, wt: 310, rate: 252, paid: 78120, status: 'Paid' as PaymentStatus, method: 'Cash' as PaymentMethod },
        { brId: 'br_east', brName: 'East Wholesale Depot', daysAgo: 9, ch: 'wholesale' as SaleChannel, partyId: 'pty_regency', cust: 'Hotel Regency & Caterers', itemId: 'item_live', itemName: 'Live Broiler', cat: 'Live' as ItemCategory, birds: 500, wt: 920, rate: 128, paid: 117760, status: 'Paid' as PaymentStatus, method: 'Bank Transfer' as PaymentMethod },
      ];

      sampleSales.forEach((s, idx) => {
        const total = Math.round(s.wt * s.rate * 100) / 100;
        const saleId = `seed_sale_${idx + 1}`;
        b2.set(doc(db, 'branches', s.brId, 'sales', saleId), {
          date: daysAgoISO(s.daysAgo),
          invoiceNo: `INV-26-${String(1001 + idx)}`,
          channel: s.ch,
          branchId: s.brId,
          branchName: s.brName,
          partyId: s.partyId,
          customerName: s.cust,
          itemId: s.itemId,
          itemName: s.itemName,
          itemCategory: s.cat,
          birdsCount: s.birds,
          weightKg: s.wt,
          rate: s.rate,
          totalAmount: total,
          paidAmount: Math.min(total, s.paid),
          paymentStatus: s.status,
          paymentMethod: s.method,
          notes: 'Starter operational record',
          createdByUid: uid,
          createdByName: authorName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      // Starter Purchases
      b2.set(doc(db, 'branches', 'br_central', 'purchases', 'seed_purch_1'), {
        date: daysAgoISO(1),
        billNo: 'PUR-26-501',
        branchId: 'br_central',
        branchName: 'Main Hub — Central',
        partyId: 'pty_venky',
        supplierName: 'Venkateswara Breeder Farms',
        itemId: 'item_live',
        itemName: 'Live Broiler',
        itemCategory: 'Live',
        birdsCount: 1500,
        weightKg: 2780,
        quantity: 2780,
        unit: 'kg',
        rate: 106,
        totalAmount: 294680,
        paidAmount: 200000,
        paymentStatus: 'Partial',
        paymentMethod: 'Bank Transfer',
        notes: 'Morning farm lot arrival, Grade A birds',
        createdByUid: uid,
        createdByName: authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      b2.set(doc(db, 'branches', 'br_east', 'purchases', 'seed_purch_2'), {
        date: daysAgoISO(2),
        billNo: 'PUR-26-502',
        branchId: 'br_east',
        branchName: 'East Wholesale Depot',
        partyId: 'pty_suguna',
        supplierName: 'Deccan Poultry Suppliers',
        itemId: 'item_live',
        itemName: 'Live Broiler',
        itemCategory: 'Live',
        birdsCount: 850,
        weightKg: 1540,
        quantity: 1540,
        unit: 'kg',
        rate: 105,
        totalAmount: 161700,
        paidAmount: 161700,
        paymentStatus: 'Paid',
        paymentMethod: 'Bank Transfer',
        notes: 'Direct farm dispatch',
        createdByUid: uid,
        createdByName: authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Starter Processing Batch
      b2.set(doc(db, 'branches', 'br_central', 'processing', 'seed_proc_1'), {
        date: today,
        batchNo: 'PRC-26-301',
        branchId: 'br_central',
        branchName: 'Main Hub — Central',
        inputItemId: 'item_live',
        inputItemName: 'Live Broiler',
        inputBirds: 300,
        inputWeightKg: 540,
        outputItemId: 'item_dressed',
        outputItemName: 'Dressed Chicken',
        outputWeightKg: 405,
        wastageWeightKg: 135,
        yieldPercent: 75,
        notes: 'Morning dressing line batch #1',
        createdByUid: uid,
        createdByName: authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Starter Mirrored Inter-Branch Transfer
      const trId = 'seed_tr_1';
      const trCommon = {
        date: today,
        transferNo: 'TRF-26-101',
        fromBranchId: 'br_central',
        fromBranchName: 'Main Hub — Central',
        toBranchId: 'br_north',
        toBranchName: 'North Retail Outlet',
        itemId: 'item_dressed',
        itemName: 'Dressed Chicken',
        itemCategory: 'Processed' as ItemCategory,
        birdsCount: 120,
        weightKg: 185,
        status: 'in_transit' as const,
        notes: 'Chilled van morning replenishment',
        createdByUid: uid,
        createdByName: authorName,
        receivedByUid: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      b2.set(doc(db, 'branches', 'br_central', 'transfers', trId), {
        ...trCommon,
        direction: 'outgoing',
      });
      b2.set(doc(db, 'branches', 'br_north', 'transfers', trId), {
        ...trCommon,
        direction: 'incoming',
      });

      // Starter Vouchers
      b2.set(doc(db, 'branches', 'br_central', 'vouchers', 'seed_vch_1'), {
        date: today,
        voucherNo: 'RCP-26-801',
        voucherType: 'receipt',
        branchId: 'br_central',
        branchName: 'Main Hub — Central',
        partyId: 'pty_metro',
        partyName: 'Metro Chicken Wholesalers',
        accountLedger: 'Accounts Receivable (Buyers)',
        paymentMethod: 'UPI',
        amount: 30000,
        notes: 'Part payment against prior wholesale dues',
        createdByUid: uid,
        createdByName: authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      b2.set(doc(db, 'branches', 'br_central', 'vouchers', 'seed_vch_2'), {
        date: daysAgoISO(1),
        voucherNo: 'PMT-26-802',
        voucherType: 'payment',
        branchId: 'br_central',
        branchName: 'Main Hub — Central',
        partyId: 'pty_venky',
        partyName: 'Venkateswara Breeder Farms',
        accountLedger: 'Accounts Payable (Suppliers)',
        paymentMethod: 'Bank Transfer',
        amount: 50000,
        notes: 'Supplier account settlement',
        createdByUid: uid,
        createdByName: authorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await b2.commit();
        notify('Initialized PoultryFlow Pro with 3 starter branches and live sample data.', 'info');
      } catch (err) {
        console.error('Seed batch 2 failed:', err);
      }
    };

    seedStarterERP();
  }, [isAdmin, firebaseUser, branchesLoaded, branches.length]);

  // Real-time operational listeners for every visible branch
  const branchIdKey = useMemo(() => branches.map((b) => b.id).sort().join(','), [branches]);

  useEffect(() => {
    if (!isAuthorized || branches.length === 0) {
      setSalesByBranch({});
      setPurchasesByBranch({});
      setProcessingByBranch({});
      setTransfersByBranch({});
      setVouchersByBranch({});
      return;
    }

    const unsubs: Unsubscribe[] = [];
    const activeIds = new Set(branches.map((b) => b.id));

    // Clean removed branches from maps
    setSalesByBranch((prev) => {
      const next: Record<string, Sale[]> = {};
      for (const k of Object.keys(prev)) if (activeIds.has(k)) next[k] = prev[k];
      return next;
    });

    for (const br of branches) {
      const bId = br.id;
      unsubs.push(
        onSnapshot(
          collection(db, 'branches', bId, 'sales'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Sale, 'id'>) }));
            setSalesByBranch((prev) => ({ ...prev, [bId]: rows }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `branches/${bId}/sales`)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'branches', bId, 'purchases'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Purchase, 'id'>) }));
            setPurchasesByBranch((prev) => ({ ...prev, [bId]: rows }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `branches/${bId}/purchases`)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'branches', bId, 'processing'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProcessingBatch, 'id'>) }));
            setProcessingByBranch((prev) => ({ ...prev, [bId]: rows }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `branches/${bId}/processing`)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'branches', bId, 'transfers'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockTransfer, 'id'>) }));
            setTransfersByBranch((prev) => ({ ...prev, [bId]: rows }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `branches/${bId}/transfers`)
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'branches', bId, 'vouchers'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Voucher, 'id'>) }));
            setVouchersByBranch((prev) => ({ ...prev, [bId]: rows }));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `branches/${bId}/vouchers`)
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAuthorized, branchIdKey]);

  const sales = useMemo<Sale[]>(
    () =>
      (Object.values(salesByBranch) as Sale[][])
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date) || b.invoiceNo.localeCompare(a.invoiceNo)),
    [salesByBranch]
  );

  const purchases = useMemo<Purchase[]>(
    () =>
      (Object.values(purchasesByBranch) as Purchase[][])
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date) || b.billNo.localeCompare(a.billNo)),
    [purchasesByBranch]
  );

  const processing = useMemo<ProcessingBatch[]>(
    () =>
      (Object.values(processingByBranch) as ProcessingBatch[][])
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date) || b.batchNo.localeCompare(a.batchNo)),
    [processingByBranch]
  );

  const transfers = useMemo<StockTransfer[]>(
    () =>
      (Object.values(transfersByBranch) as StockTransfer[][])
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date) || b.transferNo.localeCompare(a.transferNo)),
    [transfersByBranch]
  );

  const vouchers = useMemo<Voucher[]>(
    () =>
      (Object.values(vouchersByBranch) as Voucher[][])
        .flat()
        .sort((a, b) => b.date.localeCompare(a.date) || b.voucherNo.localeCompare(a.voucherNo)),
    [vouchersByBranch]
  );

  const activeBranchForEntry = useMemo(() => {
    if (!isAdmin && userProfile?.branchId) {
      return branches.find((b) => b.id === userProfile.branchId) || branches[0] || null;
    }
    if (selectedBranchId !== 'ALL') {
      return branches.find((b) => b.id === selectedBranchId) || branches[0] || null;
    }
    return branches[0] || null;
  }, [isAdmin, userProfile?.branchId, selectedBranchId, branches]);

  // ==================== AUTH ACTIONS ====================
  const signInWithGoogle = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      notify(msg, 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    notify('Signed out safely.', 'info');
  };

  // ==================== MUTATIONS ====================
  const requireUid = () => {
    if (!firebaseUser) throw new Error('Not authenticated');
    return {
      uid: firebaseUser.uid,
      name: clampStr(userProfile?.displayName || firebaseUser.displayName || 'Staff', FIELD_LIMITS.displayName),
    };
  };

  const getBranchName = (bId: string) =>
    branches.find((b) => b.id === bId)?.name ||
    branchDirectory.find((b) => b.id === bId)?.name ||
    'Branch';

  const syncBranchDirectory = async (updatedBranches: BranchDirectoryEntry[], uid: string) => {
    const path = 'settings/branchDirectory';
    try {
      await setDoc(doc(db, 'settings', 'branchDirectory'), {
        entries: updatedBranches.slice(0, 50),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveCompanySettings = async (payload: Omit<CompanySettings, 'updatedByUid' | 'updatedAt'>) => {
    const { uid } = requireUid();
    const path = 'settings/company';
    try {
      await setDoc(doc(db, 'settings', 'company'), {
        companyName: clampStr(payload.companyName || 'PoultryFlow Pro', FIELD_LIMITS.companyName),
        tagline: clampStr(payload.tagline, FIELD_LIMITS.tagline),
        currencySymbol: clampStr(payload.currencySymbol || '₹', FIELD_LIMITS.currencySymbol),
        taxId: clampStr(payload.taxId, FIELD_LIMITS.taxId),
        address: clampStr(payload.address, FIELD_LIMITS.address),
        phone: clampStr(payload.phone, FIELD_LIMITS.phone),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      notify('Company settings updated across all branches.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveBranch = async (
    payload: Omit<Branch, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const { uid } = requireUid();
    const id = existingId || makeSafeId('br');
    const path = `branches/${id}`;
    try {
      const clean = {
        name: clampStr(payload.name, FIELD_LIMITS.branchName),
        code: clampStr(payload.code, FIELD_LIMITS.branchCode).toUpperCase(),
        location: clampStr(payload.location, FIELD_LIMITS.location),
        phone: clampStr(payload.phone, FIELD_LIMITS.phone),
        openingBirds: clampNonNeg(payload.openingBirds),
        openingWeightKg: clampNonNeg(payload.openingWeightKg),
        isActive: Boolean(payload.isActive),
      };

      if (existingId) {
        await updateDoc(doc(db, 'branches', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'branches', id), {
          ...clean,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const nextDir = [
        ...branches
          .filter((b) => b.id !== id)
          .map((b) => ({ id: b.id, name: b.name, code: b.code, isActive: b.isActive })),
        { id, name: clean.name, code: clean.code, isActive: clean.isActive },
      ];
      await syncBranchDirectory(nextDir, uid);
      notify(existingId ? 'Branch updated in real time.' : 'New branch created and synced.');
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const deleteBranch = async (branchId: string) => {
    const { uid } = requireUid();
    const path = `branches/${branchId}`;
    try {
      await deleteDoc(doc(db, 'branches', branchId));
      const nextDir = branches
        .filter((b) => b.id !== branchId)
        .map((b) => ({ id: b.id, name: b.name, code: b.code, isActive: b.isActive }));
      await syncBranchDirectory(nextDir, uid);
      notify('Branch removed.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveItem = async (
    payload: Omit<PoultryItem, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const { uid } = requireUid();
    const id = existingId || makeSafeId('item');
    const path = `items/${id}`;
    try {
      const clean = {
        name: clampStr(payload.name, FIELD_LIMITS.itemName),
        category: payload.category,
        unit: payload.unit,
        defaultRate: clampNonNeg(payload.defaultRate),
        isActive: Boolean(payload.isActive),
      };
      if (existingId) {
        await updateDoc(doc(db, 'items', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'items', id), {
          ...clean,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      notify(existingId ? 'Item updated.' : 'New poultry item added.');
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const deleteItem = async (itemId: string) => {
    const path = `items/${itemId}`;
    try {
      await deleteDoc(doc(db, 'items', itemId));
      notify('Item deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const saveParty = async (
    payload: Omit<Party, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const { uid } = requireUid();
    const id = existingId || makeSafeId('pty');
    const path = `parties/${id}`;
    try {
      const clean = {
        name: clampStr(payload.name, FIELD_LIMITS.partyName),
        partyType: payload.partyType,
        phone: clampStr(payload.phone, FIELD_LIMITS.phone),
        address: clampStr(payload.address, FIELD_LIMITS.address),
        openingBalance: Number.isFinite(Number(payload.openingBalance))
          ? Math.round(Number(payload.openingBalance) * 100) / 100
          : 0,
        isActive: Boolean(payload.isActive),
      };
      if (existingId) {
        await updateDoc(doc(db, 'parties', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'parties', id), {
          ...clean,
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      notify(existingId ? 'Party updated.' : 'Party account created.');
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const deleteParty = async (partyId: string) => {
    const path = `parties/${partyId}`;
    try {
      await deleteDoc(doc(db, 'parties', partyId));
      notify('Party deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const assignUserRoleAndBranch = async (
    targetUser: UserProfile,
    newRole: UserRole,
    newBranchId: string
  ) => {
    const { uid } = requireUid();
    const path = `users/${targetUser.uid}`;
    try {
      const batch = writeBatch(db);
      const branchName = newRole === 'branch_staff' && newBranchId ? getBranchName(newBranchId) : '';

      // 1. Update user profile
      batch.update(doc(db, 'users', targetUser.uid), {
        role: newRole,
        branchId: newRole === 'branch_staff' ? newBranchId : '',
        branchName: clampStr(branchName, FIELD_LIMITS.branchName),
        updatedAt: serverTimestamp(),
      });

      // 2. Remove from old branch Master Gate if changing/revoking branch
      if (targetUser.branchId && targetUser.branchId !== newBranchId) {
        batch.delete(doc(db, 'branches', targetUser.branchId, 'staff', targetUser.uid));
      }

      // 3. Add to new branch Master Gate if branch_staff
      if (newRole === 'branch_staff' && newBranchId) {
        batch.set(doc(db, 'branches', newBranchId, 'staff', targetUser.uid), {
          uid: targetUser.uid,
          displayName: clampStr(targetUser.displayName, FIELD_LIMITS.displayName),
          assignedByUid: uid,
          createdAt: serverTimestamp(),
        });
      } else if (targetUser.branchId) {
        batch.delete(doc(db, 'branches', targetUser.branchId, 'staff', targetUser.uid));
      }

      // 4. Sync /admins/{uid}
      if (newRole === 'admin') {
        batch.set(doc(db, 'admins', targetUser.uid), {
          email: clampStr(targetUser.email, 120),
          grantedByUid: uid,
          createdAt: serverTimestamp(),
        });
      } else if (targetUser.uid !== uid) {
        batch.delete(doc(db, 'admins', targetUser.uid));
      }

      await batch.commit();
      notify(`Updated access for ${targetUser.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const saveDailyRate = async (payload: {
    date: string;
    branchId: string;
    itemId: string;
    itemName: string;
    wholesaleRate: number;
    retailRate: number;
    purchaseRate: number;
    existingId?: string;
  }) => {
    const { uid } = requireUid();
    const id = payload.existingId || `rate_${payload.branchId}_${payload.itemId}`;
    const path = `dailyRates/${id}`;
    try {
      await setDoc(doc(db, 'dailyRates', id), {
        date: payload.date,
        branchId: payload.branchId,
        itemId: payload.itemId,
        itemName: clampStr(payload.itemName, FIELD_LIMITS.itemName),
        wholesaleRate: clampNonNeg(payload.wholesaleRate),
        retailRate: clampNonNeg(payload.retailRate),
        purchaseRate: clampNonNeg(payload.purchaseRate),
        isActive: true,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      notify(`Daily rate saved for ${payload.itemName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const addSale: ERPContextValue['addSale'] = async (payload) => {
    const { uid, name } = requireUid();
    const saleId = makeSafeId('sale');
    const invoiceNo = makeDocNo(payload.channel === 'wholesale' ? 'WHL' : 'POS');
    const branchName = clampStr(getBranchName(payload.branchId), FIELD_LIMITS.branchName);
    const path = `branches/${payload.branchId}/sales/${saleId}`;

    const docData = {
      date: payload.date,
      invoiceNo,
      channel: payload.channel,
      branchId: payload.branchId,
      branchName,
      partyId: clampStr(payload.partyId, 128),
      customerName: clampStr(payload.customerName || 'Walk-in Customer', FIELD_LIMITS.partyName),
      itemId: payload.itemId,
      itemName: clampStr(payload.itemName, FIELD_LIMITS.itemName),
      itemCategory: payload.itemCategory,
      birdsCount: clampNonNeg(payload.birdsCount),
      weightKg: clampNonNeg(payload.weightKg),
      rate: clampNonNeg(payload.rate),
      totalAmount: clampNonNeg(payload.totalAmount),
      paidAmount: clampNonNeg(payload.paidAmount),
      paymentStatus: payload.paymentStatus,
      paymentMethod: payload.paymentMethod,
      notes: clampStr(payload.notes, FIELD_LIMITS.notes),
      createdByUid: uid,
      createdByName: name,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'branches', payload.branchId, 'sales', saleId), docData);
      notify(`${payload.channel === 'wholesale' ? 'Wholesale' : 'POS'} bill ${invoiceNo} synced live.`);
      return { id: saleId, ...docData };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateSalePayment: ERPContextValue['updateSalePayment'] = async (branchId, saleId, updates) => {
    const path = `branches/${branchId}/sales/${saleId}`;
    try {
      await updateDoc(doc(db, 'branches', branchId, 'sales', saleId), {
        paidAmount: clampNonNeg(updates.paidAmount),
        paymentStatus: updates.paymentStatus,
        paymentMethod: updates.paymentMethod,
        notes: clampStr(updates.notes, FIELD_LIMITS.notes),
        updatedAt: serverTimestamp(),
      });
      notify('Sale payment status updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteSale = async (branchId: string, saleId: string) => {
    const path = `branches/${branchId}/sales/${saleId}`;
    try {
      await deleteDoc(doc(db, 'branches', branchId, 'sales', saleId));
      notify('Sale record deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addPurchase: ERPContextValue['addPurchase'] = async (payload) => {
    const { uid, name } = requireUid();
    const purchId = makeSafeId('purch');
    const billNo = makeDocNo('PUR');
    const branchName = clampStr(getBranchName(payload.branchId), FIELD_LIMITS.branchName);
    const path = `branches/${payload.branchId}/purchases/${purchId}`;

    try {
      await setDoc(doc(db, 'branches', payload.branchId, 'purchases', purchId), {
        date: payload.date,
        billNo,
        branchId: payload.branchId,
        branchName,
        partyId: payload.partyId,
        supplierName: clampStr(payload.supplierName, FIELD_LIMITS.partyName),
        itemId: payload.itemId,
        itemName: clampStr(payload.itemName, FIELD_LIMITS.itemName),
        itemCategory: payload.itemCategory,
        birdsCount: clampNonNeg(payload.birdsCount),
        weightKg: clampNonNeg(payload.weightKg),
        quantity: clampNonNeg(payload.quantity),
        unit: payload.unit,
        rate: clampNonNeg(payload.rate),
        totalAmount: clampNonNeg(payload.totalAmount),
        paidAmount: clampNonNeg(payload.paidAmount),
        paymentStatus: payload.paymentStatus,
        paymentMethod: payload.paymentMethod,
        notes: clampStr(payload.notes, FIELD_LIMITS.notes),
        createdByUid: uid,
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      notify(`Purchase ${billNo} added to branch stock.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updatePurchasePayment: ERPContextValue['updatePurchasePayment'] = async (
    branchId,
    purchaseId,
    updates
  ) => {
    const path = `branches/${branchId}/purchases/${purchaseId}`;
    try {
      await updateDoc(doc(db, 'branches', branchId, 'purchases', purchaseId), {
        paidAmount: clampNonNeg(updates.paidAmount),
        paymentStatus: updates.paymentStatus,
        paymentMethod: updates.paymentMethod,
        notes: clampStr(updates.notes, FIELD_LIMITS.notes),
        updatedAt: serverTimestamp(),
      });
      notify('Purchase payment updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deletePurchase = async (branchId: string, purchaseId: string) => {
    const path = `branches/${branchId}/purchases/${purchaseId}`;
    try {
      await deleteDoc(doc(db, 'branches', branchId, 'purchases', purchaseId));
      notify('Purchase record deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addProcessingBatch: ERPContextValue['addProcessingBatch'] = async (payload) => {
    const { uid, name } = requireUid();
    const batchId = makeSafeId('proc');
    const batchNo = makeDocNo('PRC');
    const branchName = clampStr(getBranchName(payload.branchId), FIELD_LIMITS.branchName);
    const inWt = clampNonNeg(payload.inputWeightKg);
    const outWt = Math.min(inWt, clampNonNeg(payload.outputWeightKg));
    const wastage = Math.max(0, Math.round((inWt - outWt) * 100) / 100);
    const yieldPercent = inWt > 0 ? Math.min(100, Math.round((outWt / inWt) * 10000) / 100) : 0;
    const path = `branches/${payload.branchId}/processing/${batchId}`;

    try {
      await setDoc(doc(db, 'branches', payload.branchId, 'processing', batchId), {
        date: payload.date,
        batchNo,
        branchId: payload.branchId,
        branchName,
        inputItemId: payload.inputItemId,
        inputItemName: clampStr(payload.inputItemName, FIELD_LIMITS.itemName),
        inputBirds: clampNonNeg(payload.inputBirds),
        inputWeightKg: inWt,
        outputItemId: payload.outputItemId,
        outputItemName: clampStr(payload.outputItemName, FIELD_LIMITS.itemName),
        outputWeightKg: outWt,
        wastageWeightKg: wastage,
        yieldPercent,
        notes: clampStr(payload.notes, FIELD_LIMITS.notes),
        createdByUid: uid,
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      notify(`Processing batch ${batchNo} recorded (${yieldPercent}% yield).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const deleteProcessingBatch = async (branchId: string, batchId: string) => {
    const path = `branches/${branchId}/processing/${batchId}`;
    try {
      await deleteDoc(doc(db, 'branches', branchId, 'processing', batchId));
      notify('Processing batch deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const createStockTransfer: ERPContextValue['createStockTransfer'] = async (payload) => {
    const { uid, name } = requireUid();
    const transferId = makeSafeId('trf');
    const transferNo = makeDocNo('TRF');
    const fromName = clampStr(getBranchName(payload.fromBranchId), FIELD_LIMITS.branchName);
    const toName = clampStr(getBranchName(payload.toBranchId), FIELD_LIMITS.branchName);
    const path = `branches/${payload.fromBranchId}/transfers/${transferId}`;

    const base = {
      date: payload.date,
      transferNo,
      fromBranchId: payload.fromBranchId,
      fromBranchName: fromName,
      toBranchId: payload.toBranchId,
      toBranchName: toName,
      itemId: payload.itemId,
      itemName: clampStr(payload.itemName, FIELD_LIMITS.itemName),
      itemCategory: payload.itemCategory,
      birdsCount: clampNonNeg(payload.birdsCount),
      weightKg: clampNonNeg(payload.weightKg),
      status: 'in_transit' as const,
      notes: clampStr(payload.notes, FIELD_LIMITS.notes),
      createdByUid: uid,
      createdByName: name,
      receivedByUid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'branches', payload.fromBranchId, 'transfers', transferId), {
        ...base,
        direction: 'outgoing',
      });
      batch.set(doc(db, 'branches', payload.toBranchId, 'transfers', transferId), {
        ...base,
        direction: 'incoming',
      });
      await batch.commit();
      notify(`Stock transfer ${transferNo} dispatched to ${toName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const receiveStockTransfer = async (transfer: StockTransfer) => {
    const { uid } = requireUid();
    const path = `branches/${transfer.toBranchId}/transfers/${transfer.id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'branches', transfer.fromBranchId, 'transfers', transfer.id), {
        status: 'received',
        receivedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'branches', transfer.toBranchId, 'transfers', transfer.id), {
        status: 'received',
        receivedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      notify(`Transfer ${transfer.transferNo} confirmed received.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const cancelStockTransfer = async (transfer: StockTransfer) => {
    requireUid();
    const path = `branches/${transfer.fromBranchId}/transfers/${transfer.id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'branches', transfer.fromBranchId, 'transfers', transfer.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'branches', transfer.toBranchId, 'transfers', transfer.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      notify(`Transfer ${transfer.transferNo} cancelled.`, 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const addVoucher: ERPContextValue['addVoucher'] = async (payload) => {
    const { uid, name } = requireUid();
    const vchId = makeSafeId('vch');
    const voucherNo = makeDocNo(payload.voucherType === 'receipt' ? 'RCP' : 'PMT');
    const branchName = clampStr(getBranchName(payload.branchId), FIELD_LIMITS.branchName);
    const path = `branches/${payload.branchId}/vouchers/${vchId}`;

    try {
      await setDoc(doc(db, 'branches', payload.branchId, 'vouchers', vchId), {
        date: payload.date,
        voucherNo,
        voucherType: payload.voucherType,
        branchId: payload.branchId,
        branchName,
        partyId: clampStr(payload.partyId, 128),
        partyName: clampStr(payload.partyName, FIELD_LIMITS.partyName),
        accountLedger: clampStr(payload.accountLedger, FIELD_LIMITS.accountLedger),
        paymentMethod: payload.paymentMethod,
        amount: clampNonNeg(payload.amount),
        notes: clampStr(payload.notes, FIELD_LIMITS.notes),
        createdByUid: uid,
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      notify(
        `${payload.voucherType === 'receipt' ? 'Receipt' : 'Payment'} voucher ${voucherNo} saved.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const deleteVoucher = async (branchId: string, voucherId: string) => {
    const path = `branches/${branchId}/vouchers/${voucherId}`;
    try {
      await deleteDoc(doc(db, 'branches', branchId, 'vouchers', voucherId));
      notify('Voucher deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <ERPContext.Provider
      value={{
        firebaseUser,
        userProfile,
        isAdmin,
        authReady,
        dataLoading,
        signingIn,
        signInWithGoogle,
        logout,
        company,
        branches,
        branchDirectory,
        items,
        parties,
        dailyRates,
        allUsers,
        sales,
        purchases,
        processing,
        transfers,
        vouchers,
        selectedBranchId,
        setSelectedBranchId,
        activeBranchForEntry,
        toast,
        notify,
        clearToast: () => setToast(null),
        saveCompanySettings,
        saveBranch,
        deleteBranch,
        saveItem,
        deleteItem,
        saveParty,
        deleteParty,
        assignUserRoleAndBranch,
        saveDailyRate,
        addSale,
        updateSalePayment,
        deleteSale,
        addPurchase,
        updatePurchasePayment,
        deletePurchase,
        addProcessingBatch,
        deleteProcessingBatch,
        createStockTransfer,
        receiveStockTransfer,
        cancelStockTransfer,
        addVoucher,
        deleteVoucher,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};
