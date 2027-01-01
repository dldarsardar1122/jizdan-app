import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCurrentMonthYear } from '../data/seed';
import { convertAmount, formatExchangeRate, formatMoney, storedToInputString } from '../domain/currency';
import {
  aggregateCashFlow,
  calculateNetWorth,
  evaluateBudget,
  isRecurringDue,
} from '../domain/ledger';
import type { DisplayCurrency, Transaction } from '../domain/types';
import type { PlanTab } from './PlanView';
import {
  hasActiveTransactionFilters,
  INITIAL_TRANSACTION_FILTERS,
  TransactionFilterBar,
  type TransactionFiltersState,
} from './TransactionFilterBar';
import {
  getCategoryName,
  getTransactionNote,
  getWalletName,
  interpolate,
} from '../i18n/translations';
import { DynamicIcon } from '../utils/icons';

interface HomeViewProps {
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenRateModal: () => void;
  onGoToPlan: (tab: PlanTab) => void;
}

export function HomeView({
  onAddTransaction,
  onEditTransaction,
  onOpenRateModal,
  onGoToPlan,
}: HomeViewProps) {
  const {
    wallets,
    categories,
    transactions,
    budgets,
    debts,
    recurringTransactions,
    activeTrip,
    currentRatePer100,
    settings,
    updateSetting,
    removeTransaction,
    logRecurringOccurrence,
    notify,
    t,
  } = useApp();

  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [filters, setFilters] = useState<TransactionFiltersState>(INITIAL_TRANSACTION_FILTERS);
  const [tripOnly, setTripOnly] = useState(false);

  const activeWallets = useMemo(() => wallets.filter((w) => !w.isArchived), [wallets]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);

  const netWorth = useMemo(
    () => calculateNetWorth(activeWallets, currentRatePer100),
    [activeWallets, currentRatePer100]
  );

  const currentMonth = getCurrentMonthYear();
  const monthTxs = useMemo(
    () => transactions.filter((tx) => tx.transactionDate.slice(0, 7) === currentMonth),
    [transactions, currentMonth]
  );

  const flowCurrency = settings.displayCurrency === 'USD' ? 'USD' : 'IQD';
  const monthFlow = useMemo(
    () => aggregateCashFlow(monthTxs, flowCurrency, currentRatePer100, false),
    [monthTxs, flowCurrency, currentRatePer100]
  );

  // Subtle alert banners for budgets >= threshold and debts due soon / overdue
  const alertBudgetCount = useMemo(() => {
    return budgets
      .filter((b) => b.monthYear === currentMonth)
      .filter((b) => evaluateBudget(b, monthTxs, currentRatePer100).percentage >= b.alertThresholdPct)
      .length;
  }, [budgets, currentMonth, monthTxs, currentRatePer100]);

  const dueSoonDebtCount = useMemo(() => {
    const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
    return debts.filter((d) => {
      if (d.status === 'PAID') return false;
      const dueMs = new Date(d.dueDate).getTime();
      const diffDays = Math.round((dueMs - todayMs) / 86400000);
      return diffDays <= 3;
    }).length;
  }, [debts]);

  const filtersActive = hasActiveTransactionFilters(filters);

  const filteredTransactions = useMemo(() => {
    const tripSource =
      tripOnly && activeTrip
        ? transactions.filter((tx) => tx.tripId === activeTrip.id)
        : transactions;
    if (!filtersActive) return tripSource;
    const query = filters.search.trim().toLowerCase();
    const numericQuery = query.replace(/,/g, '');

    return tripSource.filter((tx) => {
      const dateKey = tx.transactionDate.slice(0, 10);
      if (filters.startDate && dateKey < filters.startDate) return false;
      if (filters.endDate && dateKey > filters.endDate) return false;
      if (filters.currency !== 'ALL' && tx.currency !== filters.currency) return false;
      if (
        filters.walletId !== 'ALL' &&
        tx.walletId !== filters.walletId &&
        tx.toWalletId !== filters.walletId
      ) {
        return false;
      }
      if (filters.type !== 'ALL' && tx.type !== filters.type) return false;
      if (filters.categoryId !== 'ALL' && tx.categoryId !== filters.categoryId) return false;

      if (query) {
        const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
        const localizedNote = getTransactionNote(tx, settings.language).toLowerCase();
        const rawNote = (tx.note || '').toLowerCase();
        const catNames = cat
          ? `${cat.nameCkb} ${cat.nameAr} ${cat.nameEn}`.toLowerCase()
          : tx.type === 'TRANSFER'
            ? t.exchangeLabel.toLowerCase()
            : '';
        const amountStr = storedToInputString(tx.amount, tx.currency).toLowerCase();
        const matchesText =
          localizedNote.includes(query) ||
          rawNote.includes(query) ||
          catNames.includes(query) ||
          (numericQuery.length > 0 &&
            (amountStr.includes(numericQuery) || String(tx.amount).includes(numericQuery)));
        if (!matchesText) return false;
      }

      return true;
    });
  }, [transactions, filters, filtersActive, categoryMap, settings.language, t.exchangeLabel, tripOnly, activeTrip]);

  const filteredFlow = useMemo(
    () => aggregateCashFlow(filteredTransactions, flowCurrency, currentRatePer100, false),
    [filteredTransactions, flowCurrency, currentRatePer100]
  );

  // Group recent or filtered transactions by day
  const groupedRecent = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const yest = new Date();
    yest.setDate(yest.getDate() - 1);
    const yestStr = yest.toISOString().slice(0, 10);

    const source = filtersActive || tripOnly ? filteredTransactions : transactions.slice(0, 24);
    const groups = new Map<string, { label: string; items: Transaction[] }>();
    for (const tx of source) {
      const dateKey = tx.transactionDate.slice(0, 10);
      if (!groups.has(dateKey)) {
        const label =
          dateKey === todayStr ? t.today : dateKey === yestStr ? t.yesterday : dateKey;
        groups.set(dateKey, { label, items: [] });
      }
      groups.get(dateKey)!.items.push(tx);
    }
    return Array.from(groups.entries());
  }, [transactions, filteredTransactions, filtersActive, tripOnly, t.today, t.yesterday]);

  const activeTripStats = useMemo(() => {
    if (!activeTrip) return null;
    let iqd = 0;
    let usdCents = 0;
    for (const tx of transactions) {
      if (tx.tripId !== activeTrip.id || tx.type !== 'EXPENSE') continue;
      iqd += convertAmount(tx.amount, tx.currency, 'IQD', tx.exchangeRatePer100);
      usdCents += convertAmount(tx.amount, tx.currency, 'USD', tx.exchangeRatePer100);
    }
    return { iqd, usdCents };
  }, [activeTrip, transactions, currentRatePer100]);

  const dueRecurring = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return recurringTransactions.filter((item) => isRecurringDue(item, todayStr));
  }, [recurringTransactions]);

  const fmt = (amount: number, currency: 'IQD' | 'USD', showPlus = false) =>
    formatMoney(amount, currency, {
      language: settings.language,
      numeralStyle: settings.numeralStyle,
      hide: settings.hideBalances,
      showPlus,
    });

  const handleDisplayCurrency = (mode: DisplayCurrency) => {
    updateSetting('displayCurrency', mode);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await removeTransaction(pendingDelete);
    notify(t.delete);
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Grid: Net Worth Hero + Monthly Income/Expense */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Net Worth Card */}
        <section className="lg:col-span-7 bg-[#0F2A24] dark:bg-[#0D1E1A] text-white rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm font-medium text-emerald-100/80">{t.netWorth}</span>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-white/10 rounded-xl p-1">
                {(
                  [
                    { id: 'SPLIT', label: t.splitView },
                    { id: 'IQD', label: 'IQD' },
                    { id: 'USD', label: 'USD' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleDisplayCurrency(mode.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                      settings.displayCurrency === mode.id
                        ? 'bg-white text-[#0F2A24]'
                        : 'text-emerald-50/80 hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => updateSetting('hideBalances', !settings.hideBalances)}
                aria-label={settings.hideBalances ? t.showBalances : t.hideBalances}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                {settings.hideBalances ? (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="my-6">
            {settings.displayCurrency === 'SPLIT' ? (
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                <div className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight" dir="ltr">
                  {fmt(netWorth.totalIqdWalletBalance, 'IQD')}
                </div>
                <span className="hidden sm:inline text-emerald-300/40 text-2xl font-light">+</span>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums text-emerald-200 tracking-tight" dir="ltr">
                  {fmt(netWorth.totalUsdWalletBalance, 'USD')}
                </div>
              </div>
            ) : settings.displayCurrency === 'IQD' ? (
              <div>
                <div className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight" dir="ltr">
                  {fmt(netWorth.unifiedInIqd, 'IQD')}
                </div>
                <div className="mt-1.5 text-sm text-emerald-100/70 tabular-nums" dir="ltr">
                  ≈ {fmt(netWorth.unifiedInUsdCents, 'USD')}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight" dir="ltr">
                  {fmt(netWorth.unifiedInUsdCents, 'USD')}
                </div>
                <div className="mt-1.5 text-sm text-emerald-100/70 tabular-nums" dir="ltr">
                  ≈ {fmt(netWorth.unifiedInIqd, 'IQD')}
                </div>
              </div>
            )}
          </div>

          {/* Exchange rate badge (tap to edit) */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onOpenRateModal}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-50 hover:text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>{t.marketRateLabel}:</span>
              <span className="font-mono tabular-nums font-semibold" dir="ltr">
                {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
              </span>
              <span className="text-emerald-200/70 underline underline-offset-2 text-xs">
                {t.tapToEditRate}
              </span>
            </button>
          </div>
        </section>

        {/* Monthly Income / Expense Summary Cards */}
        <section className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {t.thisMonthIncome}
              </p>
              <p
                className="mt-1.5 text-lg sm:text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 truncate"
                dir="ltr"
              >
                {fmt(monthFlow.income, flowCurrency, true)}
              </p>
            </div>
            <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {t.thisMonthExpense}
              </p>
              <p
                className="mt-1.5 text-lg sm:text-2xl font-bold tabular-nums text-red-500 dark:text-red-400 truncate"
                dir="ltr"
              >
                {fmt(monthFlow.expense, flowCurrency)}
              </p>
            </div>
            <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-500 dark:text-red-400 items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
        </section>
      </div>

      {/* Subtle Alert Links (only when real alerts exist) */}
      {(alertBudgetCount > 0 || dueSoonDebtCount > 0 || dueRecurring.length > 0) && (
        <div className="space-y-3">
          {(alertBudgetCount > 0 || dueSoonDebtCount > 0) && (
            <div className="flex flex-wrap gap-3">
              {alertBudgetCount > 0 && (
                <button
                  type="button"
                  onClick={() => onGoToPlan('BUDGETS')}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  {interpolate(t.budgetAlertBanner, { count: alertBudgetCount })}
                </button>
              )}
              {dueSoonDebtCount > 0 && (
                <button
                  type="button"
                  onClick={() => onGoToPlan('DEBTS')}
                  className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/30 text-blue-800 dark:text-blue-200 text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  {interpolate(t.debtReminderBanner, { count: dueSoonDebtCount })}
                </button>
              )}
            </div>
          )}

          {dueRecurring.length > 0 && (
            <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onGoToPlan('RECURRING')}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:underline"
                >
                  <Repeat className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{interpolate(t.recurringDueBanner, { count: dueRecurring.length })}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {dueRecurring.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={async () => {
                      await logRecurringOccurrence(item);
                      notify(t.recurringLoggedSuccess);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#11151B] border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 dark:hover:bg-emerald-500/20 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{item.title}</span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      ({fmt(item.amount, item.currency)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Trip / Event Mode banner */}
      {activeTrip && activeTripStats && (
        <button
          type="button"
          onClick={() => onGoToPlan('TRIPS')}
          className="w-full text-start rounded-2xl p-4 sm:p-5 flex items-center gap-4 border transition-opacity hover:opacity-90"
          style={{
            backgroundColor: `${activeTrip.colorHex}14`,
            borderColor: `${activeTrip.colorHex}55`,
          }}
        >
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: activeTrip.colorHex }}
          >
            <DynamicIcon name={activeTrip.icon} className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: activeTrip.colorHex }}>
              {t.tripModeLabel}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {activeTrip.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums" dir="ltr">
              {activeTrip.endDate
                ? `${activeTrip.startDate} — ${activeTrip.endDate}`
                : activeTrip.startDate}
              {' · '}
              {fmt(activeTripStats.iqd + convertAmount(activeTripStats.usdCents, 'USD', 'IQD', currentRatePer100), 'IQD')}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0F9D7A] shrink-0">{t.viewDetails}</span>
        </button>
      )}

      {/* Multi-Wallet Horizontal Carousel */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.walletsTitle}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeWallets.length}
          </span>
        </div>
        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
          {activeWallets.map((w) => (
            <div
              key={w.id}
              className="min-w-[215px] lg:min-w-0 bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 flex flex-col justify-between shrink-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: w.colorHex }}
                >
                  <DynamicIcon name={w.icon} className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-slate-400">{w.currency}</span>
              </div>
              <div className="mt-4">
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {getWalletName(w, settings.language)}
                </p>
                <p
                  className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100"
                  dir="ltr"
                >
                  {fmt(w.currentBalance, w.currency)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Grouped Recent Transactions */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.recentTransactions}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            {activeTrip && (
              <button
                type="button"
                onClick={() => setTripOnly((v) => !v)}
                aria-pressed={tripOnly}
                className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  tripOnly
                    ? 'bg-[#0F9D7A]/15 text-[#0F9D7A]'
                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Plane className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeTrip.name}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onAddTransaction}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D7A] hover:text-[#0C8466] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.addTransaction}</span>
            </button>
          </div>
        </div>

        {transactions.length > 0 && (
          <TransactionFilterBar
            filters={filters}
            onChange={setFilters}
            onClear={() => setFilters(INITIAL_TRANSACTION_FILTERS)}
            matchCount={filteredTransactions.length}
            filteredIncomeText={
              filteredFlow.income > 0 ? fmt(filteredFlow.income, flowCurrency) : undefined
            }
            filteredExpenseText={
              filteredFlow.expense > 0 ? fmt(filteredFlow.expense, flowCurrency) : undefined
            }
          />
        )}

        {transactions.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.noTransactionsYet}
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.noTransactionsDesc}
            </p>
            <button
              type="button"
              onClick={onAddTransaction}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.logFirstTransaction}</span>
            </button>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.noMatchingTransactions}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.noMatchingTransactionsDesc}
            </p>
            <button
              type="button"
              onClick={() => setFilters(INITIAL_TRANSACTION_FILTERS)}
              className="mt-4 min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {groupedRecent.map(([dateKey, group]) => (
              <div key={dateKey}>
                <div className="px-5 sm:px-6 py-2 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {group.label}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {group.items.map((tx) => {
                    const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                    const srcWallet = walletMap.get(tx.walletId);
                    const dstWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : undefined;
                    const title =
                      tx.type === 'TRANSFER'
                        ? t.exchangeLabel
                        : getCategoryName(cat, settings.language) || t.typeExpense;

                    const localizedNote = getTransactionNote(tx, settings.language);
                    const metaParts = [
                      localizedNote,
                      tx.type === 'TRANSFER'
                        ? `${getWalletName(srcWallet, settings.language)} → ${getWalletName(dstWallet, settings.language)}`
                        : getWalletName(srcWallet, settings.language),
                    ].filter(Boolean);

                    return (
                      <div
                        key={tx.id}
                        className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                            style={{
                              backgroundColor:
                                tx.type === 'TRANSFER' ? '#3B82F6' : cat?.colorHex ?? '#64748B',
                            }}
                          >
                            {tx.type === 'TRANSFER' ? (
                              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <DynamicIcon name={cat?.icon ?? 'MoreHorizontal'} className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {metaParts.join(' · ')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-end">
                            <p
                              dir="ltr"
                              className={`text-sm font-bold tabular-nums ${
                                tx.type === 'INCOME'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : tx.type === 'TRANSFER'
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}
                              {fmt(tx.amount, tx.currency)}
                            </p>
                            {tx.type === 'TRANSFER' && tx.toAmount !== null && dstWallet && (
                              <p
                                dir="ltr"
                                className="text-[11px] text-slate-400 tabular-nums mt-0.5"
                              >
                                → {fmt(tx.toAmount, dstWallet.currency)}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5">
                            {tx.receiptDataUrl && (
                              <button
                                type="button"
                                onClick={() => setReceiptPreview(tx.receiptDataUrl)}
                                aria-label={t.receiptAttached}
                                className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0F9D7A] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label={`${t.edit} ${title} ${localizedNote}`}
                              className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(tx)}
                              aria-label={`${t.delete} ${title} ${localizedNote}`}
                              className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.confirmDeleteTx}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.confirmDeleteTx}
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {t.confirmDeleteTxDesc}
            </p>
            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 min-h-[44px] rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Preview Dialog */}
      {receiptPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setReceiptPreview(null)}
        >
          <div className="max-w-lg w-full bg-white dark:bg-[#11151B] rounded-2xl p-3">
            <img
              src={receiptPreview}
              alt={t.receiptAttached}
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
            <button
              type="button"
              onClick={() => setReceiptPreview(null)}
              className="mt-3 w-full min-h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
