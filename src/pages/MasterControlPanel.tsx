import React, { useMemo, useState } from 'react';
import {
  Crown, Cloud, UserPlus, Users, History, KeyRound, HardDrive,
  LayoutDashboard, ShieldCheck, Trash2, Plus, CheckCircle2,
  AlertTriangle, LogIn, LogOut, RefreshCw
} from 'lucide-react';
import { useAuth, MASTER_USER_ID } from '../context/AuthContext';
import { MASTER_ADMIN_EMAIL, getAdminEmails } from '../utils/supabase';
import { ActivePage } from '../types/bike';

// Master Control Panel — same structure/naming as OfficeMate's Master Control:
// Cloud Admin sign-in on top, then Pending Approvals / Cloud Users /
// User Management / Access & Credentials (Master PIN change) / Login History /
// Backup & Overview. Tabs whose backend Ma Motors (Supabase) does not have yet
// show a clear not-connected state — never fake data, never PINs/passwords.

type MasterTab =
  | 'overview'
  | 'approvals'
  | 'users'
  | 'members'
  | 'credentials'
  | 'login_history'
  | 'backup';

interface Props {
  bikesCount: number;
  purchasesCount: number;
  salesCount: number;
  onNavigate: (page: ActivePage) => void;
}

interface LoginEntry { id: string; userId: string; status: string; at: string }

const readLoginHistory = (): LoginEntry[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem('mamotors_master_login_history') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
};

const hasCustomPin = (): boolean => {
  try { return Boolean(localStorage.getItem('mamotors_admin_pin')); } catch { return false; }
};

export const MasterControlPanel: React.FC<Props> = ({ bikesCount, purchasesCount, salesCount, onNavigate }) => {
  const { user, changeAdminPin, signInWithGmail, signOut, switchAccount } = useAuth();
  const [tab, setTab] = useState<MasterTab>('overview');

  // Master PIN change
  const [curPin, setCurPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinCustomized, setPinCustomized] = useState<boolean>(hasCustomPin);

  // User Management (admin Gmail list, this device)
  const [adminEmails, setAdminEmails] = useState<string[]>(() => getAdminEmails());
  const [newEmail, setNewEmail] = useState('');
  const [emailErr, setEmailErr] = useState('');

  const history = useMemo(readLoginHistory, [tab]);

  const nav: Array<{ id: MasterTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'approvals', label: 'Pending Approvals', icon: UserPlus },
    { id: 'users', label: 'Cloud Users', icon: Cloud },
    { id: 'members', label: 'User Management', icon: Users },
    { id: 'credentials', label: 'Access & Credentials', icon: KeyRound },
    { id: 'login_history', label: 'Login History', icon: History },
    { id: 'backup', label: 'Backup & Overview', icon: HardDrive },
  ];

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(''); setPinErr('');
    if (!/^\d{4,12}$/.test(newPin)) { setPinErr('নতুন PIN কমপক্ষে ৪ ডিজিটের সংখ্যা হতে হবে।'); return; }
    if (newPin !== confirmPin) { setPinErr('নতুন PIN ও Confirm PIN মিলছে না।'); return; }
    if (!changeAdminPin(curPin, newPin)) { setPinErr('বর্তমান PIN সঠিক নয়।'); return; }
    setCurPin(''); setNewPin(''); setConfirmPin('');
    setPinCustomized(true);
    setPinMsg('Master PIN সফলভাবে পরিবর্তন হয়েছে। এখন থেকে ID 48456 + এই নতুন PIN দিয়ে লগইন হবে।');
  };

  const saveEmails = (list: string[]) => {
    setAdminEmails(list);
    try { localStorage.setItem('mamotors_admin_emails', JSON.stringify(list)); } catch { /* ignore */ }
  };

  const addEmail = (e: React.FormEvent) => {
    e.preventDefault(); setEmailErr('');
    const email = newEmail.trim().toLowerCase();
    if (!email.includes('@')) { setEmailErr('সঠিক Gmail এড্রেস লিখুন।'); return; }
    if (adminEmails.includes(email)) { setEmailErr('এই Gmail ইতিমধ্যে অ্যাডমিন তালিকায় রয়েছে।'); return; }
    saveEmails([...adminEmails, email]); setNewEmail('');
  };

  const notConnected = (title: string, why: string) => (
    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2">
      <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
        <AlertTriangle className="w-4 h-4" /> {title} — Not Connected
      </div>
      <p className="text-xs text-slate-300 leading-relaxed">{why}</p>
    </div>
  );

  const inputCls = 'w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-white font-mono text-sm outline-none';

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
          <Crown className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white leading-tight">Master Control</h1>
          <p className="text-[11px] text-slate-400">MASTER CONTROL · Ma Motors · Master User ID: <span className="font-mono text-amber-300">{MASTER_USER_ID}</span></p>
        </div>
      </div>

      {/* Cloud Admin sign-in (Supabase Google) */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Cloud className="w-4 h-4 text-cyan-400" /> Cloud Admin Sign-in
        </div>
        {user ? (
          <div className="space-y-2">
            <p className="text-xs text-slate-300">
              Signed in: <span className="font-mono text-cyan-300">{user.email}</span>
              {' '}· Role: <span className="font-semibold text-amber-300">{user.role === 'admin' ? 'Admin' : 'Customer'}</span>
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => switchAccount()} className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> Switch Account
              </button>
              <button type="button" onClick={() => signOut()} className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-slate-400 leading-relaxed">
              Supabase cloud-এ admin Gmail দিয়ে sign in করলে cloud data sync হবে। কোন Gmail admin হবে তা User Management তালিকা থেকে ঠিক হয়।
            </p>
            <button type="button" onClick={() => signInWithGmail()} className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <LogIn className="w-3.5 h-3.5" /> Sign in with Gmail (Cloud Admin)
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {nav.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === item.id
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <item.icon className="w-3.5 h-3.5" /> {item.label}
          </button>
        ))}
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800">
        {tab === 'overview' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-white">Workspace Overview</h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Bikes', value: bikesCount },
                { label: 'Purchases', value: purchasesCount },
                { label: 'Sales', value: salesCount },
              ].map((s) => (
                <div key={s.label} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-xl font-bold text-white">{s.value}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Master PIN {pinCustomized
                ? 'এই ডিভাইসে নিজের সেট করা PIN চালু আছে।'
                : 'এখনো নিজের PIN সেট করা হয়নি — Access & Credentials ট্যাব থেকে সব অ্যাপের একই PIN সেট করুন।'}
            </p>
            <button type="button" onClick={() => setTab('credentials')} className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <KeyRound className="w-3.5 h-3.5" /> Master PIN Change
            </button>
          </div>
        )}

        {tab === 'approvals' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">Cloud Access Approval Queue</h2>
            {notConnected('Pending Approvals',
              'Ma Motors-এর Supabase-এ এখনো access-request / approval system নেই (কোনো access_requests টেবিল বা approval RLS policy নেই), তাই Approve / Make Admin / Reject এখানে চালু করা যাচ্ছে না। চালু করতে Supabase-এ approved_users + access_requests টেবিল ও admin-only policy লাগবে। Customer inquiry / sell-request হলো কেনাবেচার লিড, অ্যাকাউন্ট approval নয় — সেগুলো Admin পেজে আছে।')}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">Approved Cloud Users</h2>
            {user && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                বর্তমান Cloud User: <span className="font-mono text-cyan-300">{user.email}</span> · Role: {user.role}
              </div>
            )}
            {notConnected('Cloud Users list',
              'Supabase Auth-এর সব user-এর তালিকা, role toggle বা remove browser থেকে anon key দিয়ে করা যায় না — এর জন্য service-role backend / Edge Function লাগবে, যা এখনো বানানো হয়নি। Admin Gmail তালিকা User Management ট্যাব থেকে এই ডিভাইসে পরিচালনা করা যায়।')}
          </div>
        )}

        {tab === 'members' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">User Management — Admin Gmail</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              এই তালিকার Gmail দিয়ে Supabase-এ sign in করলে Admin role পাবে। তালিকাটা এই ডিভাইসে সংরক্ষিত (localStorage)। Master Admin Gmail সরানো যাবে না।
            </p>
            <div className="text-xs text-slate-300">
              Master Admin: <span className="font-mono text-cyan-300">{MASTER_ADMIN_EMAIL}</span>
            </div>
            <form onSubmit={addEmail} className="flex gap-2">
              <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="admin@gmail.com"
                className="flex-1 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-white text-xs outline-none" />
              <button type="submit" className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Admin
              </button>
            </form>
            {emailErr && <p className="text-xs text-rose-400">{emailErr}</p>}
            <div className="space-y-1.5">
              {adminEmails.map((email) => (
                <div key={email} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <span className="font-mono text-slate-200 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> {email}
                    {email === MASTER_ADMIN_EMAIL.toLowerCase() && <span className="text-amber-300 font-semibold">Master</span>}
                  </span>
                  {email !== MASTER_ADMIN_EMAIL.toLowerCase() && (
                    <button type="button" onClick={() => saveEmails(adminEmails.filter((x) => x !== email))}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer" title="Remove admin">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'credentials' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">Master Credentials &amp; PIN</h2>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1">
              <div>Master User ID: <span className="font-mono font-bold text-amber-300">{MASTER_USER_ID}</span> (সব অ্যাপে একই, বদলানো যাবে না)</div>
              <div>Master PIN: {pinCustomized ? 'নিজের সেট করা PIN চালু আছে (এই ডিভাইসে)' : 'এখনো নিজের PIN সেট হয়নি — প্রথম লগইনের PIN দিয়ে ঢুকে নিচে নতুন PIN সেট করুন'}</div>
              <div className="text-slate-500">PIN এই ডিভাইসেই সংরক্ষিত থাকে, cloud-এ পাঠানো হয় না। অন্য ডিভাইস/অ্যাপে একই PIN নিজে সেট করতে হবে।</div>
            </div>
            <form onSubmit={handleChangePin} className="space-y-3 max-w-sm">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">বর্তমান Master PIN</label>
                <input type="password" inputMode="numeric" maxLength={12} value={curPin}
                  onChange={(e) => setCurPin(e.target.value.replace(/\D/g, ''))} className={inputCls} placeholder="••••" autoComplete="current-password" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">নতুন Master PIN (সব অ্যাপের একই PIN)</label>
                <input type="password" inputMode="numeric" maxLength={12} value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} className={inputCls} placeholder="••••" autoComplete="new-password" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Confirm New PIN</label>
                <input type="password" inputMode="numeric" maxLength={12} value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))} className={inputCls} placeholder="••••" autoComplete="new-password" />
              </div>
              {pinErr && <p className="text-xs text-rose-400">{pinErr}</p>}
              {pinMsg && (
                <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {pinMsg}
                </p>
              )}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                <KeyRound className="w-3.5 h-3.5" /> Change Master PIN
              </button>
            </form>
          </div>
        )}

        {tab === 'login_history' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">Login History</h2>
            <p className="text-xs text-slate-400">এই ডিভাইসে Master Control লগইনের রেকর্ড (cloud login history এখনো connected নয়)।</p>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">এখনো কোনো Master লগইন রেকর্ড নেই। পরের লগইন থেকে এখানে দেখাবে।</p>
            ) : (
              <div className="space-y-1.5">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <span className="text-slate-300">ID <span className="font-mono">{h.userId}</span></span>
                    <span className={h.status === 'success' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                      {h.status === 'success' ? 'Success' : 'Failed'}
                    </span>
                    <span className="text-slate-500">{new Date(h.at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'backup' && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-white">Backup &amp; Overview</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Bikes {bikesCount} · Purchases {purchasesCount} · Sales {salesCount}। Backup export / restore ও cloud sync Settings-এ আছে।
            </p>
            <button type="button" onClick={() => onNavigate('settings')}
              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
              <HardDrive className="w-3.5 h-3.5" /> Open Settings (Backup &amp; Restore)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
