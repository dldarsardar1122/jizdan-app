import { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Pencil,
  Plane,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId } from '../data/db';
import { convertAmount, formatMoney, parseAmountToStored, storedToInputString } from '../domain/currency';
import { aggregateExpensesByCategory } from '../domain/ledger';
import type { Currency, Transaction, Trip, TripStatus } from '../domain/types';
import { getCategoryName, getTransactionNote, getWalletName } from '../i18n/translations';
import { COLOR_SWATCHES, DynamicIcon, TRIP_ICON_CHOICES } from '../utils/icons';

export function TripsSection() {
  const {
    wallets,
    categories,
    transactions,
    trips,
    currentRatePer100,
    settings,
    saveTrip,
    deleteTrip,
    setTransactionTrip,
    notify,
    t,
  } = useApp();

  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<Currency>('IQD');
  const [hasBudget, setHasBudget] = useState(false);
  const [icon, setIcon] = useState('Plane');
  const [colorHex, setColorHex] = useState('#3B82F6');
  const [status, setStatus] = useState<TripStatus>('COMPLETED');
  const [error, setError] = useState('');

  // Delete confirmation
  const [pendingDelete, setPendingDelete] = useState<Trip | null>(null);

  // Link-existing search (inside detail view)
  const [linkQuery, setLinkQuery] = useState('');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);

  const fmt = (val: number, cur: Currency, compact = false) =>
    formatMoney(val, cur, {
      language: settings.language,
      numeralStyle: settings.numeralStyle,
      hide: settings.hideBalances,
      compact,
    });

  const visibleTrips = useMemo(
    () =>
      trips
        .filter((trip) => !trip.isArchived)
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'ACTIVE' ? -1 : 1;
          return b.startDate.localeCompare(a.startDate);
        }),
    [trips]
  );
  const archivedTrips = useMemo(() => trips.filter((trip) => trip.isArchived), [trips]);

  const tripSpent = useMemo(() => {
    const map = new Map<string, { iqd: number; usdCents: number }>();
    for (const tx of transactions) {
      if (!tx.tripId || tx.type !== 'EXPENSE') continue;
      const entry = map.get(tx.tripId) ?? { iqd: 0, usdCents: 0 };
      entry.iqd += convertAmount(tx.amount, tx.currency, 'IQD', tx.exchangeRatePer100);
      entry.usdCents += convertAmount(tx.amount, tx.currency, 'USD', tx.exchangeRatePer100);
      map.set(tx.tripId, entry);
    }
    return map;
  }, [transactions]);

  const selectedTrip = trips.find((trip) => trip.id === selectedTripId) ?? null;

  const selectedStats = useMemo(() => {
    if (!selectedTrip) return null;
    const tripTxs = transactions.filter((tx) => tx.tripId === selectedTrip.id);
    const expenses = tripTxs.filter((tx) => tx.type === 'EXPENSE');
    let iqd = 0;
    let usdCents = 0;
    for (const tx of expenses) {
      iqd += convertAmount(tx.amount, tx.currency, 'IQD', tx.exchangeRatePer100);
      usdCents += convertAmount(tx.amount, tx.currency, 'USD', tx.exchangeRatePer100);
    }
    const unifiedIqd =
      iqd + convertAmount(usdCents, 'USD', 'IQD', currentRatePer100);

    const displayCur: Currency = selectedTrip.budgetCurrency ?? 'IQD';
    const breakdown = aggregateExpensesByCategory(tripTxs, displayCur, currentRatePer100, true);

    let spentInBudgetCur: number | null = null;
    let budgetPct: number | null = null;
    if (selectedTrip.budgetAmount !== null && selectedTrip.budgetAmount > 0) {
      spentInBudgetCur = expenses.reduce(
        (sum, tx) => sum + convertAmount(tx.amount, tx.currency, displayCur, currentRatePer100),
        0
      );
      budgetPct = Math.round((spentInBudgetCur / selectedTrip.budgetAmount) * 1000) / 10;
    }

    return { tripTxs, iqd, usdCents, unifiedIqd, breakdown, spentInBudgetCur, budgetPct, displayCur };
  }, [selectedTrip, transactions, currentRatePer100]);

  const linkableTxs = useMemo(() => {
    if (!selectedTrip) return [];
    const q = linkQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => tx.tripId !== selectedTrip.id)
      .filter((tx) => {
        if (!q) return true;
        const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
        const note = `${getTransactionNote(tx, settings.language)} ${tx.note ?? ''}`.toLowerCase();
        const catName = cat ? `${cat.nameCkb} ${cat.nameAr} ${cat.nameEn}`.toLowerCase() : '';
        return note.includes(q) || catName.includes(q);
      })
      .slice(0, 30);
  }, [selectedTrip, transactions, linkQuery, categoryMap, settings.language]);

  const openNewTrip = () => {
    setEditingTrip(null);
    setName('');
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate('');
    setBudgetInput('');
    setBudgetCurrency('IQD');
    setHasBudget(false);
    setIcon('Plane');
    setColorHex('#3B82F6');
    setStatus('COMPLETED');
    setError('');
    setModalOpen(true);
  };

  const openEditTrip = (trip: Trip) => {
    setEditingTrip(trip);
    setName(trip.name);
    setStartDate(trip.startDate);
    setEndDate(trip.endDate ?? '');
    setHasBudget(trip.budgetAmount !== null);
    setBudgetInput(
      trip.budgetAmount !== null ? storedToInputString(trip.budgetAmount, trip.budgetCurrency) : ''
    );
    setBudgetCurrency(trip.budgetCurrency);
    setIcon(trip.icon);
    setColorHex(trip.colorHex);
    setStatus(trip.status);
    setError('');
    setModalOpen(true);
  };

  const submitTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.tripName);
      return;
    }
    let budgetAmount: number | null = null;
    if (hasBudget) {
      budgetAmount = parseAmountToStored(budgetInput, budgetCurrency);
      if (!budgetAmount || budgetAmount <= 0) {
        setError(t.invalidAmountError);
        return;
      }
    }
    await saveTrip({
      id: editingTrip?.id ?? createId('trip'),
      name: trimmed,
      startDate,
      endDate: endDate || null,
      budgetAmount,
      budgetCurrency,
      icon,
      colorHex,
      status,
      isArchived: editingTrip?.isArchived ?? false,
      createdAt: editingTrip?.createdAt ?? new Date().toISOString(),
    });
    setModalOpen(false);
    notify(t.save);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteTrip(pendingDelete.id);
    if (selectedTripId === pendingDelete.id) setSelectedTripId(null);
    notify(t.delete);
    setPendingDelete(null);
  };

  const toggleArchive = async (trip: Trip) => {
    await saveTrip({ ...trip, isArchived: !trip.isArchived });
    if (trip.isArchived === false && selectedTripId === trip.id) setSelectedTripId(null);
    notify(t.save);
  };

  const dateRange = (trip: Trip) =>
    trip.endDate ? `${trip.startDate} — ${trip.endDate}` : trip.startDate;

  // ---------- DETAIL VIEW ----------
  if (selectedTrip && selectedStats) {
    const stats = selectedStats;
    const overBudget =
      stats.budgetPct !== null &&
      stats.spentInBudgetCur !== null &&
      stats.spentInBudgetCur > (selectedTrip.budgetAmount ?? 0);
    return (
      <div className="space-y-5 pb-8">
        <button
          type="button"
          onClick={() => {
            setSelectedTripId(null);
            setLinkQuery('');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F9D7A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t.tripsTitle}</span>
        </button>

        {/* Trip header */}
        <section
          className="rounded-3xl p-6 sm:p-7 text-white"
          style={{ backgroundColor: selectedTrip.colorHex }}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <DynamicIcon name={selectedTrip.icon} className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold truncate">{selectedTrip.name}</h1>
                <p className="text-xs text-white/80 mt-1 tabular-nums" dir="ltr">
                  {dateRange(selectedTrip)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  selectedTrip.status === 'ACTIVE'
                    ? 'bg-white/25'
                    : 'bg-white/15'
                }`}
              >
                {selectedTrip.status === 'ACTIVE' ? t.tripStatusActive : t.tripStatusCompleted}
              </span>
              <button
                type="button"
                onClick={() => openEditTrip(selectedTrip)}
                aria-label={`${t.edit} ${selectedTrip.name}`}
                className="min-w-[36px] min-h-[36px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.tripTotalSpent}</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
              {fmt(stats.iqd, 'IQD')}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.tripSpentIqd}</p>
          </div>
          <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">&nbsp;</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
              {fmt(stats.usdCents, 'USD')}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{t.tripSpentUsd}</p>
          </div>
          <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.tripUnifiedTotal}</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-[#0F9D7A]" dir="ltr">
              {fmt(stats.unifiedIqd, 'IQD')}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5" dir="ltr">
              ≈ {fmt(stats.usdCents + convertAmount(stats.iqd, 'IQD', 'USD', currentRatePer100), 'USD')}
            </p>
          </div>
        </div>

        {/* Budget progress */}
        {selectedTrip.budgetAmount !== null && stats.spentInBudgetCur !== null ? (
          <section className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {t.tripBudgetUsed} ·{' '}
                <strong className="text-slate-900 dark:text-slate-100" dir="ltr">
                  {fmt(stats.spentInBudgetCur, stats.displayCur)}
                </strong>{' '}
                /{' '}
                <strong className="text-slate-900 dark:text-slate-100" dir="ltr">
                  {fmt(selectedTrip.budgetAmount, selectedTrip.budgetCurrency)}
                </strong>
              </span>
              <span
                className={`font-bold tabular-nums ${
                  overBudget ? 'text-red-500' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {stats.budgetPct}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  overBudget ? 'bg-red-500' : stats.budgetPct !== null && stats.budgetPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, stats.budgetPct ?? 0)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {overBudget ? t.overBudgetLabel : t.tripBudgetRemaining}:{' '}
              <span className="font-semibold tabular-nums" dir="ltr">
                {fmt(Math.abs((selectedTrip.budgetAmount ?? 0) - (stats.spentInBudgetCur ?? 0)), stats.displayCur)}
              </span>
            </p>
          </section>
        ) : (
          <p className="text-xs text-slate-400 italic px-1">{t.tripNoBudget}</p>
        )}

        {/* Category breakdown */}
        {stats.breakdown.length > 0 && (
          <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.categoryBreakdown}
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {stats.breakdown.map((row) => {
                const cat = categoryMap.get(row.categoryId);
                return (
                  <div key={row.categoryId} className="px-5 sm:px-6 py-3 flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat?.colorHex ?? '#64748B' }}
                    >
                      <DynamicIcon name={cat?.icon ?? 'MoreHorizontal'} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {getCategoryName(cat, settings.language) || row.categoryId}
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums shrink-0">
                          {row.percentage}% · {row.count}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, row.percentage)}%`,
                            backgroundColor: cat?.colorHex ?? '#64748B',
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0" dir="ltr">
                      {fmt(row.amount, stats.displayCur)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Linked transactions */}
        <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.tripTransactionsTitle} ({stats.tripTxs.length})
            </h2>
          </div>

          {stats.tripTxs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">{t.tripNoTransactions}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {stats.tripTxs.map((tx: Transaction) => {
                const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                const w = walletMap.get(tx.walletId);
                const title =
                  tx.type === 'TRANSFER'
                    ? t.exchangeLabel
                    : getCategoryName(cat, settings.language) || tx.type;
                return (
                  <div key={tx.id} className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: tx.type === 'TRANSFER' ? '#3B82F6' : cat?.colorHex ?? '#64748B' }}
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
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {getTransactionNote(tx, settings.language) || getWalletName(w, settings.language)} ·{' '}
                          {tx.transactionDate.slice(0, 10)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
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
                      </span>
                      <button
                        type="button"
                        onClick={() => setTransactionTrip(tx, null)}
                        aria-label={t.tripUnlinkTx}
                        title={t.tripUnlinkTx}
                        className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Link existing transactions */}
          <div className="px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={linkQuery}
                onChange={(e) => setLinkQuery(e.target.value)}
                placeholder={t.searchTransactionsPlaceholder}
                aria-label={t.searchTransactionsPlaceholder}
                className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F9D7A]/40"
              />
            </div>
            {linkableTxs.length === 0 ? (
              <p className="text-xs text-slate-400">{t.noData}</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-64 overflow-y-auto">
                {linkableTxs.map((tx) => {
                  const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
                  const title =
                    tx.type === 'TRANSFER'
                      ? t.exchangeLabel
                      : getCategoryName(cat, settings.language) || tx.type;
                  return (
                    <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {title}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums" dir="ltr">
                          {tx.transactionDate.slice(0, 10)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-300" dir="ltr">
                          {fmt(tx.amount, tx.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTransactionTrip(tx, selectedTrip.id)}
                          aria-label={t.tripLinkExisting}
                          title={t.tripLinkExisting}
                          className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-[#0F9D7A] hover:bg-[#0F9D7A]/10 transition-colors"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {renderTripModal()}
        {renderDeleteDialog()}
      </div>
    );
  }

  // ---------- LIST VIEW ----------
  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t.tripsTitle}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {visibleTrips.length} {t.tabTrips}
          </p>
        </div>
        <button
          type="button"
          onClick={openNewTrip}
          className="min-h-[40px] px-4 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.newTrip}</span>
        </button>
      </div>

      {visibleTrips.length === 0 && archivedTrips.length === 0 ? (
        <div className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#0F9D7A]/10 text-[#0F9D7A] flex items-center justify-center mx-auto mb-3">
            <Plane className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-slate-100">{t.tripEmptyTitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.tripEmptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleTrips.map((trip) => {
            const spent = tripSpent.get(trip.id) ?? { iqd: 0, usdCents: 0 };
            return (
              <div
                key={trip.id}
                className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTripId(trip.id)}
                    className="flex items-center gap-3 min-w-0 text-start"
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: trip.colorHex }}
                    >
                      <DynamicIcon name={trip.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {trip.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5" dir="ltr">
                        {dateRange(trip)}
                      </p>
                    </div>
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                      trip.status === 'ACTIVE'
                        ? 'bg-[#0F9D7A]/15 text-[#0F9D7A]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {trip.status === 'ACTIVE' ? t.tripStatusActive : t.tripStatusCompleted}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTripId(trip.id)}
                  className="w-full text-start"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.tripTotalSpent}</p>
                  <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
                    {fmt(spent.iqd + convertAmount(spent.usdCents, 'USD', 'IQD', currentRatePer100), 'IQD')}
                  </p>
                  {trip.budgetAmount !== null && (
                    <div className="mt-2">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F9D7A]"
                          style={{
                            width: `${Math.min(100, Math.round(((spent.iqd + convertAmount(spent.usdCents, 'USD', 'IQD', currentRatePer100)) / Math.max(1, convertAmount(trip.budgetAmount, trip.budgetCurrency, 'IQD', currentRatePer100))) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </button>

                <div className="flex items-center gap-1 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  {trip.status === 'ACTIVE' ? (
                    <button
                      type="button"
                      onClick={() => saveTrip({ ...trip, status: 'COMPLETED' })}
                      className="flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.tripMakeCompleted}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => saveTrip({ ...trip, status: 'ACTIVE' })}
                      className="flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-semibold text-[#0F9D7A] hover:bg-[#0F9D7A]/10 inline-flex items-center justify-center gap-1"
                    >
                      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.tripSetActive}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditTrip(trip)}
                    aria-label={`${t.edit} ${trip.name}`}
                    className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleArchive(trip)}
                    aria-label={`${t.archive} ${trip.name}`}
                    className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(trip)}
                    aria-label={`${t.delete} ${trip.name}`}
                    className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {archivedTrips.length > 0 && (
        <div className="pt-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            {t.archived} ({archivedTrips.length})
          </h2>
          <div className="space-y-2">
            {archivedTrips.map((trip) => (
              <div
                key={trip.id}
                className="bg-white/60 dark:bg-[#11151B]/60 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 px-4 py-3 flex items-center justify-between gap-3 opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: trip.colorHex }}
                  >
                    <DynamicIcon name={trip.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {trip.name}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums" dir="ltr">
                      {dateRange(trip)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleArchive(trip)}
                  className="min-h-[34px] px-3 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.unarchive}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {renderTripModal()}
      {renderDeleteDialog()}
    </div>
  );

  function renderTripModal() {
    if (!modalOpen) return null;
    return (
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={() => setModalOpen(false)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingTrip ? t.editTrip : t.newTrip}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto animate-sheet-up"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingTrip ? t.editTrip : t.newTrip}
            </h2>
            <button
              type="button"
              aria-label={t.close}
              onClick={() => setModalOpen(false)}
              className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={submitTrip} className="space-y-4">
            <div>
              <label htmlFor="trip-name" className="block text-xs font-medium text-slate-500 mb-1">
                {t.tripName}
              </label>
              <input
                id="trip-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder={t.tripNamePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="trip-start" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.tripStartDate}
                </label>
                <input
                  id="trip-start"
                  type="date"
                  dir="ltr"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="trip-end" className="block text-xs font-medium text-slate-500 mb-1">
                  {t.tripEndDate}
                </label>
                <input
                  id="trip-end"
                  type="date"
                  dir="ltr"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Budget */}
            <div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasBudget}
                  onChange={(e) => setHasBudget(e.target.checked)}
                  className="w-4 h-4 accent-[#0F9D7A]"
                />
                <span>{t.tripBudget}</span>
              </label>
              {hasBudget && (
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <div className="col-span-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      placeholder="0"
                      aria-label={t.tripBudget}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <select
                    value={budgetCurrency}
                    onChange={(e) => setBudgetCurrency(e.target.value as Currency)}
                    aria-label={t.currency}
                    className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="IQD">IQD</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              )}
            </div>

            {/* Status */}
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1.5">{t.tripStatusLabel}</p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(['ACTIVE', 'COMPLETED'] as TripStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      status === s
                        ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {s === 'ACTIVE' ? t.tripStatusActive : t.tripStatusCompleted}
                  </button>
                ))}
              </div>
            </div>

            {/* Icon & Color */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">{t.iconLabel}</p>
              <div className="flex flex-wrap gap-2">
                {TRIP_ICON_CHOICES.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                      icon === ic
                        ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <DynamicIcon name={ic} className="w-4 h-4" />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => setColorHex(c)}
                    className={`w-7 h-7 rounded-full border-2 ${
                      colorHex === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold"
            >
              {t.save}
            </button>
          </form>
        </div>
      </div>
    );
  }

  function renderDeleteDialog() {
    if (!pendingDelete) return null;
    return (
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        onClick={() => setPendingDelete(null)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.confirmDeleteTrip}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
        >
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.confirmDeleteTrip}
          </h3>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {t.confirmDeleteTripDesc}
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
    );
  }
}
