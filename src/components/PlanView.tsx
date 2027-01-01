import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId } from '../data/db';
import { getCurrentMonthYear } from '../data/seed';
import {
  convertAmount,
  formatMoney,
  parseAmountToStored,
  storedToInputString,
} from '../domain/currency';
import { evaluateBudget, validateDebtRepayment } from '../domain/ledger';
import type { Budget, Currency, Debt, DebtDirection, Transaction } from '../domain/types';
import {
  getCategoryName,
  getDebtNote,
  getDebtPersonName,
  getWalletName,
} from '../i18n/translations';
import { DynamicIcon } from '../utils/icons';

import { GoalsSection } from './GoalsSection';
import { RecurringSection } from './RecurringSection';
import { TripsSection } from './TripsSection';

export type PlanTab = 'BUDGETS' | 'DEBTS' | 'GOALS' | 'RECURRING' | 'TRIPS';

interface PlanViewProps {
  initialTab?: PlanTab;
}

export function PlanView({ initialTab = 'BUDGETS' }: PlanViewProps) {
  const {
    wallets,
    categories,
    transactions,
    budgets,
    debts,
    currentRatePer100,
    settings,
    saveBudget,
    deleteBudget,
    saveDebt,
    deleteDebt,
    addTransaction,
    notify,
    t,
  } = useApp();

  const activeTab = initialTab;
  const [debtDirection, setDebtDirection] = useState<DebtDirection>('OWED_BY_ME');

  // Budget Modal State
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budCatId, setBudCatId] = useState<string>('GLOBAL');
  const [budAmount, setBudAmount] = useState('');
  const [budCurrency, setBudCurrency] = useState<Currency>('IQD');
  const [budThreshold, setBudThreshold] = useState('80');
  const [budError, setBudError] = useState('');

  // Debt Modal State
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [personName, setPersonName] = useState('');
  const [phone, setPhone] = useState('');
  const [dDir, setDDir] = useState<DebtDirection>('OWED_BY_ME');
  const [dTotal, setDTotal] = useState('');
  const [dCurrency, setDCurrency] = useState<Currency>('IQD');
  const [dDueDate, setDDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dInstallment, setDInstallment] = useState(false);
  const [dMonths, setDMonths] = useState('6');
  const [dNote, setDNote] = useState('');
  const [debtError, setDebtError] = useState('');

  // Repayment Modal State
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repayWalletId, setRepayWalletId] = useState('');
  const [repayError, setRepayError] = useState('');

  const currentMonth = getCurrentMonthYear();
  const monthTxs = useMemo(
    () => transactions.filter((tx) => tx.transactionDate.slice(0, 7) === currentMonth),
    [transactions, currentMonth]
  );

  const activeWallets = useMemo(() => wallets.filter((w) => !w.isArchived), [wallets]);
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'EXPENSE' && !c.isArchived),
    [categories]
  );
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const evaluatedBudgets = useMemo(
    () =>
      budgets
        .filter((b) => b.monthYear === currentMonth)
        .map((b) => evaluateBudget(b, monthTxs, currentRatePer100, false))
        .sort((a, b) => (a.budget.categoryId === null ? -1 : b.budget.categoryId === null ? 1 : b.percentage - a.percentage)),
    [budgets, currentMonth, monthTxs, currentRatePer100]
  );

  const filteredDebts = useMemo(
    () =>
      debts
        .filter((d) => d.direction === debtDirection)
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'OPEN' ? -1 : 1;
          return a.dueDate.localeCompare(b.dueDate);
        }),
    [debts, debtDirection]
  );

  const fmt = (val: number, cur: Currency) =>
    formatMoney(val, cur, {
      language: settings.language,
      numeralStyle: settings.numeralStyle,
      hide: settings.hideBalances,
    });

  // Budget Handlers
  const openAddBudget = () => {
    setEditingBudget(null);
    setBudCatId('GLOBAL');
    setBudAmount('');
    setBudCurrency('IQD');
    setBudThreshold('80');
    setBudError('');
    setBudgetModalOpen(true);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b);
    setBudCatId(b.categoryId ?? 'GLOBAL');
    setBudAmount(storedToInputString(b.amountLimit, b.currency));
    setBudCurrency(b.currency);
    setBudThreshold(String(b.alertThresholdPct));
    setBudError('');
    setBudgetModalOpen(true);
  };

  const submitBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseAmountToStored(budAmount, budCurrency);
    if (!limit || limit <= 0) {
      setBudError(t.invalidAmountError);
      return;
    }
    const threshold = Math.min(100, Math.max(10, Number(budThreshold) || 80));
    await saveBudget({
      id: editingBudget?.id ?? createId('bud'),
      categoryId: budCatId === 'GLOBAL' ? null : budCatId,
      amountLimit: limit,
      currency: budCurrency,
      period: 'MONTHLY',
      monthYear: currentMonth,
      alertThresholdPct: threshold,
    });
    notify(t.save);
    setBudgetModalOpen(false);
  };

  // Debt Handlers
  const openAddDebt = () => {
    setEditingDebt(null);
    setPersonName('');
    setPhone('');
    setDDir(debtDirection);
    setDTotal('');
    setDCurrency('IQD');
    setDDueDate(new Date().toISOString().slice(0, 10));
    setDInstallment(false);
    setDMonths('6');
    setDNote('');
    setDebtError('');
    setDebtModalOpen(true);
  };

  const openEditDebt = (d: Debt) => {
    setEditingDebt(d);
    setPersonName(getDebtPersonName(d, settings.language));
    setPhone(d.phone ?? '');
    setDDir(d.direction);
    setDTotal(storedToInputString(d.totalAmount, d.currency));
    setDCurrency(d.currency);
    setDDueDate(d.dueDate);
    setDInstallment(d.isInstallment);
    setDMonths(String(d.installmentMonths ?? 6));
    setDNote(getDebtNote(d, settings.language));
    setDebtError('');
    setDebtModalOpen(true);
  };

  const submitDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim()) {
      setDebtError(t.personNameRequired);
      return;
    }
    const total = parseAmountToStored(dTotal, dCurrency);
    if (!total || total <= 0) {
      setDebtError(t.invalidAmountError);
      return;
    }
    const paid = editingDebt ? Math.min(editingDebt.paidAmount, total) : 0;
    await saveDebt({
      id: editingDebt?.id ?? createId('debt'),
      personName: personName.trim(),
      phone: phone.trim() || null,
      direction: dDir,
      totalAmount: total,
      paidAmount: paid,
      currency: dCurrency,
      dueDate: dDueDate,
      isInstallment: dInstallment,
      installmentMonths: dInstallment ? Math.max(1, Number(dMonths) || 1) : null,
      status: paid >= total ? 'PAID' : 'OPEN',
      note: dNote.trim(),
      createdAt: editingDebt?.createdAt ?? new Date().toISOString(),
    });
    setDebtDirection(dDir);
    notify(t.save);
    setDebtModalOpen(false);
  };

  // Repayment Handlers
  const openRepayModal = (d: Debt) => {
    setPayingDebt(d);
    const remaining = Math.max(0, d.totalAmount - d.paidAmount);
    setRepayAmount(storedToInputString(remaining, d.currency));
    const matchingWallet =
      activeWallets.find((w) => w.currency === d.currency) ?? activeWallets[0];
    setRepayWalletId(matchingWallet?.id ?? '');
    setRepayError('');
  };

  const submitRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebt) return;
    const amount = parseAmountToStored(repayAmount, payingDebt.currency);
    if (!amount || amount <= 0) {
      setRepayError(t.invalidAmountError);
      return;
    }
    const check = validateDebtRepayment(payingDebt, amount);
    if (!check.valid) {
      setRepayError(t.repaymentExceedsError);
      return;
    }
    if (!repayWalletId) {
      setRepayError(t.missingWalletError);
      return;
    }

    const wallet = activeWallets.find((w) => w.id === repayWalletId);
    const walletCurrency = wallet?.currency ?? payingDebt.currency;
    const txAmount =
      walletCurrency === payingDebt.currency
        ? amount
        : convertAmount(amount, payingDebt.currency, walletCurrency, currentRatePer100);

    const linkedTx: Transaction = {
      id: createId('tx'),
      type: payingDebt.direction === 'OWED_BY_ME' ? 'EXPENSE' : 'INCOME',
      amount: txAmount,
      currency: walletCurrency,
      exchangeRatePer100: currentRatePer100,
      walletId: repayWalletId,
      toWalletId: null,
      toAmount: null,
      categoryId: payingDebt.direction === 'OWED_BY_ME' ? 'cat-debts' : 'cat-other',
      debtId: payingDebt.id,
      note: `${t.repaymentLinkedNote}: ${getDebtPersonName(payingDebt, settings.language)}`,
      receiptDataUrl: null,
      transactionDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    await addTransaction(linkedTx);
    notify(t.recordPayment);
    setPayingDebt(null);
  };

  const getDueBadge = (dueDate: string, status: Debt['status']) => {
    if (status === 'PAID') return { label: t.debtPaid, cls: 'text-emerald-600 dark:text-emerald-400' };
    const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
    const diff = Math.round((new Date(dueDate).getTime() - todayMs) / 86400000);
    if (diff < 0) return { label: t.overdue, cls: 'text-red-500 font-semibold' };
    if (diff === 0) return { label: t.dueToday, cls: 'text-amber-600 dark:text-amber-400 font-semibold' };
    if (diff <= 3) return { label: t.dueSoon, cls: 'text-amber-600 dark:text-amber-400' };
    return { label: dueDate, cls: 'text-slate-400' };
  };

  const sectionTitles: Record<PlanTab, string> = {
    BUDGETS: t.tabBudgets,
    DEBTS: t.tabDebts,
    GOALS: t.tabGoals,
    RECURRING: t.tabRecurring,
    TRIPS: t.tripsTitle,
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {sectionTitles[activeTab]}
        </h1>
        {(activeTab === 'BUDGETS' || activeTab === 'DEBTS') && (
          <button
            type="button"
            onClick={activeTab === 'BUDGETS' ? openAddBudget : openAddDebt}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{activeTab === 'BUDGETS' ? t.addBudget : t.addDebt}</span>
          </button>
        )}
      </div>

      {activeTab === 'GOALS' && <GoalsSection />}
      {activeTab === 'RECURRING' && <RecurringSection />}
      {activeTab === 'TRIPS' && <TripsSection />}

      {/* BUDGETS TAB */}
      {activeTab === 'BUDGETS' && (
        <div className="space-y-4">
          {evaluatedBudgets.length === 0 ? (
            <div className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 py-14 px-6 text-center">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.noBudgetsYet}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {t.noBudgetsDesc}
              </p>
              <button
                type="button"
                onClick={openAddBudget}
                className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.addBudget}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {evaluatedBudgets.map((ev) => {
                const cat = ev.budget.categoryId
                  ? categoryMap.get(ev.budget.categoryId)
                  : null;
                const title = cat
                  ? getCategoryName(cat, settings.language)
                  : t.globalBudgetLabel;
                const barColor =
                  ev.health === 'EXCEEDED'
                    ? 'bg-red-500'
                    : ev.health === 'WARNING'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';
                const statusLabel =
                  ev.health === 'EXCEEDED'
                    ? t.budgetExceeded
                    : ev.health === 'WARNING'
                    ? t.budgetWarning
                    : t.budgetSafe;
                const statusColor =
                  ev.health === 'EXCEEDED'
                    ? 'text-red-500'
                    : ev.health === 'WARNING'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400';

                return (
                  <div
                    key={ev.budget.id}
                    className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat?.colorHex ?? '#0F9D7A' }}
                        >
                          {cat ? (
                            <DynamicIcon name={cat.icon} className="w-4 h-4" />
                          ) : (
                            <WalletIcon className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {title}
                          </h3>
                          <p className={`text-xs font-medium mt-0.5 ${statusColor}`}>
                            {statusLabel} · {ev.percentage}%
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditBudget(ev.budget)}
                          aria-label={`${t.edit} ${title}`}
                          className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBudget(ev.budget.id)}
                          aria-label={`${t.delete} ${title}`}
                          className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-transform ${barColor}`}
                        style={{ width: `${Math.min(100, ev.percentage)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {t.spentLabel}:{' '}
                        <strong className="text-slate-900 dark:text-slate-100" dir="ltr">
                          {fmt(ev.spent, ev.budget.currency)}
                        </strong>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {ev.remaining < 0 ? t.overBudgetLabel : t.remainingLabel}:{' '}
                        <strong
                          className={ev.remaining < 0 ? 'text-red-500' : 'text-slate-900 dark:text-slate-100'}
                          dir="ltr"
                        >
                          {fmt(Math.abs(ev.remaining), ev.budget.currency)}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DEBTS TAB */}
      {activeTab === 'DEBTS' && (
        <div className="space-y-4">
          {/* Direction sub-tabs */}
          <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
            {(
              [
                { id: 'OWED_BY_ME', label: t.iOweTab },
                { id: 'OWED_TO_ME', label: t.owedToMeTab },
              ] as const
            ).map((dir) => (
              <button
                key={dir.id}
                type="button"
                onClick={() => setDebtDirection(dir.id)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  debtDirection === dir.id
                    ? 'bg-white dark:bg-[#11151B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {dir.label}
              </button>
            ))}
          </div>

          {filteredDebts.length === 0 ? (
            <div className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 py-14 px-6 text-center">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.noDebtsYet}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {t.noDebtsDesc}
              </p>
              <button
                type="button"
                onClick={openAddDebt}
                className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.addDebt}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDebts.map((debt) => {
                const remaining = Math.max(0, debt.totalAmount - debt.paidAmount);
                const pct =
                  debt.totalAmount > 0
                    ? Math.min(100, Math.round((debt.paidAmount / debt.totalAmount) * 100))
                    : 0;
                const due = getDueBadge(debt.dueDate, debt.status);

                return (
                  <div
                    key={debt.id}
                    className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                          {getDebtPersonName(debt, settings.language)}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className={due.cls}>{due.label}</span>
                          {debt.isInstallment && (
                            <>
                              <span>·</span>
                              <span>{t.isInstallment}</span>
                            </>
                          )}
                          {debt.phone && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 tabular-nums" dir="ltr">
                                <Phone className="w-3 h-3" aria-hidden="true" />
                                {debt.phone}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditDebt(debt)}
                          aria-label={`${t.edit} ${getDebtPersonName(debt, settings.language)}`}
                          className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDebt(debt.id)}
                          aria-label={`${t.delete} ${getDebtPersonName(debt, settings.language)}`}
                          className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          debt.status === 'PAID' ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                      <div>
                        <span className="text-slate-400 block">{t.totalAmount}</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100" dir="ltr">
                          {fmt(debt.totalAmount, debt.currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">{t.paidAmount}</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
                          {fmt(debt.paidAmount, debt.currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">{t.remainingAmount}</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400" dir="ltr">
                          {fmt(remaining, debt.currency)}
                        </span>
                      </div>
                    </div>

                    {debt.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={() => openRepayModal(debt)}
                        className="w-full min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#0F9D7A] hover:text-white text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                      >
                        {t.recordPayment}
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 py-1.5">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{t.debtPaid}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BUDGET MODAL */}
      {budgetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setBudgetModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingBudget ? t.editBudget : t.addBudget}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingBudget ? t.editBudget : t.addBudget}
              </h2>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => setBudgetModalOpen(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={submitBudget} className="space-y-4">
              <div>
                <label htmlFor="bud-cat" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.category}
                </label>
                <select
                  id="bud-cat"
                  value={budCatId}
                  onChange={(e) => setBudCatId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                >
                  <option value="GLOBAL">{t.globalBudgetLabel}</option>
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, settings.language)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label htmlFor="bud-amt" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.budgetLimit}
                  </label>
                  <input
                    id="bud-amt"
                    type="text"
                    dir="ltr"
                    value={budAmount}
                    onChange={(e) => {
                      setBudAmount(e.target.value);
                      setBudError('');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="bud-cur" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.currency}
                  </label>
                  <select
                    id="bud-cur"
                    value={budCurrency}
                    onChange={(e) => setBudCurrency(e.target.value as Currency)}
                    className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="IQD">IQD</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="bud-thr" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.alertAtPct}
                </label>
                <input
                  id="bud-thr"
                  type="number"
                  min={10}
                  max={100}
                  dir="ltr"
                  value={budThreshold}
                  onChange={(e) => setBudThreshold(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                />
              </div>
              {budError && <p className="text-xs text-red-500">{budError}</p>}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEBT MODAL */}
      {debtModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDebtModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingDebt ? t.editDebt : t.addDebt}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto animate-sheet-up"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingDebt ? t.editDebt : t.addDebt}
              </h2>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => setDebtModalOpen(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={submitDebt} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {(['OWED_BY_ME', 'OWED_TO_ME'] as DebtDirection[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDDir(d)}
                    className={`min-h-[36px] text-xs font-semibold rounded-lg ${
                      dDir === d ? 'bg-white dark:bg-[#11151B] shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    {d === 'OWED_BY_ME' ? t.iOweTab : t.owedToMeTab}
                  </button>
                ))}
              </div>
              <div>
                <label htmlFor="debt-name" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.personName}
                </label>
                <input
                  id="debt-name"
                  type="text"
                  value={personName}
                  onChange={(e) => {
                    setPersonName(e.target.value);
                    setDebtError('');
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label htmlFor="debt-phone" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.phoneNumber} ({t.optional})
                </label>
                <input
                  id="debt-phone"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label htmlFor="debt-total" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.totalAmount}
                  </label>
                  <input
                    id="debt-total"
                    type="text"
                    dir="ltr"
                    value={dTotal}
                    onChange={(e) => {
                      setDTotal(e.target.value);
                      setDebtError('');
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="debt-cur" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.currency}
                  </label>
                  <select
                    id="debt-cur"
                    value={dCurrency}
                    onChange={(e) => setDCurrency(e.target.value as Currency)}
                    className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="IQD">IQD</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="debt-due" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.dueDate}
                </label>
                <input
                  id="debt-due"
                  type="date"
                  dir="ltr"
                  value={dDueDate}
                  onChange={(e) => setDDueDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dInstallment}
                  onChange={(e) => setDInstallment(e.target.checked)}
                  className="w-4 h-4 accent-[#0F9D7A]"
                />
                <span>{t.isInstallment}</span>
              </label>
              {dInstallment && (
                <div>
                  <label htmlFor="debt-months" className="block text-xs font-medium text-slate-500 mb-1">
                    {t.installmentMonths}
                  </label>
                  <input
                    id="debt-months"
                    type="number"
                    min={1}
                    dir="ltr"
                    value={dMonths}
                    onChange={(e) => setDMonths(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                  />
                </div>
              )}
              <div>
                <label htmlFor="debt-note" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.note} ({t.optional})
                </label>
                <input
                  id="debt-note"
                  type="text"
                  value={dNote}
                  onChange={(e) => setDNote(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              {debtError && <p className="text-xs text-red-500">{debtError}</p>}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDebtModalOpen(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPAYMENT MODAL */}
      {payingDebt && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPayingDebt(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.recordPayment}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.recordPayment}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {getDebtPersonName(payingDebt, settings.language)} · {t.remainingAmount}:{' '}
              <span dir="ltr" className="font-semibold tabular-nums">
                {fmt(payingDebt.totalAmount - payingDebt.paidAmount, payingDebt.currency)}
              </span>
            </p>
            <form onSubmit={submitRepayment} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="repay-amt" className="text-xs font-medium text-slate-500">
                    {t.repaymentAmount} ({payingDebt.currency})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setRepayAmount(
                        storedToInputString(
                          payingDebt.totalAmount - payingDebt.paidAmount,
                          payingDebt.currency
                        )
                      )
                    }
                    className="text-xs font-medium text-[#0F9D7A] hover:underline"
                  >
                    {t.payFull}
                  </button>
                </div>
                <input
                  id="repay-amt"
                  type="text"
                  dir="ltr"
                  value={repayAmount}
                  onChange={(e) => {
                    setRepayAmount(e.target.value);
                    setRepayError('');
                  }}
                  className="w-full min-h-[48px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-lg font-bold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="repay-wallet" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.wallet}
                </label>
                <select
                  id="repay-wallet"
                  value={repayWalletId}
                  onChange={(e) => setRepayWalletId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                >
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {getWalletName(w, settings.language)} ({w.currency})
                    </option>
                  ))}
                </select>
              </div>
              {repayError && <p className="text-xs text-red-500">{repayError}</p>}
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingDebt(null)}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0F9D7A] text-white text-sm font-semibold"
                >
                  {t.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
