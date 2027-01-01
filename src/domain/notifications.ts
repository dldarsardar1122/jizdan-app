import { evaluateBudget } from './ledger';
import type { Budget, Debt, RecurringTransaction, Transaction } from './types';

/** Debts and recurring items inside this window (including today) raise an alert. */
export const ALERT_WINDOW_DAYS = 3;
/** Spending at or above this share of a monthly budget is a warning. */
export const BUDGET_WARNING_PCT = 80;
/** Spending at or above this share of a monthly budget is a danger alert. */
export const BUDGET_DANGER_PCT = 100;

export type AlertTiming = 'overdue' | 'today' | 'soon';
export type AlertSeverity = 'danger' | 'warning' | 'info';
export type AlertPlanTab = 'BUDGETS' | 'DEBTS' | 'RECURRING';

interface AlertBase {
  id: string;
  severity: AlertSeverity;
  planTab: AlertPlanTab;
}

export interface DebtAlert extends AlertBase {
  kind: 'debt';
  planTab: 'DEBTS';
  timing: AlertTiming;
  /** Negative when overdue. */
  days: number;
  personName: string;
  dueDate: string;
}

export interface RecurringAlert extends AlertBase {
  kind: 'recurring';
  planTab: 'RECURRING';
  timing: AlertTiming;
  days: number;
  title: string;
  txType: 'EXPENSE' | 'INCOME';
  dueDate: string;
}

export interface BudgetAlert extends AlertBase {
  kind: 'budget';
  planTab: 'BUDGETS';
  categoryId: string | null;
  percentage: number;
  monthYear: string;
}

export type SmartAlert = DebtAlert | RecurringAlert | BudgetAlert;

export interface BuildSmartAlertsInput {
  debts: Debt[];
  recurringTransactions: RecurringTransaction[];
  budgets: Budget[];
  transactions: Transaction[];
  currentRatePer100: number;
  /** Calendar date YYYY-MM-DD. Defaults to the viewer's local today. */
  today?: string;
  /** YYYY-MM. Defaults to the month of `today`. */
  monthYear?: string;
}

export function localTodayISO(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Whole-day difference between two YYYY-MM-DD calendar dates. */
export function calendarDaysBetween(fromISO: string, toISO: string): number | null {
  const from = parseCalendarDate(fromISO);
  const to = parseCalendarDate(toISO);
  if (from === null || to === null) return null;
  return Math.round((to - from) / 86400000);
}

function parseCalendarDate(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return Date.UTC(year, month - 1, day);
}

function timingFor(daysUntil: number): AlertTiming {
  if (daysUntil < 0) return 'overdue';
  if (daysUntil === 0) return 'today';
  return 'soon';
}

/**
 * Build the current smart alerts from live finance data.
 * Alert ids stay stable for a given due date or budget month so a dismissal
 * survives refresh, and a new due date or a jump from warning to danger
 * produces a new alert.
 */
export function buildSmartAlerts(input: BuildSmartAlertsInput): SmartAlert[] {
  const today = input.today ?? localTodayISO();
  const monthYear = input.monthYear ?? today.slice(0, 7);
  const alerts: SmartAlert[] = [];

  for (const debt of input.debts) {
    if (debt.status === 'PAID') continue;
    if (debt.paidAmount >= debt.totalAmount) continue;
    const days = calendarDaysBetween(today, debt.dueDate);
    if (days === null || days > ALERT_WINDOW_DAYS) continue;
    alerts.push({
      id: `debt:${debt.id}:${debt.dueDate}`,
      kind: 'debt',
      planTab: 'DEBTS',
      severity: days < 0 ? 'danger' : 'warning',
      timing: timingFor(days),
      days,
      personName: debt.personName,
      dueDate: debt.dueDate,
    });
  }

  for (const item of input.recurringTransactions) {
    if (item.isPaused) continue;
    const days = calendarDaysBetween(today, item.nextDueDate);
    if (days === null || days > ALERT_WINDOW_DAYS) continue;
    const overdue = days < 0;
    alerts.push({
      id: `recurring:${item.id}:${item.nextDueDate}`,
      kind: 'recurring',
      planTab: 'RECURRING',
      severity: item.type === 'INCOME' ? 'info' : overdue ? 'danger' : 'warning',
      timing: timingFor(days),
      days,
      title: item.title,
      txType: item.type,
      dueDate: item.nextDueDate,
    });
  }

  const monthTransactions = input.transactions.filter(
    (tx) => tx.transactionDate.slice(0, 7) === monthYear
  );
  for (const budget of input.budgets) {
    if (budget.monthYear !== monthYear || budget.amountLimit <= 0) continue;
    const evaluation = evaluateBudget(budget, monthTransactions, input.currentRatePer100);
    if (evaluation.percentage < BUDGET_WARNING_PCT) continue;
    const severity: AlertSeverity =
      evaluation.percentage >= BUDGET_DANGER_PCT ? 'danger' : 'warning';
    alerts.push({
      id: `budget:${budget.id}:${budget.monthYear}:${severity}`,
      kind: 'budget',
      planTab: 'BUDGETS',
      severity,
      categoryId: budget.categoryId,
      percentage: evaluation.percentage,
      monthYear: budget.monthYear,
    });
  }

  const severityRank: Record<AlertSeverity, number> = { danger: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => {
    const bySeverity = severityRank[a.severity] - severityRank[b.severity];
    if (bySeverity !== 0) return bySeverity;
    const aDays = a.kind === 'budget' ? 0 : a.days;
    const bDays = b.kind === 'budget' ? 0 : b.days;
    return aDays - bDays;
  });

  return alerts;
}
