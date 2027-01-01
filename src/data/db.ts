import Dexie, { type Table } from 'dexie';
import { applyTransactionEffect, reassignTransactionsCategory, updateTransactionEffect } from '../domain/ledger';
import type {
  AppSettingRecord,
  AppSettings,
  BackupPayload,
  Budget,
  Category,
  Debt,
  ExchangeRateRecord,
  Language,
  RecurringTransaction,
  SavingsGoal,
  Transaction,
  Trip,
  Wallet,
} from '../domain/types';
import { DEFAULT_APP_SETTINGS } from '../domain/types';
import { createBaseWallets, createSampleDataset, createSeedCategories, DEFAULT_EXCHANGE_RATE } from './seed';
import {
  emptySnapshot,
  loadSnapshotMirror,
  persistMirrorSettings,
  persistSnapshotMirror,
  snapshotHasUserData,
} from './mirror';

// Re-export mirror helpers for convenient access from other modules
export { emptySnapshot, loadSnapshotMirror, persistMirrorSettings, persistSnapshotMirror, snapshotHasUserData };

class JizdanDatabase extends Dexie {
  wallets!: Table<Wallet, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;
  budgets!: Table<Budget, string>;
  debts!: Table<Debt, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  recurringTransactions!: Table<RecurringTransaction, string>;
  trips!: Table<Trip, string>;
  exchangeRates!: Table<ExchangeRateRecord, string>;
  appSettings!: Table<AppSettingRecord, string>;

  constructor() {
    super('jizdan_finance_db');
    this.version(1).stores({
      wallets: 'id, currency, isArchived, createdAt',
      categories: 'id, type, sortOrder, isArchived',
      transactions: 'id, type, walletId, toWalletId, categoryId, debtId, transactionDate, currency',
      budgets: 'id, categoryId, monthYear',
      debts: 'id, direction, status, dueDate',
      exchangeRates: 'id, isCurrent, effectiveDate',
      appSettings: 'key',
    });
    this.version(2).stores({
      savingsGoals: 'id, currency, targetDate',
      recurringTransactions: 'id, type, walletId, categoryId, nextDueDate, isPaused',
    });
    this.version(3).stores({
      trips: 'id, status, isArchived, startDate',
    });
  }
}

export const db = new JizdanDatabase();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function loadSettings(): Promise<AppSettings> {
  const rows = await db.appSettings.toArray();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    language: (map.get('language') as Language) || DEFAULT_APP_SETTINGS.language,
    themeMode: (map.get('themeMode') as AppSettings['themeMode']) || DEFAULT_APP_SETTINGS.themeMode,
    displayCurrency:
      (map.get('displayCurrency') as AppSettings['displayCurrency']) ||
      DEFAULT_APP_SETTINGS.displayCurrency,
    hideBalances: map.get('hideBalances') === 'true',
    appLockEnabled: map.get('appLockEnabled') === 'true',
    appLockPinHash: map.get('appLockPinHash') || '',
    numeralStyle:
      (map.get('numeralStyle') as AppSettings['numeralStyle']) ||
      DEFAULT_APP_SETTINGS.numeralStyle,
    onboardingComplete: map.get('onboardingComplete') === 'true',
  };
}

export async function saveSetting<K extends keyof AppSettings>(
  key: K,
  value: AppSettings[K]
): Promise<void> {
  await db.appSettings.put({ key, value: String(value) });
}

export async function saveSettingsBulk(partial: Partial<AppSettings>): Promise<void> {
  const entries = Object.entries(partial).map(([key, value]) => ({
    key,
    value: String(value),
  }));
  await db.appSettings.bulkPut(entries);
}

export interface FullSnapshot {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  savingsGoals: SavingsGoal[];
  recurringTransactions: RecurringTransaction[];
  trips: Trip[];
  exchangeRates: ExchangeRateRecord[];
  currentRatePer100: number;
  settings: AppSettings;
}

export async function loadFullSnapshot(): Promise<FullSnapshot> {
  const [
    wallets,
    categories,
    transactions,
    budgets,
    debts,
    savingsGoals,
    recurringTransactions,
    trips,
    exchangeRates,
    settings,
  ] = await Promise.all([
    db.wallets.toArray(),
    db.categories.toArray(),
    db.transactions.toArray(),
    db.budgets.toArray(),
    db.debts.toArray(),
    db.savingsGoals.toArray(),
    db.recurringTransactions.toArray(),
    db.trips.toArray(),
    db.exchangeRates.toArray(),
    loadSettings(),
  ]);

  transactions.sort(
    (a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
  );
  categories.sort((a, b) => a.sortOrder - b.sortOrder);
  exchangeRates.sort(
    (a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime()
  );

  const currentRateRecord = exchangeRates.find((r) => r.isCurrent) ?? exchangeRates[0];
  const currentRatePer100 = currentRateRecord?.iqdPer100Usd ?? DEFAULT_EXCHANGE_RATE;

  return {
    wallets,
    categories,
    transactions,
    budgets,
    debts,
    savingsGoals,
    recurringTransactions,
    trips,
    exchangeRates,
    currentRatePer100,
    settings,
  };
}

export async function initializeFreshSetup(opts: {
  language: Language;
  ratePer100: number;
  cashIqd: number;
  cashUsdCents: number;
  fibIqd: number;
}): Promise<void> {
  const categories = createSeedCategories();
  const wallets = createBaseWallets(opts.cashIqd, opts.cashUsdCents, opts.fibIqd, opts.language);
  const rate: ExchangeRateRecord = {
    id: createId('er'),
    iqdPer100Usd: opts.ratePer100,
    effectiveDate: new Date().toISOString(),
    isCurrent: true,
  };

  await db.transaction(
    'rw',
    [
      db.wallets,
      db.categories,
      db.transactions,
      db.budgets,
      db.debts,
      db.savingsGoals,
      db.recurringTransactions,
      db.trips,
      db.exchangeRates,
      db.appSettings,
    ],
    async () => {
      await Promise.all([
        db.wallets.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.budgets.clear(),
        db.debts.clear(),
        db.savingsGoals.clear(),
        db.recurringTransactions.clear(),
        db.trips.clear(),
        db.exchangeRates.clear(),
      ]);
      await db.categories.bulkPut(categories);
      await db.wallets.bulkPut(wallets);
      await db.exchangeRates.put(rate);
      await saveSettingsBulk({
        language: opts.language,
        onboardingComplete: true,
      });
    }
  );
}

export interface SeedOptions {
  /** When false (default), refuses to clear any existing user data. */
  force?: boolean;
}

export async function seedSampleData(
  language: Language = 'ckb',
  ratePer100 = DEFAULT_EXCHANGE_RATE,
  opts: SeedOptions = {}
): Promise<void> {
  if (!opts.force) {
    await assertDatabaseIsEmptyForSeed();
  }
  const sample = createSampleDataset(ratePer100, language);
  await db.transaction(
    'rw',
    [
      db.wallets,
      db.categories,
      db.transactions,
      db.budgets,
      db.debts,
      db.savingsGoals,
      db.recurringTransactions,
      db.trips,
      db.exchangeRates,
      db.appSettings,
    ],
    async () => {
      await Promise.all([
        db.wallets.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.budgets.clear(),
        db.debts.clear(),
        db.savingsGoals.clear(),
        db.recurringTransactions.clear(),
        db.trips.clear(),
        db.exchangeRates.clear(),
      ]);
      await db.wallets.bulkPut(sample.wallets);
      await db.categories.bulkPut(sample.categories);
      await db.transactions.bulkPut(sample.transactions);
      await db.budgets.bulkPut(sample.budgets);
      await db.debts.bulkPut(sample.debts);
      await db.trips.bulkPut(sample.trips);
      await db.exchangeRates.bulkPut(sample.exchangeRates);
      await saveSettingsBulk({
        language,
        onboardingComplete: true,
      });
    }
  );
}

export async function addTransactionAtomic(tx: Transaction): Promise<void> {
  await db.transaction('rw', [db.transactions, db.wallets, db.debts], async () => {
    const wallets = await db.wallets.toArray();
    const debts = await db.debts.toArray();
    const next = applyTransactionEffect({ wallets, debts }, tx, 1);
    await db.transactions.put(tx);
    await db.wallets.bulkPut(next.wallets);
    if (tx.debtId) {
      const updatedDebt = next.debts.find((d) => d.id === tx.debtId);
      if (updatedDebt) await db.debts.put(updatedDebt);
    }
  });
}

export async function updateTransactionAtomic(
  oldTx: Transaction,
  newTx: Transaction
): Promise<void> {
  await db.transaction('rw', [db.transactions, db.wallets, db.debts], async () => {
    const wallets = await db.wallets.toArray();
    const debts = await db.debts.toArray();
    const next = updateTransactionEffect({ wallets, debts }, oldTx, newTx);
    await db.transactions.put(newTx);
    await db.wallets.bulkPut(next.wallets);
    const affectedDebtIds = new Set([oldTx.debtId, newTx.debtId].filter(Boolean) as string[]);
    for (const dId of affectedDebtIds) {
      const d = next.debts.find((x) => x.id === dId);
      if (d) await db.debts.put(d);
    }
  });
}

export async function deleteTransactionAtomic(tx: Transaction): Promise<void> {
  await db.transaction('rw', [db.transactions, db.wallets, db.debts], async () => {
    const wallets = await db.wallets.toArray();
    const debts = await db.debts.toArray();
    const next = applyTransactionEffect({ wallets, debts }, tx, -1);
    await db.transactions.delete(tx.id);
    await db.wallets.bulkPut(next.wallets);
    if (tx.debtId) {
      const updatedDebt = next.debts.find((d) => d.id === tx.debtId);
      if (updatedDebt) await db.debts.put(updatedDebt);
    }
  });
}

/** Delete a trip and unlink all transactions that referenced it. */
export async function deleteTripAtomic(tripId: string): Promise<void> {
  await db.transaction('rw', [db.trips, db.transactions], async () => {
    const linked = (await db.transactions.toArray()).filter((t) => t.tripId === tripId);
    if (linked.length > 0) {
      await db.transactions.bulkPut(linked.map((t) => ({ ...t, tripId: null })));
    }
    await db.trips.delete(tripId);
  });
}

/** Persist only the tripId link on a transaction (no balance effects). */
export async function setTransactionTripAtomic(tx: Transaction): Promise<void> {
  await db.transactions.put(tx);
}

export async function updateExchangeRateAtomic(iqdPer100Usd: number): Promise<void> {
  await db.transaction('rw', [db.exchangeRates], async () => {
    const all = await db.exchangeRates.toArray();
    const updated = all.map((r) => ({ ...r, isCurrent: false }));
    if (updated.length > 0) await db.exchangeRates.bulkPut(updated);
    await db.exchangeRates.put({
      id: createId('er'),
      iqdPer100Usd: Math.trunc(iqdPer100Usd),
      effectiveDate: new Date().toISOString(),
      isCurrent: true,
    });
  });
}

export async function reassignAndDeleteCategoryAtomic(
  oldCategoryId: string,
  targetCategoryId: string
): Promise<void> {
  await db.transaction('rw', [db.categories, db.transactions, db.budgets], async () => {
    const txs = await db.transactions.toArray();
    const reassigned = reassignTransactionsCategory(txs, oldCategoryId, targetCategoryId);
    const changed = reassigned.filter((t, idx) => t.categoryId !== txs[idx].categoryId);
    if (changed.length > 0) {
      await db.transactions.bulkPut(changed);
    }
    const budgets = await db.budgets.where('categoryId').equals(oldCategoryId).toArray();
    for (const b of budgets) {
      await db.budgets.put({ ...b, categoryId: targetCategoryId });
    }
    await db.categories.delete(oldCategoryId);
  });
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const snap = await loadSnapshotWithRecovery();
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    wallets: snap.wallets,
    categories: snap.categories,
    transactions: snap.transactions,
    budgets: snap.budgets,
    debts: snap.debts,
    savingsGoals: snap.savingsGoals,
    recurringTransactions: snap.recurringTransactions,
    trips: snap.trips,
    exchangeRates: snap.exchangeRates,
    appSettings: snap.settings,
  };
}

export function validateBackupPayload(payload: unknown): payload is BackupPayload {
  if (!payload || typeof payload !== 'object') return false;
  const p = payload as Partial<BackupPayload>;
  if (!Array.isArray(p.wallets) || !Array.isArray(p.categories)) return false;
  const optionalArrays = [
    p.transactions,
    p.budgets,
    p.debts,
    p.savingsGoals,
    p.recurringTransactions,
    p.trips,
    p.exchangeRates,
  ];
  return optionalArrays.every((arr) => arr === undefined || Array.isArray(arr));
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  if (!validateBackupPayload(payload)) {
    throw new Error('Invalid backup structure');
  }

  const nextSettings: AppSettings = payload.appSettings
    ? { ...DEFAULT_APP_SETTINGS, ...payload.appSettings, onboardingComplete: true }
    : { ...DEFAULT_APP_SETTINGS, onboardingComplete: true };

  const exchangeRates = payload.exchangeRates || [];
  const currentRateRecord = exchangeRates.find((r) => r.isCurrent) ?? exchangeRates[0];
  const nextSnapshot: FullSnapshot = {
    wallets: payload.wallets,
    categories: payload.categories,
    transactions: payload.transactions || [],
    budgets: payload.budgets || [],
    debts: payload.debts || [],
    savingsGoals: payload.savingsGoals || [],
    recurringTransactions: payload.recurringTransactions || [],
    trips: payload.trips || [],
    exchangeRates,
    currentRatePer100: currentRateRecord?.iqdPer100Usd ?? DEFAULT_EXCHANGE_RATE,
    settings: nextSettings,
  };

  try {
    await db.transaction(
      'rw',
      [
        db.wallets,
        db.categories,
        db.transactions,
        db.budgets,
        db.debts,
        db.savingsGoals,
        db.recurringTransactions,
        db.trips,
        db.exchangeRates,
        db.appSettings,
      ],
      async () => {
        await Promise.all([
          db.wallets.clear(),
          db.categories.clear(),
          db.transactions.clear(),
          db.budgets.clear(),
          db.debts.clear(),
          db.savingsGoals.clear(),
          db.recurringTransactions.clear(),
          db.trips.clear(),
          db.exchangeRates.clear(),
        ]);
        await db.wallets.bulkPut(nextSnapshot.wallets);
        await db.categories.bulkPut(nextSnapshot.categories);
        await db.transactions.bulkPut(nextSnapshot.transactions);
        await db.budgets.bulkPut(nextSnapshot.budgets);
        await db.debts.bulkPut(nextSnapshot.debts);
        await db.savingsGoals.bulkPut(nextSnapshot.savingsGoals);
        await db.recurringTransactions.bulkPut(nextSnapshot.recurringTransactions);
        await db.trips.bulkPut(nextSnapshot.trips);
        await db.exchangeRates.bulkPut(nextSnapshot.exchangeRates);
        await saveSettingsBulk(nextSettings);
      }
    );
  } catch (err) {
    console.warn('IndexedDB restore failed; persisting restored backup to localStorage mirror:', err);
  }

  persistSnapshotMirror(nextSnapshot);
}

/** True when any core business table still holds rows. */
export async function hasAnyUserDataInDb(): Promise<boolean> {
  try {
    const counts = await Promise.all([
      db.wallets.count(),
      db.categories.count(),
      db.transactions.count(),
      db.budgets.count(),
      db.debts.count(),
      db.savingsGoals.count(),
      db.recurringTransactions.count(),
      db.trips.count(),
    ]);
    return counts.some((c) => c > 0);
  } catch {
    return false;
  }
}

/**
 * Safety net: any seeding routine that clears tables must first prove neither
 * IndexedDB nor the localStorage mirror holds user rows. Prevents sample/seed
 * data from ever overwriting real user data on app restart.
 */
export async function assertDatabaseIsEmptyForSeed(): Promise<void> {
  const mirror = loadSnapshotMirror();
  if ((await hasAnyUserDataInDb()) || (mirror && snapshotHasUserData(mirror))) {
    throw new Error('Refusing to overwrite existing user data with sample/seed data');
  }
}

/** Transactionally copy a snapshot (e.g. from the localStorage mirror) back into IndexedDB. */
export async function restoreSnapshotIntoDatabase(snapshot: FullSnapshot): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.wallets,
      db.categories,
      db.transactions,
      db.budgets,
      db.debts,
      db.savingsGoals,
      db.recurringTransactions,
      db.trips,
      db.exchangeRates,
      db.appSettings,
    ],
    async () => {
      await Promise.all([
        db.wallets.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.budgets.clear(),
        db.debts.clear(),
        db.savingsGoals.clear(),
        db.recurringTransactions.clear(),
        db.trips.clear(),
        db.exchangeRates.clear(),
      ]);
      if (snapshot.wallets.length > 0) await db.wallets.bulkPut(snapshot.wallets);
      if (snapshot.categories.length > 0) await db.categories.bulkPut(snapshot.categories);
      if (snapshot.transactions.length > 0) await db.transactions.bulkPut(snapshot.transactions);
      if (snapshot.budgets.length > 0) await db.budgets.bulkPut(snapshot.budgets);
      if (snapshot.debts.length > 0) await db.debts.bulkPut(snapshot.debts);
      if (snapshot.savingsGoals.length > 0) await db.savingsGoals.bulkPut(snapshot.savingsGoals);
      if (snapshot.recurringTransactions.length > 0) {
        await db.recurringTransactions.bulkPut(snapshot.recurringTransactions);
      }
      if (snapshot.trips.length > 0) await db.trips.bulkPut(snapshot.trips);
      if (snapshot.exchangeRates.length > 0) await db.exchangeRates.bulkPut(snapshot.exchangeRates);
      if (snapshot.settings) {
        await saveSettingsBulk(snapshot.settings);
      }
    }
  );
}

/**
 * If real data exists but the onboarding flag was somehow lost, treat the
 * app as onboarded so the destructive onboarding flow never appears again
 * on top of existing user data.
 */
async function ensureOnboardingComplete(snapshot: FullSnapshot): Promise<FullSnapshot> {
  if (snapshot.settings.onboardingComplete) return snapshot;
  const next: FullSnapshot = {
    ...snapshot,
    settings: { ...snapshot.settings, onboardingComplete: true },
  };
  try {
    await saveSettingsBulk(next.settings);
  } catch {
    // best-effort: the snapshot itself still carries the corrected flag
  }
  return next;
}

function snapshotHasCoreRecords(snapshot: FullSnapshot): boolean {
  return (
    snapshot.wallets.length > 0 ||
    snapshot.categories.length > 0 ||
    snapshot.transactions.length > 0 ||
    snapshot.budgets.length > 0 ||
    snapshot.debts.length > 0 ||
    snapshot.savingsGoals.length > 0 ||
    snapshot.recurringTransactions.length > 0 ||
    snapshot.trips.length > 0
  );
}

/**
 * Load the authoritative app snapshot with self-healing recovery:
 * 1. Try IndexedDB (primary store).
 * 2. If IndexedDB is empty/unreadable (or lacks core records) and the localStorage
 *    mirror holds user data, restore that data back into IndexedDB and return it.
 * 3. Otherwise return an empty snapshot (genuine fresh install).
 */
export async function loadSnapshotWithRecovery(): Promise<FullSnapshot> {
  let idbSnapshot: FullSnapshot | null = null;
  let idbReadable = false;
  try {
    idbSnapshot = await loadFullSnapshot();
    idbReadable = true;
  } catch {
    idbSnapshot = null;
  }

  if (idbSnapshot && snapshotHasCoreRecords(idbSnapshot)) {
    return ensureOnboardingComplete(idbSnapshot);
  }

  const mirror = loadSnapshotMirror();
  if (mirror && snapshotHasUserData(mirror)) {
    if (idbReadable) {
      try {
        await restoreSnapshotIntoDatabase(mirror);
        const reRead = await loadFullSnapshot();
        if (reRead && snapshotHasUserData(reRead)) {
          return ensureOnboardingComplete(reRead);
        }
      } catch {
        // IndexedDB refused the write; fall through and serve mirror data.
      }
    }
    return ensureOnboardingComplete(mirror);
  }

  if (idbSnapshot && snapshotHasUserData(idbSnapshot)) {
    return ensureOnboardingComplete(idbSnapshot);
  }

  return emptySnapshot();
}
