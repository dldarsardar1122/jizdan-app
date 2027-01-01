import { useMemo, useState } from 'react';
import { CheckCircle2, Pause, Pencil, Play, Plus, Repeat, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId } from '../data/db';
import { formatMoney, parseAmountToStored, storedToInputString } from '../domain/currency';
import { isRecurringDue } from '../domain/ledger';
import type { RecurringFrequency, RecurringTransaction } from '../domain/types';
import { getCategoryName, getWalletName } from '../i18n/translations';
import { DynamicIcon } from '../utils/icons';

export function RecurringSection() {
  const {
    wallets,
    categories,
    recurringTransactions,
    settings,
    saveRecurringTransaction,
    deleteRecurringTransaction,
    toggleRecurringPause,
    logRecurringOccurrence,
    notify,
    t,
  } = useApp();

  const activeWallets = useMemo(() => wallets.filter((w) => !w.isArchived), [wallets]);
  const walletMap = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringTransaction | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amountInput, setAmountInput] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('MONTHLY');
  const [nextDueDate, setNextDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type && !c.isArchived),
    [categories, type]
  );

  const frequencyLabel = (freq: RecurringFrequency): string => {
    switch (freq) {
      case 'DAILY':
        return t.freqDaily;
      case 'WEEKLY':
        return t.freqWeekly;
      case 'MONTHLY':
        return t.freqMonthly;
      case 'YEARLY':
        return t.freqYearly;
    }
  };

  const openNew = () => {
    const defaultWallet = activeWallets[0]?.id ?? '';
    const defaultCat = categories.find((c) => c.type === 'EXPENSE' && !c.isArchived)?.id ?? '';
    setEditingItem(null);
    setTitle('');
    setType('EXPENSE');
    setAmountInput('');
    setWalletId(defaultWallet);
    setCategoryId(defaultCat);
    setFrequency('MONTHLY');
    setNextDueDate(new Date().toISOString().slice(0, 10));
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditingItem(item);
    setTitle(item.title);
    setType(item.type);
    setAmountInput(storedToInputString(item.amount, item.currency));
    setWalletId(item.walletId);
    setCategoryId(item.categoryId ?? '');
    setFrequency(item.frequency);
    setNextDueDate(item.nextDueDate);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(t.recurringTitleRequired);
      return;
    }
    const selectedWallet = walletMap.get(walletId);
    if (!selectedWallet) {
      setError(t.missingWalletError);
      return;
    }
    const parsedAmount = parseAmountToStored(amountInput, selectedWallet.currency);
    if (!parsedAmount || parsedAmount <= 0) {
      setError(t.invalidAmountError);
      return;
    }

    await saveRecurringTransaction({
      id: editingItem?.id ?? createId('rec'),
      title: trimmed,
      type,
      amount: parsedAmount,
      currency: selectedWallet.currency,
      walletId: selectedWallet.id,
      categoryId: categoryId || null,
      frequency,
      nextDueDate,
      isPaused: editingItem?.isPaused ?? false,
      createdAt: editingItem?.createdAt ?? new Date().toISOString(),
    });
    setModalOpen(false);
    notify(t.save);
  };

  const handleLogNow = async (item: RecurringTransaction) => {
    await logRecurringOccurrence(item);
    notify(t.recurringLoggedSuccess);
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {recurringTransactions.length} {t.tabRecurring}
        </span>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[40px] px-4 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.newRecurring}</span>
        </button>
      </div>

      {recurringTransactions.length === 0 ? (
        <div className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#0F9D7A]/10 text-[#0F9D7A] flex items-center justify-center mx-auto mb-3">
            <Repeat className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-slate-100">{t.recurringEmptyTitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.recurringEmptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recurringTransactions.map((item) => {
            const cat = item.categoryId ? categoryMap.get(item.categoryId) : undefined;
            const wallet = walletMap.get(item.walletId);
            const due = isRecurringDue(item, todayStr);

            return (
              <div
                key={item.id}
                className={`bg-white dark:bg-[#11151B] rounded-2xl border p-5 space-y-3.5 transition-opacity ${
                  item.isPaused
                    ? 'border-slate-200/60 dark:border-slate-800/60 opacity-70'
                    : due
                      ? 'border-amber-300 dark:border-amber-500/40'
                      : 'border-slate-200/80 dark:border-slate-800/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${cat?.colorHex ?? '#0F9D7A'}1F`,
                        color: cat?.colorHex ?? '#0F9D7A',
                      }}
                    >
                      <DynamicIcon name={cat?.icon ?? 'Repeat'} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </h3>
                        {item.isPaused && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {t.recurringPausedBadge}
                          </span>
                        )}
                        {due && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                            {t.recurringDueNow}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {[
                          cat ? getCategoryName(cat, settings.language) : null,
                          wallet ? getWalletName(wallet, settings.language) : null,
                          frequencyLabel(item.frequency),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleRecurringPause(item)}
                      aria-label={item.isPaused ? t.recurringResume : t.recurringPause}
                      title={item.isPaused ? t.recurringResume : t.recurringPause}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {item.isPaused ? (
                        <Play className="w-3.5 h-3.5 text-[#0F9D7A]" aria-hidden="true" />
                      ) : (
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`${t.edit} ${item.title}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRecurringTransaction(item.id)}
                      aria-label={`${t.delete} ${item.title}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <div>
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        item.type === 'INCOME'
                          ? 'text-[#0F9D7A]'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                      dir="ltr"
                    >
                      {item.type === 'INCOME' ? '+' : '-'}
                      {formatMoney(item.amount, item.currency, { language: settings.language, numeralStyle: settings.numeralStyle, hide: settings.hideBalances })}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.recurringNextDue}: {item.nextDueDate}
                    </p>
                  </div>

                  {!item.isPaused && (
                    <button
                      type="button"
                      onClick={() => handleLogNow(item)}
                      className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        due
                          ? 'bg-[#0F9D7A] hover:bg-[#0C8466] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.recurringLogNow}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Recurring Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editingItem ? t.editRecurring : t.newRecurring}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(['EXPENSE', 'INCOME'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setType(kind);
                      const firstCat = categories.find((c) => c.type === kind && !c.isArchived);
                      setCategoryId(firstCat?.id ?? '');
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                      type === kind
                        ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {kind === 'EXPENSE' ? t.typeExpense : t.typeIncome}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t.recurringTitle}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.recurringTitlePlaceholder}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.wallet}
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    {activeWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {getWalletName(w, settings.language)} ({w.currency})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.amount} ({walletMap.get(walletId)?.currency ?? 'IQD'})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t.category}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                >
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, settings.language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.recurringFrequency}
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="DAILY">{t.freqDaily}</option>
                    <option value="WEEKLY">{t.freqWeekly}</option>
                    <option value="MONTHLY">{t.freqMonthly}</option>
                    <option value="YEARLY">{t.freqYearly}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.recurringNextDue}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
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
      )}
    </div>
  );
}
