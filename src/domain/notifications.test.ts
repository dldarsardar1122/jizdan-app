import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSmartAlerts } from './notifications';
import type { Budget, Debt, RecurringTransaction, Transaction } from './types';

const TODAY = '2026-06-15';
const MONTH = '2026-06';

function debt(partial: Partial<Debt> & Pick<Debt, 'id' | 'dueDate'>): Debt {
  return {
    personName: 'Sara',
    phone: null,
    direction: 'OWED_BY_ME',
    totalAmount: 100000,
    paidAmount: 0,
    currency: 'IQD',
    isInstallment: false,
    status: 'OPEN',
    note: '',
    createdAt: '2026-06-01T00:00:00.000Z',
    ...partial,
  };
}

function recurring(
  partial: Partial<RecurringTransaction> & Pick<RecurringTransaction, 'id' | 'nextDueDate'>
): RecurringTransaction {
  return {
    title: 'Internet',
    type: 'EXPENSE',
    amount: 25000,
    currency: 'IQD',
    walletId: 'w-iqd',
    categoryId: 'cat-bills',
    frequency: 'MONTHLY',
    isPaused: false,
    createdAt: '2026-06-01T00:00:00.000Z',
    ...partial,
  };
}

function expense(amount: number, categoryId = 'cat-food'): Transaction {
  return {
    id: `tx-${amount}-${categoryId}`,
    type: 'EXPENSE',
    amount,
    currency: 'IQD',
    exchangeRatePer100: 150000,
    walletId: 'w-iqd',
    toWalletId: null,
    toAmount: null,
    categoryId,
    debtId: null,
    note: '',
    receiptDataUrl: null,
    transactionDate: '2026-06-10T09:00:00.000Z',
    createdAt: '2026-06-10T09:00:00.000Z',
  };
}

function budget(amountLimit: number, id = 'b-food'): Budget {
  return {
    id,
    categoryId: 'cat-food',
    amountLimit,
    currency: 'IQD',
    period: 'MONTHLY',
    monthYear: MONTH,
    alertThresholdPct: 80,
  };
}

const base = {
  today: TODAY,
  monthYear: MONTH,
  currentRatePer100: 150000,
  debts: [] as Debt[],
  recurringTransactions: [] as RecurringTransaction[],
  budgets: [] as Budget[],
  transactions: [] as Transaction[],
};

test('debts alert when overdue, due today, or due within 3 days', () => {
  const alerts = buildSmartAlerts({
    ...base,
    debts: [
      debt({ id: 'over', dueDate: '2026-06-13' }),
      debt({ id: 'today', dueDate: '2026-06-15' }),
      debt({ id: 'soon', dueDate: '2026-06-18' }),
      debt({ id: 'later', dueDate: '2026-06-19' }),
      debt({ id: 'paid', dueDate: '2026-06-15', status: 'PAID', paidAmount: 100000 }),
    ],
  });

  assert.deepEqual(
    alerts.map((alert) => ({ id: alert.id, timing: alert.kind === 'debt' ? alert.timing : '', severity: alert.severity })),
    [
      { id: 'debt:over:2026-06-13', timing: 'overdue', severity: 'danger' },
      { id: 'debt:today:2026-06-15', timing: 'today', severity: 'warning' },
      { id: 'debt:soon:2026-06-18', timing: 'soon', severity: 'warning' },
    ]
  );
});

test('recurring bills and income alert within 3 days and skip paused items', () => {
  const alerts = buildSmartAlerts({
    ...base,
    recurringTransactions: [
      recurring({ id: 'net', nextDueDate: '2026-06-15', title: 'Internet' }),
      recurring({ id: 'rent', nextDueDate: '2026-06-17', title: 'Rent' }),
      recurring({ id: 'pay', nextDueDate: '2026-06-16', title: 'Salary', type: 'INCOME' }),
      recurring({ id: 'gen', nextDueDate: '2026-06-20', title: 'Generator' }),
      recurring({ id: 'paused', nextDueDate: '2026-06-15', title: 'Paused', isPaused: true }),
    ],
  });

  assert.deepEqual(
    alerts.map((alert) => alert.id),
    ['recurring:net:2026-06-15', 'recurring:pay:2026-06-16', 'recurring:rent:2026-06-17']
  );
  assert.equal(alerts[0]?.severity, 'warning');
  assert.equal(alerts.find((alert) => alert.id.startsWith('recurring:pay'))?.severity, 'info');
});

test('budgets warn at 80 percent and become danger at 100 percent', () => {
  const safe = buildSmartAlerts({
    ...base,
    budgets: [budget(100000)],
    transactions: [expense(79000)],
  });
  assert.equal(safe.length, 0);

  const warning = buildSmartAlerts({
    ...base,
    budgets: [budget(100000)],
    transactions: [expense(80000)],
  });
  assert.equal(warning.length, 1);
  assert.equal(warning[0]?.severity, 'warning');
  assert.equal(warning[0]?.id, 'budget:b-food:2026-06:warning');

  const danger = buildSmartAlerts({
    ...base,
    budgets: [budget(100000)],
    transactions: [expense(100000)],
  });
  assert.equal(danger[0]?.severity, 'danger');
  assert.equal(danger[0]?.id, 'budget:b-food:2026-06:danger');

  const otherMonth = buildSmartAlerts({
    ...base,
    budgets: [{ ...budget(100000), monthYear: '2026-05' }],
    transactions: [expense(100000)],
  });
  assert.equal(otherMonth.length, 0);
});
