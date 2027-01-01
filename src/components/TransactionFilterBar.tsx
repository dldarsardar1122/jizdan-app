import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Currency, TransactionType } from '../domain/types';
import { getCategoryName, getWalletName, interpolate } from '../i18n/translations';

export type DatePreset = 'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'LAST_MONTH' | 'CUSTOM';

export interface TransactionFiltersState {
  search: string;
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  currency: 'ALL' | Currency;
  walletId: string;
  type: 'ALL' | TransactionType;
  categoryId: string;
}

export const INITIAL_TRANSACTION_FILTERS: TransactionFiltersState = {
  search: '',
  datePreset: 'ALL',
  startDate: '',
  endDate: '',
  currency: 'ALL',
  walletId: 'ALL',
  type: 'ALL',
  categoryId: 'ALL',
};

export function hasActiveTransactionFilters(f: TransactionFiltersState): boolean {
  return (
    f.search.trim() !== '' ||
    f.datePreset !== 'ALL' ||
    f.startDate !== '' ||
    f.endDate !== '' ||
    f.currency !== 'ALL' ||
    f.walletId !== 'ALL' ||
    f.type !== 'ALL' ||
    f.categoryId !== 'ALL'
  );
}

export function getDateRangeForPreset(preset: Exclude<DatePreset, 'ALL' | 'CUSTOM'>): {
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  if (preset === 'TODAY') {
    const today = toIso(now);
    return { startDate: today, endDate: today };
  }
  if (preset === 'WEEK') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return { startDate: toIso(start), endDate: toIso(now) };
  }
  if (preset === 'MONTH') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { startDate: toIso(start), endDate: toIso(end) };
  }
  // LAST_MONTH
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { startDate: toIso(start), endDate: toIso(end) };
}

interface TransactionFilterBarProps {
  filters: TransactionFiltersState;
  onChange: (next: TransactionFiltersState) => void;
  onClear: () => void;
  matchCount: number;
  filteredIncomeText?: string;
  filteredExpenseText?: string;
}

export function TransactionFilterBar({
  filters,
  onChange,
  onClear,
  matchCount,
  filteredIncomeText,
  filteredExpenseText,
}: TransactionFilterBarProps) {
  const { wallets, categories, settings, t } = useApp();
  const [expanded, setExpanded] = useState(false);

  const isActive = hasActiveTransactionFilters(filters);
  const activeFilterCount = [
    filters.datePreset !== 'ALL' || filters.startDate !== '' || filters.endDate !== '',
    filters.currency !== 'ALL',
    filters.walletId !== 'ALL',
    filters.type !== 'ALL',
    filters.categoryId !== 'ALL',
  ].filter(Boolean).length;

  const handlePreset = (preset: DatePreset) => {
    if (preset === 'ALL') {
      onChange({ ...filters, datePreset: 'ALL', startDate: '', endDate: '' });
      return;
    }
    if (preset === 'CUSTOM') {
      onChange({ ...filters, datePreset: 'CUSTOM' });
      return;
    }
    const range = getDateRangeForPreset(preset);
    onChange({ ...filters, datePreset: preset, ...range });
  };

  return (
    <div className="px-5 sm:px-6 py-3.5 border-b border-slate-100 dark:border-slate-800/80 space-y-3 bg-slate-50/40 dark:bg-slate-900/20">
      {/* Search + Filter Toggle Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder={t.searchTransactionsPlaceholder}
            aria-label={t.searchTransactionsPlaceholder}
            className="w-full min-h-[40px] ps-10 pe-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F9D7A]/40 focus:border-[#0F9D7A]"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: '' })}
              aria-label={t.clearFilters}
              className="absolute top-1/2 -translate-y-1/2 end-2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
            expanded || activeFilterCount > 0
              ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.filterToggle}</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#0F9D7A] text-white text-[10px] leading-none tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        {isActive && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-500 inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.clearFilters}</span>
          </button>
        )}
      </div>

      {/* Collapsible Filter Controls */}
      {expanded && (
        <div className="pt-2 space-y-3 border-t border-slate-200/70 dark:border-slate-800/80">
          {/* Quick Date Presets */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: t.presetAllTime },
                { id: 'TODAY', label: t.today },
                { id: 'WEEK', label: t.timeframeWeek },
                { id: 'MONTH', label: t.timeframeMonth },
                { id: 'LAST_MONTH', label: t.presetLastMonth },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePreset(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filters.datePreset === p.id
                    ? 'bg-[#0F9D7A] text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* 5-column responsive filter grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {/* Start Date */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.startDate}
              </label>
              <input
                type="date"
                dir="ltr"
                value={filters.startDate}
                onChange={(e) =>
                  onChange({ ...filters, datePreset: 'CUSTOM', startDate: e.target.value })
                }
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.endDate}
              </label>
              <input
                type="date"
                dir="ltr"
                value={filters.endDate}
                onChange={(e) =>
                  onChange({ ...filters, datePreset: 'CUSTOM', endDate: e.target.value })
                }
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* Currency */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.currency}
              </label>
              <select
                value={filters.currency}
                onChange={(e) =>
                  onChange({ ...filters, currency: e.target.value as 'ALL' | Currency })
                }
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">{t.allCurrencies}</option>
                <option value="IQD">IQD</option>
                <option value="USD">USD</option>
              </select>
            </div>

            {/* Wallet */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {t.wallet}
              </label>
              <select
                value={filters.walletId}
                onChange={(e) => onChange({ ...filters, walletId: e.target.value })}
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">{t.allWallets}</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {getWalletName(w, settings.language)} ({w.currency})
                  </option>
                ))}
              </select>
            </div>

            {/* Type & Category */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.typeExpense} / {t.typeIncome}
                </label>
                <select
                  value={filters.type}
                  onChange={(e) =>
                    onChange({ ...filters, type: e.target.value as 'ALL' | TransactionType })
                  }
                  className="w-full min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="ALL">{t.allTypes}</option>
                  <option value="EXPENSE">{t.typeExpense}</option>
                  <option value="INCOME">{t.typeIncome}</option>
                  <option value="TRANSFER">{t.typeTransfer}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.category}
                </label>
                <select
                  value={filters.categoryId}
                  onChange={(e) => onChange({ ...filters, categoryId: e.target.value })}
                  className="w-full min-h-[38px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="ALL">{t.allCategories}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, settings.language)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Summary */}
      {isActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
          <span className="font-semibold tabular-nums">
            {interpolate(t.matchingTransactionsCount, { count: matchCount })}
          </span>
          {(filteredIncomeText || filteredExpenseText) && (
            <div className="flex items-center gap-3 tabular-nums" dir="ltr">
              {filteredIncomeText && (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  +{filteredIncomeText}
                </span>
              )}
              {filteredExpenseText && (
                <span className="text-red-500 dark:text-red-400 font-semibold">
                  -{filteredExpenseText}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
