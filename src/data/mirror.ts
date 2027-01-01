import type { FullSnapshot } from './db';
import { DEFAULT_EXCHANGE_RATE } from './seed';
import { DEFAULT_APP_SETTINGS } from '../domain/types';
import type { AppSettings } from '../domain/types';

export const MIRROR_STORAGE_KEY = 'jizdan_finance_mirror_v1';

/**
 * localStorage mirror of the IndexedDB data. IndexedDB remains the primary store;
 * this mirror protects against IndexedDB being wiped or blocked (browser "clear on exit",
 * private mode, storage eviction, origin changes) so user data survives restarts.
 */

function getLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // localStorage unavailable (privacy sandbox, blocked cookies, etc.)
  }
  return null;
}

function normalizeSettings(raw: unknown): AppSettings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<AppSettings>;
  return {
    language: s.language ?? DEFAULT_APP_SETTINGS.language,
    themeMode: s.themeMode ?? DEFAULT_APP_SETTINGS.themeMode,
    displayCurrency: s.displayCurrency ?? DEFAULT_APP_SETTINGS.displayCurrency,
    hideBalances: s.hideBalances ?? DEFAULT_APP_SETTINGS.hideBalances,
    appLockEnabled: s.appLockEnabled ?? DEFAULT_APP_SETTINGS.appLockEnabled,
    appLockPinHash: s.appLockPinHash ?? DEFAULT_APP_SETTINGS.appLockPinHash,
    numeralStyle: s.numeralStyle ?? DEFAULT_APP_SETTINGS.numeralStyle,
    onboardingComplete: s.onboardingComplete ?? DEFAULT_APP_SETTINGS.onboardingComplete,
  };
}

interface MirrorPayload {
  schemaVersion: number;
  savedAt: string;
  data: {
    wallets: FullSnapshot['wallets'];
    categories: FullSnapshot['categories'];
    transactions: FullSnapshot['transactions'];
    budgets: FullSnapshot['budgets'];
    debts: FullSnapshot['debts'];
    savingsGoals?: FullSnapshot['savingsGoals'];
    recurringTransactions?: FullSnapshot['recurringTransactions'];
    trips?: FullSnapshot['trips'];
    exchangeRates: FullSnapshot['exchangeRates'];
    currentRatePer100: number;
    settings: AppSettings;
  };
}

/** Serialize the full snapshot into localStorage, best-effort with quota handling. */
export function persistSnapshotMirror(snapshot: FullSnapshot): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    const payload: MirrorPayload = {
      schemaVersion: 1,
      savedAt: new Date().toISOString(),
      data: {
        wallets: snapshot.wallets,
        categories: snapshot.categories,
        transactions: snapshot.transactions,
        budgets: snapshot.budgets,
        debts: snapshot.debts,
        savingsGoals: snapshot.savingsGoals,
        recurringTransactions: snapshot.recurringTransactions,
        trips: snapshot.trips,
        exchangeRates: snapshot.exchangeRates,
        currentRatePer100: snapshot.currentRatePer100,
        settings: normalizeSettings(snapshot.settings),
      },
    };
    let text = JSON.stringify(payload);
    try {
      storage.setItem(MIRROR_STORAGE_KEY, text);
    } catch {
      // Quota exceeded: retry without receipt images (base64 data URLs are huge).
      // Core financial data (amounts, dates, notes) is preserved; only receipts drop.
      const trimmed: MirrorPayload = {
        ...payload,
        data: {
          ...payload.data,
          transactions: payload.data.transactions.map((tx) => ({
            ...tx,
            receiptDataUrl: null,
          })),
        },
      };
      text = JSON.stringify(trimmed);
      storage.setItem(MIRROR_STORAGE_KEY, text);
    }
  } catch {
    // Never throw: mirroring is auxiliary persistence and must not break the app.
  }
}

/** Read and validate the localStorage mirror; returns null if missing/corrupt. */
export function loadSnapshotMirror(): FullSnapshot | null {
  try {
    const storage = getLocalStorage();
    if (!storage) return null;
    const raw = storage.getItem(MIRROR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MirrorPayload>;
    const data = parsed?.data;
    if (!data) return null;
    if (
      !Array.isArray(data.wallets) ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.transactions) ||
      !Array.isArray(data.budgets) ||
      !Array.isArray(data.debts) ||
      !Array.isArray(data.exchangeRates)
    ) {
      return null;
    }
    return {
      wallets: data.wallets,
      categories: data.categories,
      transactions: data.transactions,
      budgets: data.budgets,
      debts: data.debts,
      savingsGoals: Array.isArray(data.savingsGoals) ? data.savingsGoals : [],
      recurringTransactions: Array.isArray(data.recurringTransactions)
        ? data.recurringTransactions
        : [],
      trips: Array.isArray(data.trips) ? data.trips : [],
      exchangeRates: data.exchangeRates,
      currentRatePer100:
        typeof data.currentRatePer100 === 'number' ? data.currentRatePer100 : DEFAULT_EXCHANGE_RATE,
      settings: normalizeSettings(data.settings),
    };
  } catch {
    return null;
  }
}

/** Update only the settings part of the mirror (initializes from empty snapshot if none exists yet). */
export function persistMirrorSettings(settings: AppSettings): void {
  try {
    const existing = loadSnapshotMirror() ?? emptySnapshot();
    persistSnapshotMirror({ ...existing, settings });
  } catch {
    // best-effort
  }
}

/** Clear the mirror (used when the user explicitly resets everything). */
export function clearSnapshotMirror(): void {
  try {
    const storage = getLocalStorage();
    storage?.removeItem(MIRROR_STORAGE_KEY);
  } catch {
    // best-effort
  }
}

/** Build an empty FullSnapshot with default values (used when no data exists anywhere). */
export function emptySnapshot(): FullSnapshot {
  return {
    wallets: [],
    categories: [],
    transactions: [],
    budgets: [],
    debts: [],
    savingsGoals: [],
    recurringTransactions: [],
    trips: [],
    exchangeRates: [],
    currentRatePer100: DEFAULT_EXCHANGE_RATE,
    settings: { ...DEFAULT_APP_SETTINGS },
  };
}

/**
 * True if the snapshot contains any user data worth protecting:
 * a non-empty business table or a completed onboarding flag.
 */
export function snapshotHasUserData(snapshot: FullSnapshot): boolean {
  return (
    snapshot.wallets.length > 0 ||
    snapshot.categories.length > 0 ||
    snapshot.transactions.length > 0 ||
    snapshot.budgets.length > 0 ||
    snapshot.debts.length > 0 ||
    snapshot.savingsGoals.length > 0 ||
    snapshot.recurringTransactions.length > 0 ||
    snapshot.trips.length > 0 ||
    snapshot.settings?.onboardingComplete === true
  );
}