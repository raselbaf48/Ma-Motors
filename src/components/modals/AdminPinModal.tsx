import React, { useState, useEffect, useRef } from 'react';
import { Crown, X, Check, KeyRound, LogIn } from 'lucide-react';
import { MASTER_USER_ID } from '../../context/AuthContext';

interface AdminPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  verifyPin: (pin: string, userId?: string) => boolean;
}

// Master Control login — same system as OfficeMate: fixed Master User ID
// 48456 + Master PIN (set by the Master himself in Master Control Panel →
// Access & Credentials). No default PIN is shown here.
export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  verifyPin
}) => {
  const [userId, setUserId] = useState(MASTER_USER_ID);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setUserId(MASTER_USER_ID);
      setPin('');
      setError('');
      setIsSuccess(false);
      setTimeout(() => pinRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuccess) return;
    if (verifyPin(pin, userId)) {
      setIsSuccess(true);
      setError('');
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 300);
    } else {
      setError('ভুল Master User ID বা PIN! আবার চেষ্টা করুন।');
      setPin('');
      pinRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pt-2 text-center">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
            {isSuccess ? (
              <Check className="w-7 h-7 text-emerald-400 animate-in zoom-in" />
            ) : (
              <Crown className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-bold text-white mt-3">Master Control</h2>
          <p className="text-xs text-slate-400 mt-1">
            Master User ID ও PIN দিয়ে Master Control Panel আনলক করুন
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">Master User ID</label>
            <input
              type="text"
              inputMode="numeric"
              value={userId}
              onChange={(e) => setUserId(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-white font-mono text-sm outline-none"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">Master PIN</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-amber-400/70 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={pinRef}
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={12}
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 12)); setError(''); }}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl pl-9 pr-3 py-2.5 text-white font-mono text-sm outline-none"
                placeholder="••••"
                autoComplete="current-password"
              />
            </div>
          </div>

          <div className="min-h-[20px] text-center">
            {isSuccess ? (
              <p className="text-xs text-emerald-400 font-medium flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" /> সঠিক! Master Control Panel খুলছে...
              </p>
            ) : error ? (
              <p className="text-xs text-rose-400 font-medium">{error}</p>
            ) : (
              <p className="text-[11px] text-slate-500">সব অ্যাপে একই Master ID: {MASTER_USER_ID}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={pin.length < 4 || isSuccess}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <LogIn className="w-4 h-4" />
            <span>Master Control Login</span>
          </button>
        </form>
      </div>
    </div>
  );
};
