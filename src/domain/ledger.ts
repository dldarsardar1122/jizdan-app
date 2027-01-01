import { convertAmount } from './currency';
import type {
  Budget,
  Currency,
  Debt,
  RecurringFrequency,
  RecurringTransaction,
  Transaction,
  Wallet,
} from './types';

export interface LedgerState {
  wallets: Wallet[];
  debts: Debt[];
}

/**
 * Compute wallet and debt balance mutations for applying or reversing a single transaction.
 * direction = 1 applies the transaction, direction = -1 reverses it (for delete/edit).
 */
export function applyTransactionEffect(
  state: LedgerState,
  tx: Transaction,
  direction: 1 | -1
): LedgerState {
  const wallets = state.wallets.map((w) => ({ ...w }));
  const debts = state.debts.map((d) => ({ ...d }));

  const sourceWallet = wallets.find((w) => w.id === tx.walletId);
  if (sourceWallet) {
    const delta =
      tx.currency === sourceWallet.currency
        ? tx.amount
        : convertAmount(tx.amount, tx.currency, sourceWallet.currency, tx.exchangeRatePer100);

    if (tx.type === 'EXPENSE' || tx.type === 'TRANSFER') {
      sourceWallet.currentBalance -= delta * direction;
    } else if (tx.type === 'INCOME') {
      sourceWallet.currentBalance += delta * direction;
    }
  }

  if (tx.type === 'TRANSFER' && tx.toWalletId) {
    const destWallet = wallets.find((w) => w.id === tx.toWalletId);
    if (destWallet) {
      const credit =
        tx.toAmount !== null
          ? tx.toAmount
          : tx.currency === destWallet.currency
          ? tx.amount
          : convertAmount(tx.amount, tx.currency, destWallet.currency, tx.exchangeRatePer100);
      destWallet.currentBalance += credit * direction;
    }
  }

  if (tx.debtId) {
    const debt = debts.find((d) => d.id === tx.debtId);
    if (debt) {
      const repayAmount =
        tx.currency === debt.currency
          ? tx.amount
          : convertAmount(tx.amount, tx.currency, debt.currency, tx.exchangeRatePer100);
      const nextPaid = Math.max(0, debt.paidAmount + repayAmount * direction);
      debt.paidAmount = nextPaid;
      debt.status = nextPaid >= debt.totalAmount ? 'PAID' : 'OPEN';
    }
  }

  return { wallets, debts };
}

/**
 * Edit a transaction cleanly by reversing the old transaction's effect and applying the new one.
 */
export function updateTransactionEffect(
  state: LedgerState,
  oldTx: Transaction,
  newTx: Transaction
): LedgerState {
  const reversed = applyTransactionEffect(state, oldTx, -1);
  return applyTransactionEffect(reversed, newTx, 1);
}

/**
 * Recompute all wallet balances from initialBalance + full transaction history.
 * Useful for verifying ledger integrity or after backup restore.
 */
export function recomputeWalletBalances(wallets: Wallet[], transactions: Transaction[]): Wallet[] {
  let state: LedgerState = {
    wallets: wallets.map((w) => ({ ...w, currentBalance: w.initialBalance })),
    debts: [],
  };
  for (const tx of transactions) {
    state = applyTransactionEffect(state, tx, 1);
  }
  return state.wallets;
}

export interface NetWorthSummary {
  totalIqdWalletBalance: number;
  totalUsdWalletBalance: number;
  unifiedInIqd: number;
  unifiedInUsdCents: number;
}

export function calculateNetWorth(wallets: Wallet[], currentRatePer100: number): NetWorthSummary {
  let totalIqd = 0;
  let totalUsdCents = 0;
  for (const w of wallets) {
    if (w.isArchived) continue;
    if (w.currency === 'IQD') totalIqd += w.currentBalance;
    else totalUsdCents += w.currentBalance;
  }
  const unifiedInIqd = totalIqd + convertAmount(totalUsdCents, 'USD', 'IQD', currentRatePer100);
  const unifiedInUsdCents = totalUsdCents + convertAmount(totalIqd, 'IQD', 'USD', currentRatePer100);
  return {
    totalIqdWalletBalance: totalIqd,
    totalUsdWalletBalance: totalUsdCents,
    unifiedInIqd,
    unifiedInUsdCents,
  };
}

export interface CashFlowSummary {
  income: number;
  expense: number;
  net: number;
  transactionCount: number;
}

/**
 * Aggregate income & expense in targetCurrency.
 * - Transfers are strictly excluded so currency exchanges NEVER inflate income or expense!
 * - Uses historical immutable `tx.exchangeRatePer100` by default.
 * - When `useCurrentRate` is true, recalculates using `currentRatePer100`.
 */
export function aggregateCashFlow(
  transactions: Transaction[],
  targetCurrency: Currency,
  currentRatePer100: number,
  useCurrentRate = false
): CashFlowSummary {
  let income = 0;
  let expense = 0;
  let transactionCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'TRANSFER') continue;
    const rate = useCurrentRate ? currentRatePer100 : tx.exchangeRatePer100;
    const converted = convertAmount(tx.amount, tx.currency, targetCurrency, rate);
    if (tx.type === 'INCOME') {
      income += converted;
      transactionCount += 1;
    } else if (tx.type === 'EXPENSE') {
      expense += converted;
      transactionCount += 1;
    }
  }

  return {
    income,
    expense,
    net: income - expense,
    transactionCount,
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  amount: number;
  percentage: number;
  count: number;
}

export function aggregateExpensesByCategory(
  transactions: Transaction[],
  targetCurrency: Currency,
  currentRatePer100: number,
  useCurrentRate = false
): CategoryBreakdownItem[] {
  const map = new Map<string, { amount: number; count: number }>();
  let total = 0;

  for (const tx of transactions) {
    if (tx.type !== 'EXPENSE') continue;
    const key = tx.categoryId ?? 'other';
    const rate = useCurrentRate ? currentRatePer100 : tx.exchangeRatePer100;
    const amt = convertAmount(tx.amount, tx.currency, targetCurrency, rate);
    const prev = map.get(key) ?? { amount: 0, count: 0 };
    map.set(key, { amount: prev.amount + amt, count: prev.count + 1 });
    total += amt;
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, entry] of map.entries()) {
    items.push({
      categoryId,
      amount: entry.amount,
      percentage: total > 0 ? Math.round((entry.amount / total) * 1000) / 10 : 0,
      count: entry.count,
    });
  }
  items.sort((a, b) => b.amount - a.amount);
  return items;
}

export type BudgetHealth = 'SAFE' | 'WARNING' | 'EXCEEDED';

export interface BudgetEvaluation {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  health: BudgetHealth;
}

export function evaluateBudget(
  budget: Budget,
  monthTransactions: Transaction[],
  currentRatePer100: number,
  useCurrentRate = false
): BudgetEvaluation {
  let spent = 0;
  for (const tx of monthTransactions) {
    if (tx.type !== 'EXPENSE') continue;
    if (budget.categoryId !== null && tx.categoryId !== budget.categoryId) continue;
    const rate = useCurrentRate ? currentRatePer100 : tx.exchangeRatePer100;
    spent += convertAmount(tx.amount, tx.currency, budget.currency, rate);
  }
  const remaining = budget.amountLimit - spent;
  const pct =
    budget.amountLimit > 0 ? Math.round((spent / budget.amountLimit) * 1000) / 10 : 0;

  let health: BudgetHealth = 'SAFE';
  if (pct >= 100) health = 'EXCEEDED';
  else if (pct >= 75) health = 'WARNING';

  return {
    budget,
    spent,
    remaining,
    percentage: pct,
    health,
  };
}

/**
 * Safely reassign transactions referencing a deleted category to a fallback category ID.
 */
export function reassignTransactionsCategory(
  transactions: Transaction[],
  oldCategoryId: string,
  targetCategoryId: string
): Transaction[] {
  return transactions.map((tx) =>
    tx.categoryId === oldCategoryId ? { ...tx, categoryId: targetCategoryId } : tx
  );
}

/**
 * Compute Month-over-Month percentage change.
 * Returns null if previous period was 0 (avoid division by zero).
 */
export function calculatePercentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Advance a YYYY-MM-DD date string by one recurring interval, clamping month-end days.
 */
export function advanceRecurringDate(dateStr: string, frequency: RecurringFrequency): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const base = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  if (frequency === 'DAILY') {
    base.setUTCDate(base.getUTCDate() + 1);
  } else if (frequency === 'WEEKLY') {
    base.setUTCDate(base.getUTCDate() + 7);
  } else if (frequency === 'MONTHLY') {
    const targetMonth = base.getUTCMonth() + 1;
    const origDay = base.getUTCDate();
    base.setUTCDate(1);
    base.setUTCMonth(targetMonth);
    const maxDay = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
    base.setUTCDate(Math.min(origDay, maxDay));
  } else if (frequency === 'YEARLY') {
    const origDay = base.getUTCDate();
    base.setUTCDate(1);
    base.setUTCFullYear(base.getUTCFullYear() + 1);
    const maxDay = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
    base.setUTCDate(Math.min(origDay, maxDay));
  }
  return base.toISOString().slice(0, 10);
}

/**
 * True when a recurring transaction is active and due today or earlier.
 */
export function isRecurringDue(
  item: RecurringTransaction,
  todayStr: string = new Date().toISOString().slice(0, 10)
): boolean {
  return !item.isPaused && item.nextDueDate <= todayStr;
}

/**
 * Validate a partial or full debt repayment amount.
 */
export function validateDebtRepayment(
  debt: Debt,
  amountInDebtCurrency: number
): { valid: boolean; reason?: 'INVALID_AMOUNT' | 'EXCEEDS_REMAINING' | 'ALREADY_PAID' } {
  if (debt.status === 'PAID' || debt.paidAmount >= debt.totalAmount) {
    return { valid: false, reason: 'ALREADY_PAID' };
  }
  if (!Number.isSafeInteger(amountInDebtCurrency) || amountInDebtCurrency <= 0) {
    return { valid: false, reason: 'INVALID_AMOUNT' };
  }
  const remaining = debt.totalAmount - debt.paidAmount;
  if (amountInDebtCurrency > remaining) {
    return { valid: false, reason: 'EXCEEDS_REMAINING' };
  }
  return { valid: true };
}
