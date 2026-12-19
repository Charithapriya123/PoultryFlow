import React, { useState } from 'react';
import {
  Building2,
  Package,
  Users,
  UserCheck,
  Sliders,
  Plus,
  Trash2,
  Save,
  Shield,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { formatINR, formatInt, formatWeight } from '../lib/format';
import {
  ItemCategory,
  ItemUnit,
  MasterTab,
  PartyType,
  UserRole,
} from '../types';

export const MastersView: React.FC<{ activeTab: MasterTab }> = ({ activeTab }) => {
  const {
    isAdmin,
    company,
    branches,
    items,
    parties,
    allUsers,
    saveCompanySettings,
    saveBranch,
    deleteBranch,
    saveItem,
    deleteItem,
    saveParty,
    deleteParty,
    assignUserRoleAndBranch,
    notify,
  } = useERP();
  const sym = company.currencySymbol || '₹';

  // Branch form
  const [brName, setBrName] = useState('');
  const [brCode, setBrCode] = useState('');
  const [brLoc, setBrLoc] = useState('');
  const [brPhone, setBrPhone] = useState('');
  const [brBirds, setBrBirds] = useState('0');
  const [brWeight, setBrWeight] = useState('0');

  // Item form
  const [itName, setItName] = useState('');
  const [itCat, setItCat] = useState<ItemCategory>('Live');
  const [itUnit, setItUnit] = useState<ItemUnit>('kg');
  const [itRate, setItRate] = useState('150');

  // Party form
  const [ptName, setPtName] = useState('');
  const [ptType, setPtType] = useState<PartyType>('buyer');
  const [ptPhone, setPtPhone] = useState('');
  const [ptAddr, setPtAddr] = useState('');
  const [ptOpenBal, setPtOpenBal] = useState('0');

  // Company settings form
  const [coName, setCoName] = useState(company.companyName);
  const [coTagline, setCoTagline] = useState(company.tagline);
  const [coSymbol, setCoSymbol] = useState(company.currencySymbol || '₹');
  const [coTaxId, setCoTaxId] = useState(company.taxId || '');
  const [coAddr, setCoAddr] = useState(company.address || '');
  const [coPhone, setCoPhone] = useState(company.phone || '');

  // User role drafts
  const [roleDrafts, setRoleDrafts] = useState<Record<string, { role: UserRole; branchId: string }>>({});

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
        <Shield className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="font-display font-bold text-lg text-slate-900">Admin Access Required</h3>
        <p className="text-sm text-slate-500">
          Master configuration is restricted to Admin accounts.
        </p>
      </div>
    );
  }

  if (activeTab === 'branches') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-[#3651D4]" />
            <span>Branches Master</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Add or manage retail outlets, processing hubs, and wholesale depots. All branches sync in real time.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!brName.trim() || !brCode.trim()) return;
              await saveBranch({
                name: brName,
                code: brCode,
                location: brLoc,
                phone: brPhone,
                openingBirds: Number(brBirds) || 0,
                openingWeightKg: Number(brWeight) || 0,
                isActive: true,
              });
              setBrName('');
              setBrCode('');
              setBrLoc('');
              setBrPhone('');
              setBrBirds('0');
              setBrWeight('0');
            }}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-display font-bold text-base text-slate-900">Add New Branch</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Branch Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. South Retail Counter"
                  value={brName}
                  onChange={(e) => setBrName(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Code *</label>
                <input
                  type="text"
                  required
                  placeholder="SRT-04"
                  value={brCode}
                  onChange={(e) => setBrCode(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Location / Address</label>
              <input
                type="text"
                placeholder="Market road, landmark..."
                value={brLoc}
                onChange={(e) => setBrLoc(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                type="text"
                placeholder="+91 98480..."
                value={brPhone}
                onChange={(e) => setBrPhone(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Opening Birds</label>
                <input
                  type="number"
                  min="0"
                  value={brBirds}
                  onChange={(e) => setBrBirds(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Opening Weight (kg)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={brWeight}
                  onChange={(e) => setBrWeight(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 bg-[#3651D4] hover:bg-[#2A42B8] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Branch
            </button>
          </form>

          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">
              Active Branches ({branches.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 pr-3">Branch · Code</th>
                    <th className="py-3 px-2">Location · Phone</th>
                    <th className="py-3 px-2 text-right">Opening Birds</th>
                    <th className="py-3 px-2 text-right">Opening Weight</th>
                    <th className="py-3 pl-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {branches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{b.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{b.code}</div>
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        <div>{b.location || '—'}</div>
                        <div className="text-[11px] text-slate-400">{b.phone}</div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {formatInt(b.openingBirds)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {formatWeight(b.openingWeightKg)} kg
                      </td>
                      <td className="py-3 pl-2 text-right">
                        {branches.length > 1 && (
                          <button
                            onClick={() => deleteBranch(b.id)}
                            className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                            title="Delete branch"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'items') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <Package className="w-6 h-6 text-[#3651D4]" />
            <span>Items & Poultry Products</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure Live Birds, Dressed Cuts, Parts, Feed, and Supplies tracked across branches.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!itName.trim()) return;
              await saveItem({
                name: itName,
                category: itCat,
                unit: itUnit,
                defaultRate: Number(itRate) || 0,
                isActive: true,
              });
              setItName('');
            }}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-display font-bold text-base text-slate-900">Add Poultry Item</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Item Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Boneless Breast, Desi Chicken"
                value={itName}
                onChange={(e) => setItName(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={itCat}
                  onChange={(e) => setItCat(e.target.value as ItemCategory)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="Live">Live</option>
                  <option value="Processed">Processed</option>
                  <option value="Feed">Feed</option>
                  <option value="Medicine">Medicine</option>
                  <option value="Supplies">Supplies</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Unit</label>
                <select
                  value={itUnit}
                  onChange={(e) => setItUnit(e.target.value as ItemUnit)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="kg">kg</option>
                  <option value="pcs">pcs</option>
                  <option value="bags">bags</option>
                  <option value="boxes">boxes</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Default Rate ({sym})
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={itRate}
                onChange={(e) => setItRate(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 bg-[#3651D4] hover:bg-[#2A42B8] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Item
            </button>
          </form>

          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">
              Catalog ({items.length})
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 pr-3">Item Name</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2">Unit</th>
                  <th className="py-3 px-2 text-right">Default Rate</th>
                  <th className="py-3 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-semibold text-slate-900">{it.name}</td>
                    <td className="py-3 px-2 text-slate-600">{it.category}</td>
                    <td className="py-3 px-2 font-mono text-slate-600">{it.unit}</td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold">
                      {formatINR(it.defaultRate, sym)}
                    </td>
                    <td className="py-3 pl-2 text-right">
                      <button
                        onClick={() => deleteItem(it.id)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'parties') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#3651D4]" />
            <span>Parties (Suppliers & Wholesale Buyers)</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage poultry farms, hatcheries, and wholesale buyers with opening balances.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ptName.trim()) return;
              await saveParty({
                name: ptName,
                partyType: ptType,
                phone: ptPhone,
                address: ptAddr,
                openingBalance: Number(ptOpenBal) || 0,
                isActive: true,
              });
              setPtName('');
              setPtPhone('');
              setPtAddr('');
              setPtOpenBal('0');
            }}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-display font-bold text-base text-slate-900">Add Party Account</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Party Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Sri Sai Poultry Farms"
                value={ptName}
                onChange={(e) => setPtName(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Account Type</label>
                <select
                  value={ptType}
                  onChange={(e) => setPtType(e.target.value as PartyType)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  <option value="supplier">Supplier</option>
                  <option value="buyer">Buyer</option>
                  <option value="both">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  placeholder="+91..."
                  value={ptPhone}
                  onChange={(e) => setPtPhone(e.target.value)}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
              <input
                type="text"
                placeholder="Address..."
                value={ptAddr}
                onChange={(e) => setPtAddr(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Opening Balance ({sym}) (+ Dr Receivable / - Cr Payable)
              </label>
              <input
                type="number"
                step="0.01"
                value={ptOpenBal}
                onChange={(e) => setPtOpenBal(e.target.value)}
                className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 bg-[#3651D4] hover:bg-[#2A42B8] text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Save Party
            </button>
          </form>

          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">
              Registered Parties ({parties.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 pr-3">Name · Type</th>
                    <th className="py-3 px-2">Contact · Address</th>
                    <th className="py-3 px-2 text-right">Opening Balance</th>
                    <th className="py-3 pl-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parties.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] uppercase text-slate-400">{p.partyType}</div>
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        <div>{p.phone || '—'}</div>
                        <div className="text-[11px] text-slate-400">{p.address}</div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold">
                        {formatINR(p.openingBalance, sym)}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          onClick={() => deleteParty(p.id)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'users') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
            <UserCheck className="w-6 h-6 text-[#3651D4]" />
            <span>Users & Branch Access Control</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Assign signed-in team members to a specific branch (locked strictly to that branch) or grant full Admin privileges. Changes take effect live without refresh.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3.5 px-5">User · Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Assigned Branch</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUsers.map((u) => {
                  const draft = roleDrafts[u.uid] || { role: u.role, branchId: u.branchId };
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{u.displayName}</div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={draft.role}
                          onChange={(e) =>
                            setRoleDrafts((prev) => ({
                              ...prev,
                              [u.uid]: {
                                ...draft,
                                role: e.target.value as UserRole,
                                branchId:
                                  e.target.value === 'branch_staff'
                                    ? draft.branchId || branches[0]?.id || ''
                                    : '',
                              },
                            }))
                          }
                          className="h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                        >
                          <option value="admin">Admin (All Branches)</option>
                          <option value="branch_staff">Branch Staff (Locked)</option>
                          <option value="pending">Pending / Revoked</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        {draft.role === 'branch_staff' ? (
                          <select
                            value={draft.branchId}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [u.uid]: { ...draft, branchId: e.target.value },
                              }))
                            }
                            className="h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-medium"
                          >
                            {branches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} ({b.code})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-slate-400">
                            {draft.role === 'admin' ? 'All Branches' : 'None'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={async () => {
                            if (draft.role === 'branch_staff' && !draft.branchId) {
                              notify('Select a branch for staff assignment.', 'error');
                              return;
                            }
                            await assignUserRoleAndBranch(u, draft.role, draft.branchId);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#3651D4] hover:bg-[#2A42B8] text-white font-semibold rounded-lg cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Update Access
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Company Settings
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="font-display font-bold text-2xl text-slate-900 flex items-center gap-2.5">
          <Sliders className="w-6 h-6 text-[#3651D4]" />
          <span>Company Branding & Settings</span>
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Customize your company display name in the top bar and printed invoices across all branches in real time.
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await saveCompanySettings({
            companyName: coName,
            tagline: coTagline,
            currencySymbol: coSymbol,
            taxId: coTaxId,
            address: coAddr,
            phone: coPhone,
          });
        }}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Company Display Name (Shown in Header & Invoices) *
          </label>
          <input
            type="text"
            required
            maxLength={80}
            value={coName}
            onChange={(e) => setCoName(e.target.value)}
            className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Dashboard Tagline</label>
          <input
            type="text"
            maxLength={120}
            value={coTagline}
            onChange={(e) => setCoTagline(e.target.value)}
            className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Currency Symbol</label>
            <input
              type="text"
              maxLength={5}
              value={coSymbol}
              onChange={(e) => setCoSymbol(e.target.value)}
              className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">GST / Tax ID</label>
            <input
              type="text"
              maxLength={40}
              value={coTaxId}
              onChange={(e) => setCoTaxId(e.target.value)}
              className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Head Office Phone</label>
            <input
              type="text"
              maxLength={30}
              value={coPhone}
              onChange={(e) => setCoPhone(e.target.value)}
              className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
            <input
              type="text"
              maxLength={200}
              value={coAddr}
              onChange={(e) => setCoAddr(e.target.value)}
              className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>
        </div>

        <button
          type="submit"
          className="h-11 px-6 bg-[#3651D4] hover:bg-[#2A42B8] text-white font-semibold text-sm rounded-xl inline-flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Save Company Settings
        </button>
      </form>
    </div>
  );
};
