import { useMemo, useRef, useState } from 'react';
import { Calculator, Camera, Delete, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId } from '../data/db';
import {
  convertAmount,
  evaluateCalculatorExpression,
  evaluateCalculatorToStored,
  formatExchangeRate,
  formatMoney,
  parseAmountToStored,
  storedToInputString,
} from '../domain/currency';
import type { Currency, Transaction, TransactionType } from '../domain/types';
import { getCategoryName, getTransactionNote, getWalletName } from '../i18n/translations';
import { DynamicIcon } from '../utils/icons';

interface TransactionModalProps {
  editingTx?: Transaction | null;
  onClose: () => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function TransactionModal({ editingTx, onClose }: TransactionModalProps) {
  const {
    wallets,
    categories,
    currentRatePer100,
    settings,
    addTransaction,
    editTransaction,
    trips,
    activeTrip,
    notify,
    t,
  } = useApp();

  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.isArchived || w.id === editingTx?.walletId),
    [wallets, editingTx]
  );

  const initialWallet =
    activeWallets.find((w) => w.id === editingTx?.walletId) ?? activeWallets[0];
  const initialDestWallet =
    activeWallets.find((w) => w.id === editingTx?.toWalletId) ??
    activeWallets.find((w) => w.id !== initialWallet?.id) ??
    activeWallets[0];

  const [type, setType] = useState<TransactionType>(editingTx?.type ?? 'EXPENSE');
  const [currency, setCurrency] = useState<Currency>(
    editingTx?.currency ?? initialWallet?.currency ?? 'IQD'
  );
  const [amountExpr, setAmountExpr] = useState<string>(
    editingTx ? storedToInputString(editingTx.amount, editingTx.currency) : ''
  );
  const [walletId, setWalletId] = useState<string>(initialWallet?.id ?? '');
  const [toWalletId, setToWalletId] = useState<string>(initialDestWallet?.id ?? '');
  const [customToAmount, setCustomToAmount] = useState<string>(
    editingTx?.toAmount !== null && editingTx?.toAmount !== undefined && editingTx.toWalletId
      ? storedToInputString(
          editingTx.toAmount,
          wallets.find((w) => w.id === editingTx.toWalletId)?.currency ?? 'IQD'
        )
      : ''
  );
  const [categoryId, setCategoryId] = useState<string>(editingTx?.categoryId ?? '');
  const [note, setNote] = useState<string>(
    editingTx ? getTransactionNote(editingTx, settings.language) : ''
  );
  const [dateLocal, setDateLocal] = useState<string>(
    toDatetimeLocalValue(editingTx?.transactionDate ?? new Date().toISOString())
  );
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(
    editingTx?.receiptDataUrl ?? null
  );
  const [rateSnapshot, setRateSnapshot] = useState<string>(
    String(editingTx?.exchangeRatePer100 ?? currentRatePer100)
  );
  const [tripId, setTripId] = useState<string>(
    editingTx ? (editingTx.tripId ?? '') : (activeTrip?.id ?? '')
  );
  const [showCalcPad, setShowCalcPad] = useState<boolean>(!editingTx);
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.type === (type === 'INCOME' ? 'INCOME' : 'EXPENSE') &&
          (!c.isArchived || c.id === editingTx?.categoryId)
      ),
    [categories, type, editingTx]
  );

  const effectiveRate = useMemo(() => {
    const parsed = parseAmountToStored(rateSnapshot, 'IQD');
    return parsed && parsed > 0 ? parsed : currentRatePer100;
  }, [rateSnapshot, currentRatePer100]);

  const evaluatedRaw = useMemo(() => evaluateCalculatorExpression(amountExpr), [amountExpr]);
  const storedAmount = useMemo(
    () => evaluateCalculatorToStored(amountExpr, currency),
    [amountExpr, currency]
  );

  const srcWallet = activeWallets.find((w) => w.id === walletId);
  const dstWallet = activeWallets.find((w) => w.id === toWalletId);

  const autoDestAmount = useMemo(() => {
    if (!storedAmount || !dstWallet) return null;
    return convertAmount(storedAmount, currency, dstWallet.currency, effectiveRate);
  }, [storedAmount, currency, dstWallet, effectiveRate]);

  const hasOperator = /[+\-*/×÷]/.test(amountExpr);

  const handleSelectWallet = (newId: string) => {
    setWalletId(newId);
    const w = activeWallets.find((item) => item.id === newId);
    if (w && !editingTx) {
      setCurrency(w.currency);
    }
    if (newId === toWalletId) {
      const other = activeWallets.find((item) => item.id !== newId);
      if (other) setToWalletId(other.id);
    }
    setCustomToAmount('');
  };

  const handleKeyPress = (val: string) => {
    setError('');
    if (val === 'C') {
      setAmountExpr('');
      return;
    }
    if (val === 'BS') {
      setAmountExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (val === '=') {
      if (evaluatedRaw !== null && evaluatedRaw > 0) {
        setAmountExpr(
          currency === 'IQD'
            ? String(Math.round(evaluatedRaw))
            : Number(evaluatedRaw.toFixed(2)).toString()
        );
      }
      return;
    }
    setAmountExpr((prev) => prev + val);
  };

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!storedAmount || storedAmount <= 0) {
      setError(t.invalidAmountError);
      return;
    }
    if (!walletId) {
      setError(t.missingWalletError);
      return;
    }
    if (type === 'TRANSFER') {
      if (!toWalletId || toWalletId === walletId) {
        setError(t.sameWalletError);
        return;
      }
    } else if (!categoryId) {
      // Pick first matching category only if user didn't pick? No — respect validation!
      setError(t.missingCategoryError);
      return;
    }

    const dstCurrency = dstWallet?.currency ?? currency;
    let finalToAmount: number | null = null;
    if (type === 'TRANSFER') {
      if (customToAmount.trim()) {
        finalToAmount = parseAmountToStored(customToAmount, dstCurrency);
      } else {
        finalToAmount = autoDestAmount;
      }
      if (!finalToAmount || finalToAmount <= 0) {
        setError(t.invalidAmountError);
        return;
      }
    }

    const tx: Transaction = {
      id: editingTx?.id ?? createId('tx'),
      type,
      amount: storedAmount,
      currency,
      exchangeRatePer100: effectiveRate,
      walletId,
      toWalletId: type === 'TRANSFER' ? toWalletId : null,
      toAmount: type === 'TRANSFER' ? finalToAmount : null,
      categoryId: type === 'TRANSFER' ? null : categoryId,
      tripId: tripId || null,
      debtId: editingTx?.debtId ?? null,
      note: note.trim(),
      receiptDataUrl,
      transactionDate: new Date(dateLocal).toISOString(),
      createdAt: editingTx?.createdAt ?? new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (editingTx) {
        await editTransaction(editingTx, tx);
        notify(t.updateTransaction);
      } else {
        await addTransaction(tx);
        notify(t.saveTransaction);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const quickPresets =
    currency === 'IQD'
      ? [5000, 10000, 25000, 50000]
      : [5, 10, 25, 100];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingTx ? t.editTransaction : t.newTransaction}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[94vh] flex flex-col overflow-hidden animate-sheet-up"
      >
        {/* Header */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingTx ? t.editTransaction : t.newTransaction}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Segmented Type Selector */}
          <div className="grid grid-cols-3 gap-1 p-1 mt-3 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            {(
              [
                { id: 'EXPENSE', label: t.typeExpense, active: 'bg-red-500 text-white' },
                { id: 'INCOME', label: t.typeIncome, active: 'bg-emerald-500 text-white' },
                { id: 'TRANSFER', label: t.typeTransfer, active: 'bg-blue-500 text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setType(tab.id);
                  setCategoryId('');
                  setError('');
                }}
                className={`min-h-[38px] px-2 text-xs sm:text-sm font-semibold rounded-lg truncate transition-colors ${
                  type === tab.id
                    ? tab.active
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form with scrollable body + sticky bottom submit footer */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {/* Amount + Currency Toggle + Live Math Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="tx-amount-input"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {t.amount}
              </label>
              <button
                type="button"
                onClick={() => setShowCalcPad((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F9D7A] hover:underline"
              >
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showCalcPad ? t.done : t.calculatorHint.split('(')[0]}</span>
              </button>
            </div>

            <div className="flex items-stretch gap-2">
              <input
                id="tx-amount-input"
                type="text"
                dir="ltr"
                value={amountExpr}
                onChange={(e) => {
                  setAmountExpr(e.target.value);
                  setError('');
                }}
                placeholder={currency === 'IQD' ? '12500 + 7500' : '25.50'}
                className="flex-1 min-w-0 min-h-[54px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F9D7A] focus:outline-none"
              />
              {/* One-tap Currency Toggle */}
              <div className="flex bg-slate-100 dark:bg-slate-800 rounded-2xl p-1 shrink-0">
                {(['IQD', 'USD'] as Currency[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => {
                      setCurrency(cur);
                      setCustomToAmount('');
                    }}
                    className={`px-3.5 rounded-xl text-xs font-bold transition-colors ${
                      currency === cur
                        ? 'bg-[#0F9D7A] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick amount presets + live computed total */}
            <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {quickPresets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setAmountExpr(String(p));
                      setError('');
                    }}
                    dir="ltr"
                    className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[#0F9D7A]/15 hover:text-[#0F9D7A] tabular-nums transition-colors"
                  >
                    {currency === 'USD' ? `$${p}` : p.toLocaleString('en-US')}
                  </button>
                ))}
              </div>
              {storedAmount !== null && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums" dir="ltr">
                  {hasOperator ? '= ' : '≈ '}
                  {hasOperator
                    ? formatMoney(storedAmount, currency, {
                        language: settings.language,
                        numeralStyle: settings.numeralStyle,
                        hide: settings.hideBalances,
                      })
                    : formatMoney(
                        convertAmount(
                          storedAmount,
                          currency,
                          currency === 'IQD' ? 'USD' : 'IQD',
                          effectiveRate
                        ),
                        currency === 'IQD' ? 'USD' : 'IQD',
                        {
                          language: settings.language,
                          numeralStyle: settings.numeralStyle,
                          hide: settings.hideBalances,
                        }
                      )}
                </span>
              )}
            </div>

            {/* Built-in Mini Calculator Keypad */}
            {showCalcPad && (
              <div
                dir="ltr"
                className="mt-3 grid grid-cols-4 gap-1.5 p-2 bg-slate-100/80 dark:bg-slate-900 rounded-2xl border border-slate-200/70 dark:border-slate-800"
              >
                {[
                  ['7', '8', '9', '÷'],
                  ['4', '5', '6', '×'],
                  ['1', '2', '3', '-'],
                  [currency === 'IQD' ? '000' : '.', '0', 'BS', '+'],
                ].map((row, rIdx) =>
                  row.map((key) => {
                    const isOp = ['÷', '×', '-', '+'].includes(key);
                    return (
                      <button
                        key={`${rIdx}-${key}`}
                        type="button"
                        aria-label={key === 'BS' ? t.delete : key}
                        onClick={() => handleKeyPress(key)}
                        className={`h-11 rounded-xl text-sm font-semibold tabular-nums flex items-center justify-center active:scale-95 transition-transform ${
                          isOp
                            ? 'bg-[#0F9D7A]/15 text-[#0F9D7A] hover:bg-[#0F9D7A]/25'
                            : 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {key === 'BS' ? <Delete className="w-4 h-4" aria-hidden="true" /> : key}
                      </button>
                    );
                  })
                )}
                <button
                  type="button"
                  onClick={() => handleKeyPress('C')}
                  className="col-span-2 h-10 rounded-xl bg-white dark:bg-[#161B22] text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  C
                </button>
                <button
                  type="button"
                  onClick={() => handleKeyPress('=')}
                  className="col-span-2 h-10 rounded-xl bg-[#0F9D7A] text-white text-sm font-bold hover:bg-[#0C8466]"
                >
                  =
                </button>
              </div>
            )}
          </div>

          {/* Wallets Selector */}
          {type === 'TRANSFER' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tx-from-wallet"
                    className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    {t.fromWallet}
                  </label>
                  <select
                    id="tx-from-wallet"
                    value={walletId}
                    onChange={(e) => handleSelectWallet(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {activeWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {getWalletName(w, settings.language)} ({w.currency})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="tx-to-wallet"
                    className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    {t.toWallet}
                  </label>
                  <select
                    id="tx-to-wallet"
                    value={toWalletId}
                    onChange={(e) => {
                      setToWalletId(e.target.value);
                      setCustomToAmount('');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {activeWallets
                      .filter((w) => w.id !== walletId)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {getWalletName(w, settings.language)} ({w.currency})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {dstWallet && (
                <div>
                  <label
                    htmlFor="tx-received-amount"
                    className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    {t.receivedAmount} ({dstWallet.currency})
                  </label>
                  <input
                    id="tx-received-amount"
                    type="text"
                    dir="ltr"
                    value={customToAmount}
                    onChange={(e) => setCustomToAmount(e.target.value)}
                    placeholder={
                      autoDestAmount !== null
                        ? storedToInputString(autoDestAmount, dstWallet.currency)
                        : '0'
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                  />
                  {autoDestAmount !== null && !customToAmount && (
                    <p className="text-[11px] text-slate-500 mt-1" dir="ltr">
                      {t.autoConverted}:{' '}
                      {formatMoney(autoDestAmount, dstWallet.currency, {
                        language: settings.language,
                        numeralStyle: settings.numeralStyle,
                        hide: settings.hideBalances,
                      })}{' '}
                      ({srcWallet?.currency} → {dstWallet.currency})
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Category Icon Grid */}
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  {t.selectCategory}
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pe-1">
                  {filteredCategories.map((cat) => {
                    const selected = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategoryId(cat.id);
                          setError('');
                        }}
                        className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 text-center transition-colors ${
                          selected
                            ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-slate-900 dark:text-white'
                            : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                          style={{ backgroundColor: cat.colorHex }}
                        >
                          <DynamicIcon name={cat.icon} className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-medium leading-tight line-clamp-2">
                          {getCategoryName(cat, settings.language)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wallet Select */}
              <div>
                <label
                  htmlFor="tx-wallet"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  {t.wallet}
                </label>
                <select
                  id="tx-wallet"
                  value={walletId}
                  onChange={(e) => handleSelectWallet(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                >
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {getWalletName(w, settings.language)} ({w.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Date, Rate Snapshot & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                {t.date}
              </label>
              <input
                id="tx-date"
                type="datetime-local"
                dir="ltr"
                value={dateLocal}
                onChange={(e) => setDateLocal(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="tx-rate-snapshot"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                {t.exchangeRateSnapshot} ($100)
              </label>
              <input
                id="tx-rate-snapshot"
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={rateSnapshot}
                onChange={(e) => setRateSnapshot(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
            >
              {t.note} ({t.optional})
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notePlaceholder}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Trip / Event tag */}
          {trips.some((trip) => !trip.isArchived) && (
            <div>
              <label
                htmlFor="tx-trip"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                {t.tripSelectLabel}
              </label>
              <select
                id="tx-trip"
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">{t.noTripOption}</option>
                {trips
                  .filter((trip) => !trip.isArchived || trip.id === editingTx?.tripId)
                  .map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.name}
                      {trip.status === 'ACTIVE' ? ` (${t.tripStatusActive})` : ''}
                    </option>
                  ))}
              </select>
              {!editingTx && activeTrip && tripId === activeTrip.id && (
                <p className="text-[11px] text-[#0F9D7A] mt-1">
                  {t.tripModeLabel}: {activeTrip.name}
                </p>
              )}
            </div>
          )}

          {/* Receipt photo attachment */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleReceiptChange}
              className="hidden"
            />
            {receiptDataUrl ? (
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <div className="flex items-center gap-2.5">
                  <img
                    src={receiptDataUrl}
                    alt={t.receiptAttached}
                    className="w-10 h-10 object-cover rounded-lg"
                  />
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t.receiptAttached}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptDataUrl(null)}
                  className="text-xs text-red-500 font-medium inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.removeReceipt}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[42px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400 hover:border-[#0F9D7A] hover:text-[#0F9D7A] flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{t.uploadReceipt}</span>
              </button>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-red-500 bg-red-50 dark:bg-red-500/10 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}
          </div>

          {/* Sticky Footer Submit */}
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#11151B] flex items-center justify-between gap-3 shrink-0">
            <span className="text-[11px] text-slate-400 font-mono tabular-nums hidden sm:inline" dir="ltr">
              {formatExchangeRate(effectiveRate, settings.language, settings.numeralStyle)}
            </span>
            <div className="flex gap-2.5 flex-1 sm:flex-none sm:min-w-[240px]">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[46px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {editingTx ? t.updateTransaction : t.saveTransaction}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
