import React from 'react';
import { Bird, ShieldCheck, Clock, LogOut, ArrowRight } from 'lucide-react';
import { useERP } from '../context/ERPContext';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, userProfile, isAdmin, authReady, signingIn, signInWithGoogle, logout } =
    useERP();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="w-10 h-10 rounded-xl bg-[#2D3868] text-white flex items-center justify-center animate-pulse">
            <Bird className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">Connecting to PoultryFlow Pro Cloud...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex flex-col lg:flex-row">
        {/* Left Brand Panel */}
        <div className="lg:w-[46%] bg-[#2D3868] text-white p-8 lg:p-14 flex flex-col justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3651D4] flex items-center justify-center shadow-sm">
              <Bird className="w-6 h-6 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">PoultryFlow Pro</span>
          </div>

          <div className="my-12 space-y-5 max-w-md">
            <h1 className="font-display font-bold text-3xl lg:text-4xl leading-tight tracking-tight [text-wrap:balance]">
              Real-Time Multi-Branch Poultry Operations & Accounting
            </h1>
            <p className="text-indigo-200 text-sm leading-relaxed">
              Monitor live birds stock, dressing yields, inter-branch transfers, wholesale invoices,
              retail POS sales, and financial ledgers across every branch instantaneously.
            </p>

            <div className="pt-4 space-y-3 border-t border-white/10 text-sm text-indigo-100">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Admin command view across all branches + branch-locked staff access</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Instant cloud sync between desktop counters and mobile quick-entry</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Complete 11-report accounting, inventory valuation & ledger suite</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-indigo-300">
            PoultryFlow Pro ERP · Real-Time Cloud Sync
          </p>
        </div>

        {/* Right Sign-In Panel */}
        <div className="flex-1 flex items-center justify-center p-8 lg:p-14">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-2xl text-slate-900">Sign in to workspace</h2>
              <p className="text-sm text-slate-500">
                Use your Google account to access your assigned branch or Admin console.
              </p>
            </div>

            <button
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="w-full h-12 px-5 bg-[#3651D4] hover:bg-[#2A42B8] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-slate-700">New branch staff:</strong> Sign in once to
                register your profile. An Admin can assign your branch inside{' '}
                <em>Masters → Users & Roles</em> and your dashboard unlocks automatically.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pending Branch Assignment screen for non-admin users who haven't been assigned a branch yet
  const isAssignedStaff = userProfile?.role === 'branch_staff' && Boolean(userProfile?.branchId);
  if (!isAdmin && !isAssignedStaff) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-xl text-slate-900">
              Pending Branch Assignment
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your account (<span className="font-medium text-slate-900">{firebaseUser.email}</span>)
              is signed in, but an Admin has not yet assigned you to a branch.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">What happens next?</p>
            <p>
              Ask your Admin to open <strong>Masters → Users & Roles</strong> and assign your
              account to a branch. This screen will unlock automatically in real time as soon as
              access is granted.
            </p>
          </div>
          <button
            onClick={logout}
            className="w-full h-11 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
