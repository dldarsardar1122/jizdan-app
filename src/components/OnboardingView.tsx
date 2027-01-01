import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe2, RefreshCw, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_EXCHANGE_RATE } from '../data/seed';
import { parseAmountToStored } from '../domain/currency';
import type { Language } from '../domain/types';
import { interpolate, TRANSLATIONS } from '../i18n/translations';

const LANG_OPTIONS: Array<{ id: Language; native: string; label: string }> = [
  { id: 'ckb', native: 'کوردی (سۆرانی)', label: 'RTL' },
  { id: 'ar', native: 'العربية', label: 'RTL' },
  { id: 'en', native: 'English', label: 'LTR' },
];

export function OnboardingView() {
  const { updateSetting, completeFreshOnboarding, loadDemoDataset, isRtl } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [language, setLanguage] = useState<Language>('ckb');
  const [rateInput, setRateInput] = useState(String(DEFAULT_EXCHANGE_RATE));
  const [cashIqdInput, setCashIqdInput] = useState('500000');
  const [cashUsdInput, setCashUsdInput] = useState('200');
  const [fibInput, setFibInput] = useState('0');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const localT = TRANSLATIONS[language];
  const localRtl = language === 'ckb' || language === 'ar';

  const handleSelectLanguage = async (lang: Language) => {
    setLanguage(lang);
    await updateSetting('language', lang);
  };

  const handleNextFromRate = () => {
    const parsed = parseAmountToStored(rateInput, 'IQD');
    if (!parsed || parsed <= 0) {
      setError(localT.invalidRateError);
      return;
    }
    setError('');
    setStep(3);
  };

  const handleStartFresh = async () => {
    const rate = parseAmountToStored(rateInput, 'IQD') ?? DEFAULT_EXCHANGE_RATE;
    const cashIqd = parseAmountToStored(cashIqdInput || '0', 'IQD') ?? 0;
    const cashUsd = parseAmountToStored(cashUsdInput || '0', 'USD') ?? 0;
    const fibIqd = parseAmountToStored(fibInput || '0', 'IQD') ?? 0;

    setBusy(true);
    try {
      await completeFreshOnboarding({
        language,
        ratePer100: rate,
        cashIqd,
        cashUsdCents: cashUsd,
        fibIqd,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSample = async () => {
    const rate = parseAmountToStored(rateInput, 'IQD') ?? DEFAULT_EXCHANGE_RATE;
    setBusy(true);
    try {
      await loadDemoDataset(language, rate);
    } finally {
      setBusy(false);
    }
  };

  const BackIcon = localRtl ? ArrowRight : ArrowLeft;
  const NextIcon = localRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={localRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#F6F7F8] dark:bg-[#090B0E] flex items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm p-6 sm:p-10 animate-sheet-up">
        {/* Top brand + step progress */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F9D7A] flex items-center justify-center text-white">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {localT.appName}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            {interpolate(localT.stepOf, { current: step, total: 3 })}
          </span>
        </div>

        {/* Clean 3-segment progress bar */}
        <div className="grid grid-cols-3 gap-2 mb-8">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-[#0F9D7A]' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 text-[#0F9D7A] text-sm font-medium mb-2">
                <Globe2 className="w-4 h-4" aria-hidden="true" />
                <span>{localT.onboardingTitle}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {localT.chooseLanguageTitle}
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {localT.chooseLanguageDesc}
              </p>
            </div>

            <div className="space-y-2.5">
              {LANG_OPTIONS.map((opt) => {
                const selected = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectLanguage(opt.id)}
                    className={`w-full min-h-[56px] px-4 rounded-2xl border flex items-center justify-between transition-colors ${
                      selected
                        ? 'border-[#0F9D7A] bg-[#0F9D7A]/8 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-800 bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-base font-semibold">{opt.native}</span>
                      <span className="text-xs text-slate-400">{opt.label}</span>
                    </div>
                    {selected && <Check className="w-5 h-5 text-[#0F9D7A]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{localT.next}</span>
                <NextIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 text-[#0F9D7A] text-sm font-medium mb-2">
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{localT.marketRateLabel}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {localT.setRateTitle}
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {localT.setRateDesc}
              </p>
            </div>

            <div>
              <label
                htmlFor="onboarding-rate"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
              >
                {localT.rateLabel}
              </label>
              <div className="relative">
                <input
                  id="onboarding-rate"
                  type="text"
                  inputMode="numeric"
                  value={rateInput}
                  onChange={(e) => {
                    setRateInput(e.target.value);
                    setError('');
                  }}
                  dir="ltr"
                  className="w-full min-h-[54px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F9D7A] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {[148000, 149000, 150000, 151500, 153000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setRateInput(String(preset));
                      setError('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#0F9D7A]/15 hover:text-[#0F9D7A] tabular-nums transition-colors"
                  >
                    {preset.toLocaleString('en-US')}
                  </button>
                ))}
              </div>
              {error && <p className="mt-2 text-xs text-red-500 font-medium">{error}</p>}
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <BackIcon className="w-4 h-4" aria-hidden="true" />
                <span>{localT.back}</span>
              </button>
              <button
                type="button"
                onClick={handleNextFromRate}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{localT.next}</span>
                <NextIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {localT.startingCashTitle}
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {localT.startingCashDesc}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="ob-iqd"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {localT.cashIqdBalance}
                </label>
                <input
                  id="ob-iqd"
                  type="text"
                  inputMode="numeric"
                  value={cashIqdInput}
                  onChange={(e) => setCashIqdInput(e.target.value)}
                  dir="ltr"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="ob-usd"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {localT.cashUsdBalance}
                </label>
                <input
                  id="ob-usd"
                  type="text"
                  inputMode="decimal"
                  value={cashUsdInput}
                  onChange={(e) => setCashUsdInput(e.target.value)}
                  dir="ltr"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="ob-fib"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {localT.fibBalance}
                </label>
                <input
                  id="ob-fib"
                  type="text"
                  inputMode="numeric"
                  value={fibInput}
                  onChange={(e) => setFibInput(e.target.value)}
                  dir="ltr"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleStartFresh}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {localT.startFresh}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleLoadSample}
                className="w-full min-h-[46px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                {localT.loadSampleData}
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 flex items-center justify-center gap-1"
              >
                <BackIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{localT.back}</span>
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#0F9D7A] shrink-0" aria-hidden="true" />
          <span>{localT.offlinePrivacyNote}</span>
        </div>
        {void isRtl}
      </div>
    </div>
  );
}
