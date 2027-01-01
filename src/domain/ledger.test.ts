import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCashFlow,
  applyTransactionEffect,
  calculateNetWorth,
  evaluateBudget,
  reassignTransactionsCategory,
  updateTransactionEffect,
  validateDebtRepayment,
} from './ledger';
import type { Budget, Debt, Transaction, Wallet } from './types';

const makeWallets = (): Wallet[] => [
  {
    id: 'w-iqd',
    name: 'Cash IQD',
    currency: 'IQD',
    initialBalance: 500000,
    currentBalance: 500000,
    icon: 'Banknote',
    colorHex: '#0F9D7A',
    isArchived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'w-usd',
    name: 'Cash USD',
    currency: 'USD',
    initialBalance: 30000, // $300.00
    currentBalance: 30000,
    icon: 'DollarSign',
    colorHex: '#3B82F6',
    isArchived: false,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

test('add, edit, and delete preserve wallet balance integrity', () => {
  const tx1: Transaction = {
    id: 'tx-1',
    type: 'EXPENSE',
    amount: 25000,
    currency: 'IQD',
    exchangeRatePer100: 150000,
    walletId: 'w-iqd',
    toWalletId: null,
    toAmount: null,
    categoryId: 'cat-food',
    debtId: null,
    note: 'Groceries',
    receiptDataUrl: null,
    transactionDate: '2026-12-10T10:00:00.000Z',
    createdAt: '2026-12-10T10:00:00.000Z',
  };

  let state = applyTransactionEffect({ wallets: makeWallets(), debts: [] }, tx1, 1);
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 475000);

  // Edit expense from 25,000 to 40,000 IQD
  const tx1Edited = { ...tx1, amount: 40000 };
  state = updateTransactionEffect(state, tx1, tx1Edited);
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 460000);

  // Delete edited transaction -> fully restores 500,000 IQD
  state = applyTransactionEffect(state, tx1Edited, -1);
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 500000);
});

test('currency exchange transfer updates both wallets without inflating income/expense', () => {
  const exchangeTx: Transaction = {
    id: 'tx-ex',
    type: 'TRANSFER',
    amount: 10000, // $100.00
    currency: 'USD',
    exchangeRatePer100: 151000,
    walletId: 'w-usd',
    toWalletId: 'w-iqd',
    toAmount: 151000, // 151,000 IQD
    categoryId: null,
    debtId: null,
    note: 'Exchanged $100 at Hawler bazar',
    receiptDataUrl: null,
    transactionDate: '2026-12-12T12:00:00.000Z',
    createdAt: '2026-12-12T12:00:00.000Z',
  };

  const state = applyTransactionEffect({ wallets: makeWallets(), debts: [] }, exchangeTx, 1);
  assert.equal(state.wallets.find((w) => w.id === 'w-usd')?.currentBalance, 20000); // $200
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 651000); // 651,000 IQD

  const flow = aggregateCashFlow([exchangeTx], 'IQD', 151000, false);
  assert.equal(flow.income, 0);
  assert.equal(flow.expense, 0);
  assert.equal(flow.transactionCount, 0);
});

test('historical exchange rate snapshot immutability vs current-rate recalculation', () => {
  const oldUsdExpense: Transaction = {
    id: 'tx-old',
    type: 'EXPENSE',
    amount: 10000, // $100
    currency: 'USD',
    exchangeRatePer100: 148000, // historical rate
    walletId: 'w-usd',
    toWalletId: null,
    toAmount: null,
    categoryId: 'cat-rent',
    debtId: null,
    note: 'Rent',
    receiptDataUrl: null,
    transactionDate: '2026-11-01T10:00:00.000Z',
    createdAt: '2026-11-01T10:00:00.000Z',
  };

  // Market rate today jumps to 155,000
  const historical = aggregateCashFlow([oldUsdExpense], 'IQD', 155000, false);
  assert.equal(historical.expense, 148000); // Preserves snapshot!

  const recalculated = aggregateCashFlow([oldUsdExpense], 'IQD', 155000, true);
  assert.equal(recalculated.expense, 155000); // Explicitly recalculated
});

test('partial debt repayment updates debt and deleting transaction reverses it', () => {
  const debt: Debt = {
    id: 'd-1',
    personName: 'Karwan',
    phone: '07501234567',
    direction: 'OWED_BY_ME',
    totalAmount: 200000,
    paidAmount: 0,
    currency: 'IQD',
    dueDate: '2026-12-30',
    isInstallment: true,
    status: 'OPEN',
    note: '',
    createdAt: '2026-12-01T00:00:00.000Z',
  };

  assert.equal(validateDebtRepayment(debt, 100000).valid, true);
  assert.equal(validateDebtRepayment(debt, 250000).reason, 'EXCEEDS_REMAINING');

  const payment1: Transaction = {
    id: 'tx-p1',
    type: 'EXPENSE',
    amount: 100000,
    currency: 'IQD',
    exchangeRatePer100: 150000,
    walletId: 'w-iqd',
    toWalletId: null,
    toAmount: null,
    categoryId: 'cat-debts',
    debtId: 'd-1',
    note: 'Partial payment',
    receiptDataUrl: null,
    transactionDate: '2026-12-15T10:00:00.000Z',
    createdAt: '2026-12-15T10:00:00.000Z',
  };

  let state = applyTransactionEffect({ wallets: makeWallets(), debts: [debt] }, payment1, 1);
  assert.equal(state.debts[0].paidAmount, 100000);
  assert.equal(state.debts[0].status, 'OPEN');
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 400000);

  const payment2 = { ...payment1, id: 'tx-p2' };
  state = applyTransactionEffect(state, payment2, 1);
  assert.equal(state.debts[0].paidAmount, 200000);
  assert.equal(state.debts[0].status, 'PAID');

  // Reverse payment2 -> back to OPEN with 100,000 paid
  state = applyTransactionEffect(state, payment2, -1);
  assert.equal(state.debts[0].paidAmount, 100000);
  assert.equal(state.debts[0].status, 'OPEN');
  assert.equal(state.wallets.find((w) => w.id === 'w-iqd')?.currentBalance, 400000);
});

test('budget evaluation uses emerald/amber/coral thresholds accurately', () => {
  const budget: Budget = {
    id: 'b-1',
    categoryId: 'cat-food',
    amountLimit: 100000,
    currency: 'IQD',
    period: 'MONTHLY',
    monthYear: '2026-12',
    alertThresholdPct: 80,
  };
  const mkTx = (amount: number): Transaction => ({
    id: `t-${amount}`,
    type: 'EXPENSE',
    amount,
    currency: 'IQD',
    exchangeRatePer100: 150000,
    walletId: 'w-iqd',
    toWalletId: null,
    toAmount: null,
    categoryId: 'cat-food',
    debtId: null,
    note: '',
    receiptDataUrl: null,
    transactionDate: '2026-12-10T00:00:00.000Z',
    createdAt: '2026-12-10T00:00:00.000Z',
  });

  assert.equal(evaluateBudget(budget, [mkTx(50000)], 150000).health, 'SAFE');
  assert.equal(evaluateBudget(budget, [mkTx(80000)], 150000).health, 'WARNING');
  assert.equal(evaluateBudget(budget, [mkTx(105000)], 150000).health, 'EXCEEDED');
});

test('net worth and category reassignment work cleanly', () => {
  const nw = calculateNetWorth(makeWallets(), 150000);
  assert.equal(nw.unifiedInIqd, 950000); // 500,000 + ($300 * 1,500)
  assert.equal(nw.unifiedInUsdCents, 63333); // $300 + (500,000 / 150,000 * $100)

  const txs: Transaction[] = [
    {
      id: 't1',
      type: 'EXPENSE',
      amount: 10000,
      currency: 'IQD',
      exchangeRatePer100: 150000,
      walletId: 'w-iqd',
      toWalletId: null,
      toAmount: null,
      categoryId: 'old-cat',
      debtId: null,
      note: '',
      receiptDataUrl: null,
      transactionDate: '2026-12-10T00:00:00.000Z',
      createdAt: '2026-12-10T00:00:00.000Z',
    },
  ];
  const updated = reassignTransactionsCategory(txs, 'old-cat', 'cat-other');
  assert.equal(updated[0].categoryId, 'cat-other');
});
