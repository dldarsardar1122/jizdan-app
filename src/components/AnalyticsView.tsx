import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { convertAmount, formatExchangeRate, formatMoney } from '../domain/currency';
import {
  aggregateCashFlow,
  aggregateExpensesByCategory,
  calculatePercentChange,
} from '../domain/ledger';
import type { Currency, TimeframeFilter } from '../domain/types';
import {
  getCategoryName,
  getTransactionNote,
  getWalletName,
  interpolate,
} from '../i18n/translations';
import { exportTransactionsCsv, exportTransactionsExcel } from '../utils/export';
import { DynamicIcon } from '../utils/icons';

function getStartOfWeek(): Date {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = (d.getDay() + 1) % 7; // Saturday start in Iraq/Kurdistan!
  d.setDate(d.getDate() - diff);
  return d;
}

export function AnalyticsView() {
  const { wallets, categories, transactions, currentRatePer100, settings, notify, t } = useApp();

  const [timeframe, setTimeframe] = useState<TimeframeFilter>('MONTH');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [walletFilter, setWalletFilter] = useState<string>('ALL');
  const [currencyFilter, setCurrencyFilter] = useState<'ALL' | Currency>('ALL');
  const [displayCur, setDisplayCur] = useState<Currency>('IQD');
  const [useCurrentRate, setUseCurrentRate] = useState(false);
  const [activeSliceId, setActiveSliceId] = useState<string | null>(null);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const { filteredTxs, periodDays, periodLabel } = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    let start: Date;
    let end: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    let days = 1;
    let label = t.timeframeMonth;

    if (timeframe === 'TODAY') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      days = 1;
      label = `${t.timeframeToday} (${todayStr})`;
    } else if (timeframe === 'WEEK') {
      start = getStartOfWeek();
      days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
      label = t.timeframeWeek;
    } else if (timeframe === 'MONTH') {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      days = Math.max(1, now.getDate());
      label = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    } else if (timeframe === 'YEAR') {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
      label = String(now.getFullYear());
    } else {
      start = new Date(`${customFrom}T00:00:00`);
      end = new Date(`${customTo}T23:59:59`);
      days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
      label = `${customFrom} — ${customTo}`;
    }

    const list = transactions.filter((tx) => {
      const time = new Date(tx.transactionDate).getTime();
      if (time < start.getTime() || time > end.getTime()) return false;
      if (walletFilter !== 'ALL' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter)
        return false;
      if (currencyFilter !== 'ALL' && tx.currency !== currencyFilter) return false;
      return true;
    });

    return { filteredTxs: list, periodDays: days, periodLabel: label };
  }, [timeframe, customFrom, customTo, walletFilter, currencyFilter, transactions, t]);

  const cashFlow = useMemo(
    () => aggregateCashFlow(filteredTxs, displayCur, currentRatePer100, useCurrentRate),
    [filteredTxs, displayCur, currentRatePer100, useCurrentRate]
  );

  const avgDailySpend = Math.round(cashFlow.expense / Math.max(1, periodDays));

  const categoryBreakdown = useMemo(
    () => aggregateExpensesByCategory(filteredTxs, displayCur, currentRatePer100, useCurrentRate),
    [filteredTxs, displayCur, currentRatePer100, useCurrentRate]
  );

  const pieData = useMemo(
    () =>
      categoryBreakdown.map((item) => {
        const cat = categoryMap.get(item.categoryId);
        return {
          id: item.categoryId,
          name: getCategoryName(cat, settings.language) || item.categoryId,
          value: item.amount,
          pct: item.percentage,
          color: cat?.colorHex ?? '#64748B',
          icon: cat?.icon ?? 'MoreHorizontal',
          count: item.count,
        };
      }),
    [categoryBreakdown, categoryMap, settings.language]
  );

  // 6-month Income vs Expense Bar Chart (excluding transfers!)
  const sixMonthData = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; income: number; expense: number }> = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
      months.push({ key, label, income: 0, expense: 0 });
    }
    const idxMap = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      if (tx.type === 'TRANSFER') continue;
      if (walletFilter !== 'ALL' && tx.walletId !== walletFilter) continue;
      if (currencyFilter !== 'ALL' && tx.currency !== currencyFilter) continue;
      const mKey = tx.transactionDate.slice(0, 7);
      const bucket = idxMap.get(mKey);
      if (!bucket) continue;
      const rate = useCurrentRate ? currentRatePer100 : tx.exchangeRatePer100;
      const val = convertAmount(tx.amount, tx.currency, displayCur, rate);
      if (tx.type === 'INCOME') bucket.income += val;
      else bucket.expense += val;
    }
    return months;
  }, [transactions, walletFilter, currencyFilter, useCurrentRate, currentRatePer100, displayCur]);

  // Month-over-Month insight
  const momInsight = useMemo(() => {
    const current = sixMonthData[5]?.expense ?? 0;
    const prev = sixMonthData[4]?.expense ?? 0;
    const pct = calculatePercentChange(current, prev);
    if (pct === null) return t.momNoPrior;
    if (pct < 0) return interpolate(t.momInsightLess, { pct: Math.abs(pct) });
    if (pct > 0) return interpolate(t.momInsightMore, { pct });
    return t.momInsightSame;
  }, [sixMonthData, t]);

  const fmt = (val: number, compact = false) =>
    formatMoney(val, displayCur, {
      language: settings.language,
      numeralStyle: settings.numeralStyle,
      hide: settings.hideBalances,
      compact,
    });

  const handleExportCsv = () => {
    exportTransactionsCsv(filteredTxs, wallets, categories, settings.language, `jizdan-${periodLabel}.csv`);
    notify(t.exportCsv);
  };

  const handleExportExcel = () => {
    exportTransactionsExcel(filteredTxs, wallets, categories, settings.language, `jizdan-${periodLabel}.xlsx`);
    notify(t.exportExcel);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const activeSlice = pieData.find((p) => p.id === activeSliceId) ?? null;

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Exports */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.analyticsTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {useCurrentRate ? t.currentRateActive : t.historicalRateActive} ·{' '}
            <span className="font-mono tabular-nums" dir="ltr">
              {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTxs.length === 0}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151B] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredTxs.length === 0}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151B] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.exportExcel}</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.printPdf}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Timeframe segmented buttons */}
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            {(
              [
                { id: 'TODAY', label: t.timeframeToday },
                { id: 'WEEK', label: t.timeframeWeek },
                { id: 'MONTH', label: t.timeframeMonth },
                { id: 'YEAR', label: t.timeframeYear },
                { id: 'CUSTOM', label: t.timeframeCustom },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  timeframe === tf.id
                    ? 'bg-white dark:bg-[#11151B] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {/* Display Currency + Recalculate Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-slate-800/80 rounded-xl p-1">
              {(['IQD', 'USD'] as Currency[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDisplayCur(c)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                    displayCur === c
                      ? 'bg-[#0F9D7A] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setUseCurrentRate((v) => !v)}
              aria-pressed={useCurrentRate}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${
                useCurrentRate
                  ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.recalculateCurrentRate}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={t.wallet}
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">{t.allWallets}</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {getWalletName(w, settings.language)}
              </option>
            ))}
          </select>

          <select
            aria-label={t.currency}
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value as 'ALL' | Currency)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">{t.allCurrencies}</option>
            <option value="IQD">IQD</option>
            <option value="USD">USD</option>
          </select>

          {timeframe === 'CUSTOM' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label={t.fromDate}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                dir="ltr"
                className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs tabular-nums"
              />
              <span className="text-slate-400 text-xs">—</span>
              <input
                type="date"
                aria-label={t.toDate}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                dir="ltr"
                className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs tabular-nums"
              />
            </div>
          )}
        </div>
      </div>

      {/* Print-only Statement Header */}
      <div className="hidden print-only mb-6 pb-4 border-b border-slate-300">
        <h1 className="text-2xl font-bold">{t.appName} — {t.statementTitle}</h1>
        <p className="text-sm mt-1">
          {t.statementPeriod}: {periodLabel} · {t.marketRateLabel}:{' '}
          {formatExchangeRate(currentRatePer100, settings.language, settings.numeralStyle)}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalIncome}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400" dir="ltr">
            {fmt(cashFlow.income)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalExpense}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-red-500 dark:text-red-400" dir="ltr">
            {fmt(cashFlow.expense)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.avgDailySpend}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
            {fmt(avgDailySpend)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.txCount}</p>
          <p className="mt-1 text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {cashFlow.transactionCount}
          </p>
        </div>
      </div>

      {/* Month-over-Month Insight */}
      <div className="bg-[#0F9D7A]/8 dark:bg-[#0F9D7A]/12 border border-[#0F9D7A]/20 rounded-2xl px-5 py-3.5 text-sm font-medium text-[#0B6B53] dark:text-emerald-200">
        {momInsight}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Donut Chart: Category Breakdown */}
        <section className="lg:col-span-5 bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
            {t.categoryBreakdown}
          </h2>
          {activeSlice && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 tabular-nums">
              {activeSlice.name} · {activeSlice.pct}% · <span dir="ltr">{fmt(activeSlice.value)}</span>
            </p>
          )}
          {pieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              {t.noData}
            </div>
          ) : (
            <div className="h-64" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    isAnimationActive={false}
                    onClick={(_, index) => {
                      const item = pieData[index];
                      if (!item) return;
                      setActiveSliceId((prev) => (prev === item.id ? null : item.id));
                    }}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={entry.color}
                        opacity={activeSliceId && activeSliceId !== entry.id ? 0.35 : 1}
                        className="cursor-pointer outline-none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => fmt(Number(val))}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid rgba(148,163,184,0.25)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Grouped Bar Chart: Last 6 Months */}
        <section className="lg:col-span-7 bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
            {t.incomeVsExpense6M}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sixMonthData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => fmt(Number(v), true).replace(/ د\.ع| IQD/g, '')}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(val) => fmt(Number(val))}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148,163,184,0.25)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name={t.typeIncome} fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                <Bar dataKey="expense" name={t.typeExpense} fill="#EF4444" radius={[6, 6, 0, 0]} maxBarSize={24} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Breakdown List (Top 3 highlighted subtly via ordering & numbers) */}
      <section className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.topCategories}
          </h2>
        </div>
        {pieData.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">{t.noData}</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {pieData.map((row) => (
              <div
                key={row.id}
                onClick={() => setActiveSliceId((prev) => (prev === row.id ? null : row.id))}
                className={`px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                  activeSliceId === row.id
                    ? 'bg-[#0F9D7A]/6'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: row.color }}
                  >
                    <DynamicIcon name={row.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {row.name}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {row.pct}% · {row.count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, row.pct)}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                </div>
                <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 shrink-0" dir="ltr">
                  {fmt(row.value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Print-only Transaction Ledger Table for styled RTL/LTR PDF Monthly Statement */}
      <section className="hidden print-only mt-8">
        <h2 className="text-lg font-bold mb-3 pb-2 border-b border-slate-300">
          {t.recentTransactions} ({filteredTxs.length})
        </h2>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-300 text-start">
              <th className="py-2 px-2 text-start">{t.date}</th>
              <th className="py-2 px-2 text-start">{t.category}</th>
              <th className="py-2 px-2 text-start">{t.wallet}</th>
              <th className="py-2 px-2 text-start">{t.note}</th>
              <th className="py-2 px-2 text-end">{t.amount}</th>
              <th className="py-2 px-2 text-end">{t.exchangeRateSnapshot}</th>
            </tr>
          </thead>
          <tbody>
            {filteredTxs.map((tx) => {
              const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
              const w = wallets.find((item) => item.id === tx.walletId);
              return (
                <tr key={tx.id} className="border-b border-slate-200">
                  <td className="py-1.5 px-2 tabular-nums" dir="ltr">
                    {tx.transactionDate.slice(0, 10)}
                  </td>
                  <td className="py-1.5 px-2">
                    {tx.type === 'TRANSFER'
                      ? t.exchangeLabel
                      : getCategoryName(cat, settings.language) || tx.type}
                  </td>
                  <td className="py-1.5 px-2">
                    {w ? getWalletName(w, settings.language) : tx.walletId}
                  </td>
                  <td className="py-1.5 px-2">{getTransactionNote(tx, settings.language)}</td>
                  <td className="py-1.5 px-2 text-end font-semibold tabular-nums" dir="ltr">
                    {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}
                    {formatMoney(tx.amount, tx.currency, {
                      language: settings.language,
                      numeralStyle: settings.numeralStyle,
                      hide: settings.hideBalances,
                    })}
                  </td>
                  <td className="py-1.5 px-2 text-end font-mono tabular-nums" dir="ltr">
                    {tx.exchangeRatePer100.toLocaleString('en-US')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
