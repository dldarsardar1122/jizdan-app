import { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatExchangeRate, parseAmountToStored } from '../domain/currency';

export function ExchangeRateModal({ onClose }: { onClose: () => void }) {
  const { currentRatePer100, exchangeRates, setMarketRate, notify, settings, t } = useApp();
  const [input, setInput] = useState(String(currentRatePer100));
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmountToStored(input, 'IQD');
    if (!parsed || parsed <= 0) {
      setError(t.invalidRateError);
      return;
    }
    await setMarketRate(parsed);
    notify(formatExchangeRate(parsed, settings.language, settings.numeralStyle));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.exchangeRateManager}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
      >
        <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.exchangeRateManager}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="modal-rate-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.rateLabel}
            </label>
            <input
              id="modal-rate-input"
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError('');
              }}
              className="w-full min-h-[52px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F9D7A] focus:outline-none"
            />
            {error && <p className="text-xs text-red-500 mt-1.5">{error}</p>}
          </div>

          <div className="flex flex-wrap gap-2">
            {[148000, 149500, 150000, 151000, 152500, 154000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setInput(String(preset));
                  setError('');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#0F9D7A]/15 hover:text-[#0F9D7A] tabular-nums transition-colors"
              >
                {preset.toLocaleString('en-US')}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.historicalRateActive}
          </p>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold transition-colors"
            >
              {t.updateRate}
            </button>
          </div>
        </form>

        {exchangeRates.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              {t.rateHistory}
            </h3>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {exchangeRates.slice(0, 6).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between text-xs py-1 text-slate-600 dark:text-slate-300"
                >
                  <span className="tabular-nums text-slate-400">
                    {r.effectiveDate.slice(0, 10)}
                  </span>
                  <span className="font-mono font-medium tabular-nums" dir="ltr">
                    {formatExchangeRate(r.iqdPer100Usd, settings.language, settings.numeralStyle)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
