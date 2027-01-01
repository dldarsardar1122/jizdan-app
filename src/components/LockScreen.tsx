import { useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { hashPin } from '../utils/crypto';

export function LockScreen() {
  const { settings, unlock, t } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 4) {
      const hashed = await hashPin(next);
      if (hashed === settings.appLockPinHash) {
        unlock();
      } else {
        setError(t.wrongPinError);
        setTimeout(() => setPin(''), 250);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] dark:bg-[#090B0E] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[#0F9D7A]/10 text-[#0F9D7A] flex items-center justify-center mx-auto mb-4">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t.appName}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.enterPinPrompt}</p>

        {/* 4 PIN indicator dots */}
        <div className="flex items-center justify-center gap-4 my-6" dir="ltr">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition-colors ${
                i < pin.length
                  ? 'bg-[#0F9D7A]'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs font-medium text-red-500 mb-4">{error}</p>}

        {/* Tactile keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 active:scale-95 transition-transform"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            type="button"
            aria-label={t.delete}
            onClick={handleBackspace}
            className="h-14 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/60 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
