import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Calendar, Pencil, PiggyBank, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createId } from '../data/db';
import { formatMoney, parseAmountToStored, storedToInputString } from '../domain/currency';
import type { Currency, SavingsGoal } from '../domain/types';
import { getWalletName } from '../i18n/translations';
import { DynamicIcon } from '../utils/icons';

const GOAL_ICONS = ['PiggyBank', 'Laptop', 'Plane', 'Car', 'Home', 'ShieldCheck', 'GraduationCap', 'Gift'];
const GOAL_COLORS = ['#0F9D7A', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6'];

export function GoalsSection() {
  const {
    wallets,
    savingsGoals,
    settings,
    saveSavingsGoal,
    deleteSavingsGoal,
    adjustSavingsGoal,
    notify,
    t,
  } = useApp();

  const activeWallets = useMemo(() => wallets.filter((w) => !w.isArchived), [wallets]);

  // Create / Edit Goal Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [currentInput, setCurrentInput] = useState('0');
  const [currency, setCurrency] = useState<Currency>('IQD');
  const [targetDate, setTargetDate] = useState('');
  const [icon, setIcon] = useState('PiggyBank');
  const [colorHex, setColorHex] = useState('#0F9D7A');
  const [error, setError] = useState('');

  // Deposit / Withdraw Modal
  const [adjustGoal, setAdjustGoal] = useState<SavingsGoal | null>(null);
  const [adjustKind, setAdjustKind] = useState<'DEPOSIT' | 'WITHDRAW'>('DEPOSIT');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustWalletId, setAdjustWalletId] = useState<string>('');
  const [adjustError, setAdjustError] = useState('');

  const openNewGoal = () => {
    setEditingGoal(null);
    setTitle('');
    setTargetInput('');
    setCurrentInput('0');
    setCurrency('IQD');
    setTargetDate('');
    setIcon('PiggyBank');
    setColorHex('#0F9D7A');
    setError('');
    setModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setTitle(g.title);
    setTargetInput(storedToInputString(g.targetAmount, g.currency));
    setCurrentInput(storedToInputString(g.currentAmount, g.currency));
    setCurrency(g.currency);
    setTargetDate(g.targetDate || '');
    setIcon(g.icon || 'PiggyBank');
    setColorHex(g.colorHex || '#0F9D7A');
    setError('');
    setModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError(t.goalTitleRequired);
      return;
    }
    const targetAmt = parseAmountToStored(targetInput, currency);
    if (!targetAmt || targetAmt <= 0) {
      setError(t.invalidAmountError);
      return;
    }
    const currentAmt = parseAmountToStored(currentInput || '0', currency) ?? 0;

    await saveSavingsGoal({
      id: editingGoal?.id ?? createId('goal'),
      title: trimmed,
      targetAmount: targetAmt,
      currentAmount: Math.max(0, currentAmt),
      currency,
      targetDate: targetDate || undefined,
      icon,
      colorHex,
      createdAt: editingGoal?.createdAt ?? new Date().toISOString(),
    });
    setModalOpen(false);
    notify(t.save);
  };

  const openAdjustModal = (g: SavingsGoal, kind: 'DEPOSIT' | 'WITHDRAW') => {
    setAdjustGoal(g);
    setAdjustKind(kind);
    setAdjustAmount('');
    setAdjustWalletId('');
    setAdjustError('');
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustGoal) return;
    const amt = parseAmountToStored(adjustAmount, adjustGoal.currency);
    if (!amt || amt <= 0) {
      setAdjustError(t.invalidAmountError);
      return;
    }
    if (adjustKind === 'WITHDRAW' && amt > adjustGoal.currentAmount) {
      setAdjustError(t.repaymentExceedsError);
      return;
    }
    const notePrefix = adjustKind === 'DEPOSIT' ? t.goalDepositNote : t.goalWithdrawNote;
    await adjustSavingsGoal(
      adjustGoal,
      amt,
      adjustKind,
      adjustWalletId || null,
      `${notePrefix}: ${adjustGoal.title}`
    );
    setAdjustGoal(null);
    notify(t.save);
  };

  const matchingWallets = useMemo(
    () => (adjustGoal ? activeWallets.filter((w) => w.currency === adjustGoal.currency) : []),
    [activeWallets, adjustGoal]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {savingsGoals.length} {t.tabGoals}
        </span>
        <button
          type="button"
          onClick={openNewGoal}
          className="min-h-[40px] px-4 rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.newGoal}</span>
        </button>
      </div>

      {savingsGoals.length === 0 ? (
        <div className="bg-white dark:bg-[#11151B] rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#0F9D7A]/10 text-[#0F9D7A] flex items-center justify-center mx-auto mb-3">
            <PiggyBank className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-slate-100">{t.goalEmptyTitle}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.goalEmptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savingsGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 1000) / 10)
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const isComplete = goal.currentAmount >= goal.targetAmount;

            return (
              <div
                key={goal.id}
                className="bg-white dark:bg-[#11151B] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${goal.colorHex}1F`, color: goal.colorHex }}
                    >
                      <DynamicIcon name={goal.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h3>
                      {goal.targetDate && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 tabular-nums">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          <span>{goal.targetDate}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditGoal(goal)}
                      aria-label={`${t.edit} ${goal.title}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavingsGoal(goal.id)}
                      aria-label={`${t.delete} ${goal.title}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums" dir="ltr">
                      {formatMoney(goal.currentAmount, goal.currency, { language: settings.language, numeralStyle: settings.numeralStyle, hide: settings.hideBalances })}
                      <span className="text-slate-400 font-normal">
                        {' / '}
                        {formatMoney(goal.targetAmount, goal.currency, { language: settings.language, numeralStyle: settings.numeralStyle, hide: settings.hideBalances })}
                      </span>
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        isComplete ? 'text-[#0F9D7A]' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isComplete ? '#0F9D7A' : goal.colorHex,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{isComplete ? t.goalCompleted : t.goalRemaining}</span>
                    {!isComplete && (
                      <span className="font-medium tabular-nums" dir="ltr">
                        {formatMoney(remaining, goal.currency, { language: settings.language, numeralStyle: settings.numeralStyle, hide: settings.hideBalances })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Deposit / Withdraw */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openAdjustModal(goal, 'DEPOSIT')}
                    className="min-h-[38px] px-3 rounded-xl bg-[#0F9D7A]/10 hover:bg-[#0F9D7A]/20 text-[#0F9D7A] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.goalDeposit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAdjustModal(goal, 'WITHDRAW')}
                    disabled={goal.currentAmount <= 0}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.goalWithdraw}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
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
              <h2 className="text-lg font-bold">{editingGoal ? t.editGoal : t.newGoal}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t.goalTitle}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.goalTitlePlaceholder}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.goalTargetAmount}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.goalCurrentSaved}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={currentInput}
                    onChange={(e) => setCurrentInput(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.currency}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['IQD', 'USD'] as Currency[]).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setCurrency(cur)}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold border ${
                          currency === cur
                            ? 'border-[#0F9D7A] bg-[#0F9D7A]/10 text-[#0F9D7A]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    {t.goalTargetDate} ({t.optional})
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>

              {/* Icon & Color */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">{t.iconLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {GOAL_ICONS.map((ic) => (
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
                  {GOAL_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColorHex(hex)}
                      aria-label={hex}
                      className={`w-7 h-7 rounded-full border-2 ${
                        colorHex === hex ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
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
      )}

      {/* Quick Deposit / Withdraw Modal */}
      {adjustGoal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAdjustGoal(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#11151B] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold">{adjustGoal.title}</h2>
              <button
                type="button"
                onClick={() => setAdjustGoal(null)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-4">
              <button
                type="button"
                onClick={() => setAdjustKind('DEPOSIT')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                  adjustKind === 'DEPOSIT'
                    ? 'bg-white dark:bg-[#11151B] text-[#0F9D7A] shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {t.goalDeposit}
              </button>
              <button
                type="button"
                onClick={() => setAdjustKind('WITHDRAW')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                  adjustKind === 'WITHDRAW'
                    ? 'bg-white dark:bg-[#11151B] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {t.goalWithdraw}
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t.amount} ({adjustGoal.currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-base font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  {t.goalLinkWallet} ({t.optional})
                </label>
                <select
                  value={adjustWalletId}
                  onChange={(e) => setAdjustWalletId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                >
                  <option value="">{t.goalNoWallet}</option>
                  {matchingWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {getWalletName(w, settings.language)} ({w.currency})
                    </option>
                  ))}
                </select>
              </div>

              {adjustError && <p className="text-xs text-red-500">{adjustError}</p>}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0F9D7A] hover:bg-[#0C8466] text-white text-sm font-semibold"
              >
                {adjustKind === 'DEPOSIT' ? t.goalDeposit : t.goalWithdraw}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
