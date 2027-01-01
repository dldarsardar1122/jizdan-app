import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthSession,
  loadAuthSession,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  type AuthUser,
} from '../data/auth';
import {
  addTransactionAtomic,
  createId,
  db,
  deleteTransactionAtomic,
  deleteTripAtomic,
  setTransactionTripAtomic,
  type FullSnapshot,
  initializeFreshSetup,
  loadFullSnapshot,
  loadSnapshotWithRecovery,
  reassignAndDeleteCategoryAtomic,
  saveSetting,
  seedSampleData,
  snapshotHasUserData,
  updateExchangeRateAtomic,
  updateTransactionAtomic,
} from '../data/db';
import {
  createBaseWallets,
  createSampleDataset,
  createSeedCategories,
  DEFAULT_EXCHANGE_RATE,
} from '../data/seed';
import {
  loadSnapshotMirror,
  persistMirrorSettings,
  persistSnapshotMirror,
} from '../data/mirror';
import {
  advanceRecurringDate,
  applyTransactionEffect,
  reassignTransactionsCategory,
  updateTransactionEffect,
} from '../domain/ledger';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type Budget,
  type Category,
  type Debt,
  type ExchangeRateRecord,
  type Language,
  type RecurringTransaction,
  type SavingsGoal,
  type Transaction,
  type Trip,
  type Wallet,
} from '../domain/types';
import { isRtlLanguage, TRANSLATIONS, type Translations } from '../i18n/translations';

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'success' | 'error' | 'info';
}

interface AppContextValue {
  ready: boolean;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  savingsGoals: SavingsGoal[];
  recurringTransactions: RecurringTransaction[];
  trips: Trip[];
  activeTrip: Trip | null;
  exchangeRates: ExchangeRateRecord[];
  currentRatePer100: number;
  settings: AppSettings;
  authUser: AuthUser | null;
  isLocked: boolean;
  t: Translations;
  isRtl: boolean;
  toasts: ToastMessage[];
  refresh: () => Promise<void>;
  notify: (text: string, kind?: ToastMessage['kind']) => void;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;
  signInEmail: (email: string, password: string) => void;
  signUpEmail: (name: string, email: string, password: string) => void;
  signInGoogle: (name: string, email: string) => void;
  signOut: () => void;
  unlock: () => void;
  lockNow: () => void;
  completeFreshOnboarding: (opts: {
    language: Language;
    ratePer100: number;
    cashIqd: number;
    cashUsdCents: number;
    fibIqd: number;
  }) => Promise<void>;
  loadDemoDataset: (language?: Language, ratePer100?: number) => Promise<void>;
  addTransaction: (tx: Transaction) => Promise<void>;
  editTransaction: (oldTx: Transaction, newTx: Transaction) => Promise<void>;
  removeTransaction: (tx: Transaction) => Promise<void>;
  setMarketRate: (iqdPer100Usd: number) => Promise<void>;
  saveWallet: (wallet: Wallet) => Promise<void>;
  saveCategory: (cat: Category) => Promise<void>;
  reassignAndDeleteCategory: (oldId: string, targetId: string) => Promise<void>;
  saveBudget: (budget: Budget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  saveDebt: (debt: Debt) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  saveSavingsGoal: (goal: SavingsGoal) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  adjustSavingsGoal: (
    goal: SavingsGoal,
    amount: number,
    kind: 'DEPOSIT' | 'WITHDRAW',
    walletId?: string | null,
    note?: string
  ) => Promise<void>;
  saveRecurringTransaction: (item: RecurringTransaction) => Promise<void>;
  deleteRecurringTransaction: (id: string) => Promise<void>;
  toggleRecurringPause: (item: RecurringTransaction) => Promise<void>;
  logRecurringOccurrence: (item: RecurringTransaction) => Promise<void>;
  saveTrip: (trip: Trip) => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  setTransactionTrip: (tx: Transaction, tripId: string | null) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRateRecord[]>([]);
  const [currentRatePer100, setCurrentRatePer100] = useState<number>(DEFAULT_EXCHANGE_RATE);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => loadAuthSession());
  const [isLocked, setIsLocked] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const applySnapshot = useCallback((snap: FullSnapshot) => {
    setWallets(snap.wallets);
    setCategories(snap.categories);
    setTransactions(snap.transactions);
    setBudgets(snap.budgets);
    setDebts(snap.debts);
    setSavingsGoals(snap.savingsGoals);
    setRecurringTransactions(snap.recurringTransactions);
    setTrips(snap.trips);
    setExchangeRates(snap.exchangeRates);
    setCurrentRatePer100(snap.currentRatePer100);
    setSettings(snap.settings);
    persistSnapshotMirror(snap);
  }, []);

  const currentSnapshot = useCallback(
    (): FullSnapshot => ({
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
    }),
    [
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
    ]
  );

  const refresh = useCallback(async () => {
    try {
      const snap = await loadFullSnapshot();
      applySnapshot(snap);
    } catch (err) {
      console.warn('IndexedDB read failed during refresh; using localStorage mirror:', err);
      const mirror = loadSnapshotMirror();
      if (mirror) {
        applySnapshot(mirror);
      }
    }
  }, [applySnapshot]);

  // Initial load (supports ?autostart=1 to seed demo data when completely empty)
  useEffect(() => {
    let active = true;
    try {
      navigator.storage?.persist?.().catch(() => {});
    } catch {
      // ignore if StorageManager is unavailable
    }

    (async () => {
      try {
        // Phase 1: load with recovery (IndexedDB primary, localStorage mirror fallback)
        const snap = await loadSnapshotWithRecovery();
        const params = new URLSearchParams(window.location.search);
        const autostart = params.get('autostart') === '1';

        // Only auto-seed demo data when there is NO existing user data anywhere.
        if (!snapshotHasUserData(snap)) {
          if (autostart) {
            try {
              await seedSampleData(snap.settings.language || 'ckb', DEFAULT_EXCHANGE_RATE, {});
              const seeded = await loadFullSnapshot();
              if (!active) return;
              applySnapshot(seeded);
              setIsLocked(seeded.settings.appLockEnabled && Boolean(seeded.settings.appLockPinHash));
              return;
            } catch (e) {
              // Guard refused to seed (should not happen when truly empty); keep empty state.
              console.warn('Auto-seed declined:', e);
            }
          }
        }

        if (!active) return;

        applySnapshot(snap);
        setIsLocked(snap.settings.appLockEnabled && Boolean(snap.settings.appLockPinHash));
      } catch (err) {
        console.error('Failed to load app state', err);
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [applySnapshot]);

  // Sync HTML lang and dir attributes
  useEffect(() => {
    const dir = isRtlLanguage(settings.language) ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
    document.documentElement.dir = dir;
  }, [settings.language]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        settings.themeMode === 'dark' || (settings.themeMode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };
    applyTheme();
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq && settings.themeMode === 'system') {
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [settings.themeMode]);

  const activeTrip = useMemo(
    () => trips.find((trip) => trip.status === 'ACTIVE' && !trip.isArchived) ?? null,
    [trips]
  );

  const persistWithFallback = useCallback(
    async (dbWrite: () => Promise<void>, buildFallbackSnapshot: (base: FullSnapshot) => FullSnapshot) => {
      try {
        await dbWrite();
        await refresh();
      } catch (err) {
        console.warn('IndexedDB write failed; persisting to localStorage mirror:', err);
        const nextSnap = buildFallbackSnapshot(currentSnapshot());
        applySnapshot(nextSnap);
      }
    },
    [applySnapshot, currentSnapshot, refresh]
  );

  const updateSetting = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      try {
        await saveSetting(key, value);
      } catch (err) {
        console.warn('IndexedDB setting write failed; saving to localStorage mirror:', err);
      }
      const next = { ...settings, [key]: value };
      setSettings(next);
      persistMirrorSettings(next);
    },
    [settings]
  );

  const signInEmail = useCallback((email: string, password: string) => {
    const user = signInWithEmail(email, password);
    setAuthUser(user);
  }, []);

  const signUpEmail = useCallback((name: string, email: string, password: string) => {
    const user = signUpWithEmail(name, email, password);
    setAuthUser(user);
  }, []);

  const signInGoogle = useCallback((name: string, email: string) => {
    const user = signInWithGoogle(name, email);
    setAuthUser(user);
  }, []);

  const signOut = useCallback(() => {
    clearAuthSession();
    setAuthUser(null);
  }, []);

  const unlock = useCallback(() => setIsLocked(false), []);
  const lockNow = useCallback(() => {
    if (settings.appLockEnabled && settings.appLockPinHash) {
      setIsLocked(true);
    }
  }, [settings.appLockEnabled, settings.appLockPinHash]);

  const completeFreshOnboarding = useCallback(
    async (opts: {
      language: Language;
      ratePer100: number;
      cashIqd: number;
      cashUsdCents: number;
      fibIqd: number;
    }) => {
      await persistWithFallback(
        () => initializeFreshSetup(opts),
        (base) => ({
          wallets: createBaseWallets(opts.cashIqd, opts.cashUsdCents, opts.fibIqd, opts.language),
          categories: createSeedCategories(),
          transactions: [],
          budgets: [],
          debts: [],
          savingsGoals: [],
          recurringTransactions: [],
          trips: [],
          exchangeRates: [
            {
              id: createId('er'),
              iqdPer100Usd: opts.ratePer100,
              effectiveDate: new Date().toISOString(),
              isCurrent: true,
            },
          ],
          currentRatePer100: opts.ratePer100,
          settings: { ...base.settings, language: opts.language, onboardingComplete: true },
        })
      );
    },
    [persistWithFallback]
  );

  const loadDemoDataset = useCallback(
    async (language?: Language, ratePer100?: number) => {
      const lang = language ?? settings.language;
      const rate = ratePer100 ?? currentRatePer100;
      await persistWithFallback(
        () => seedSampleData(lang, rate, { force: true }),
        (base) => {
          const sample = createSampleDataset(rate, lang);
          return {
            ...sample,
            savingsGoals: [],
            recurringTransactions: [],
            currentRatePer100: rate,
            settings: { ...base.settings, language: lang, onboardingComplete: true },
          };
        }
      );
    },
    [currentRatePer100, persistWithFallback, settings.language]
  );

  const addTransaction = useCallback(
    async (tx: Transaction) => {
      await persistWithFallback(
        () => addTransactionAtomic(tx),
        (base) => {
          const next = applyTransactionEffect({ wallets: base.wallets, debts: base.debts }, tx, 1);
          const transactions = [tx, ...base.transactions].sort(
            (a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
          );
          return { ...base, wallets: next.wallets, debts: next.debts, transactions };
        }
      );
    },
    [persistWithFallback]
  );

  const editTransaction = useCallback(
    async (oldTx: Transaction, newTx: Transaction) => {
      await persistWithFallback(
        () => updateTransactionAtomic(oldTx, newTx),
        (base) => {
          const next = updateTransactionEffect(
            { wallets: base.wallets, debts: base.debts },
            oldTx,
            newTx
          );
          const transactions = base.transactions
            .map((t) => (t.id === newTx.id ? newTx : t))
            .sort(
              (a, b) =>
                new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
            );
          return { ...base, wallets: next.wallets, debts: next.debts, transactions };
        }
      );
    },
    [persistWithFallback]
  );

  const removeTransaction = useCallback(
    async (tx: Transaction) => {
      await persistWithFallback(
        () => deleteTransactionAtomic(tx),
        (base) => {
          const next = applyTransactionEffect({ wallets: base.wallets, debts: base.debts }, tx, -1);
          return {
            ...base,
            wallets: next.wallets,
            debts: next.debts,
            transactions: base.transactions.filter((t) => t.id !== tx.id),
          };
        }
      );
    },
    [persistWithFallback]
  );

  const setMarketRate = useCallback(
    async (iqdPer100Usd: number) => {
      const normalized = Math.trunc(iqdPer100Usd);
      await persistWithFallback(
        () => updateExchangeRateAtomic(iqdPer100Usd),
        (base) => {
          const nextRate: ExchangeRateRecord = {
            id: createId('er'),
            iqdPer100Usd: normalized,
            effectiveDate: new Date().toISOString(),
            isCurrent: true,
          };
          const exchangeRates = [
            nextRate,
            ...base.exchangeRates.map((r) => ({ ...r, isCurrent: false })),
          ];
          return { ...base, exchangeRates, currentRatePer100: normalized };
        }
      );
    },
    [persistWithFallback]
  );

  const saveWallet = useCallback(
    async (wallet: Wallet) => {
      await persistWithFallback(
        async () => {
          await db.wallets.put(wallet);
        },
        (base) => ({
          ...base,
          wallets: base.wallets.some((w) => w.id === wallet.id)
            ? base.wallets.map((w) => (w.id === wallet.id ? wallet : w))
            : [...base.wallets, wallet],
        })
      );
    },
    [persistWithFallback]
  );

  const saveCategory = useCallback(
    async (cat: Category) => {
      await persistWithFallback(
        async () => {
          await db.categories.put(cat);
        },
        (base) => ({
          ...base,
          categories: (base.categories.some((c) => c.id === cat.id)
            ? base.categories.map((c) => (c.id === cat.id ? cat : c))
            : [...base.categories, cat]
          ).sort((a, b) => a.sortOrder - b.sortOrder),
        })
      );
    },
    [persistWithFallback]
  );

  const reassignAndDeleteCategory = useCallback(
    async (oldId: string, targetId: string) => {
      await persistWithFallback(
        () => reassignAndDeleteCategoryAtomic(oldId, targetId),
        (base) => ({
          ...base,
          categories: base.categories.filter((c) => c.id !== oldId),
          transactions: reassignTransactionsCategory(base.transactions, oldId, targetId),
          budgets: base.budgets.map((b) =>
            b.categoryId === oldId ? { ...b, categoryId: targetId } : b
          ),
        })
      );
    },
    [persistWithFallback]
  );

  const saveBudget = useCallback(
    async (budget: Budget) => {
      await persistWithFallback(
        async () => {
          await db.budgets.put(budget);
        },
        (base) => ({
          ...base,
          budgets: base.budgets.some((b) => b.id === budget.id)
            ? base.budgets.map((b) => (b.id === budget.id ? budget : b))
            : [...base.budgets, budget],
        })
      );
    },
    [persistWithFallback]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      await persistWithFallback(
        async () => {
          await db.budgets.delete(id);
        },
        (base) => ({
          ...base,
          budgets: base.budgets.filter((b) => b.id !== id),
        })
      );
    },
    [persistWithFallback]
  );

  const saveDebt = useCallback(
    async (debt: Debt) => {
      await persistWithFallback(
        async () => {
          await db.debts.put(debt);
        },
        (base) => ({
          ...base,
          debts: base.debts.some((d) => d.id === debt.id)
            ? base.debts.map((d) => (d.id === debt.id ? debt : d))
            : [...base.debts, debt],
        })
      );
    },
    [persistWithFallback]
  );

  const deleteDebt = useCallback(
    async (id: string) => {
      await persistWithFallback(
        async () => {
          await db.debts.delete(id);
        },
        (base) => ({
          ...base,
          debts: base.debts.filter((d) => d.id !== id),
        })
      );
    },
    [persistWithFallback]
  );

  const saveSavingsGoal = useCallback(
    async (goal: SavingsGoal) => {
      await persistWithFallback(
        async () => {
          await db.savingsGoals.put(goal);
        },
        (base) => ({
          ...base,
          savingsGoals: base.savingsGoals.some((g) => g.id === goal.id)
            ? base.savingsGoals.map((g) => (g.id === goal.id ? goal : g))
            : [...base.savingsGoals, goal],
        })
      );
    },
    [persistWithFallback]
  );

  const deleteSavingsGoal = useCallback(
    async (id: string) => {
      await persistWithFallback(
        async () => {
          await db.savingsGoals.delete(id);
        },
        (base) => ({
          ...base,
          savingsGoals: base.savingsGoals.filter((g) => g.id !== id),
        })
      );
    },
    [persistWithFallback]
  );

  const adjustSavingsGoal = useCallback(
    async (
      goal: SavingsGoal,
      amount: number,
      kind: 'DEPOSIT' | 'WITHDRAW',
      walletId?: string | null,
      note?: string
    ) => {
      const nextAmount =
        kind === 'DEPOSIT' ? goal.currentAmount + amount : Math.max(0, goal.currentAmount - amount);
      const updatedGoal: SavingsGoal = { ...goal, currentAmount: nextAmount };
      const now = new Date().toISOString();
      const linkedTx: Transaction | null = walletId
        ? {
            id: createId('tx'),
            type: kind === 'DEPOSIT' ? 'EXPENSE' : 'INCOME',
            amount,
            currency: goal.currency,
            exchangeRatePer100: currentRatePer100,
            walletId,
            toWalletId: null,
            toAmount: null,
            categoryId: null,
            debtId: null,
            tripId: activeTrip?.id ?? null,
            note: note || goal.title,
            receiptDataUrl: null,
            transactionDate: now,
            createdAt: now,
          }
        : null;

      await persistWithFallback(
        async () => {
          await db.savingsGoals.put(updatedGoal);
          if (linkedTx) {
            await addTransactionAtomic(linkedTx);
          }
        },
        (base) => {
          let nextWallets = base.wallets;
          let nextDebts = base.debts;
          let nextTxs = base.transactions;
          if (linkedTx) {
            const effect = applyTransactionEffect(
              { wallets: base.wallets, debts: base.debts },
              linkedTx,
              1
            );
            nextWallets = effect.wallets;
            nextDebts = effect.debts;
            nextTxs = [linkedTx, ...base.transactions];
          }
          return {
            ...base,
            wallets: nextWallets,
            debts: nextDebts,
            transactions: nextTxs,
            savingsGoals: base.savingsGoals.map((g) => (g.id === goal.id ? updatedGoal : g)),
          };
        }
      );
    },
    [activeTrip, currentRatePer100, persistWithFallback]
  );

  const saveRecurringTransaction = useCallback(
    async (item: RecurringTransaction) => {
      await persistWithFallback(
        async () => {
          await db.recurringTransactions.put(item);
        },
        (base) => ({
          ...base,
          recurringTransactions: base.recurringTransactions.some((r) => r.id === item.id)
            ? base.recurringTransactions.map((r) => (r.id === item.id ? item : r))
            : [...base.recurringTransactions, item],
        })
      );
    },
    [persistWithFallback]
  );

  const deleteRecurringTransaction = useCallback(
    async (id: string) => {
      await persistWithFallback(
        async () => {
          await db.recurringTransactions.delete(id);
        },
        (base) => ({
          ...base,
          recurringTransactions: base.recurringTransactions.filter((r) => r.id !== id),
        })
      );
    },
    [persistWithFallback]
  );

  const toggleRecurringPause = useCallback(
    async (item: RecurringTransaction) => {
      const updated: RecurringTransaction = { ...item, isPaused: !item.isPaused };
      await saveRecurringTransaction(updated);
    },
    [saveRecurringTransaction]
  );

  const logRecurringOccurrence = useCallback(
    async (item: RecurringTransaction) => {
      const now = new Date().toISOString();
      const tx: Transaction = {
        id: createId('tx'),
        type: item.type,
        amount: item.amount,
        currency: item.currency,
        exchangeRatePer100: currentRatePer100,
        walletId: item.walletId,
        toWalletId: null,
        toAmount: null,
        categoryId: item.categoryId,
        debtId: null,
        tripId: activeTrip?.id ?? null,
        note: item.title,
        receiptDataUrl: null,
        transactionDate: now,
        createdAt: now,
      };
      const updatedItem: RecurringTransaction = {
        ...item,
        nextDueDate: advanceRecurringDate(item.nextDueDate, item.frequency),
      };

      await persistWithFallback(
        async () => {
          await addTransactionAtomic(tx);
          await db.recurringTransactions.put(updatedItem);
        },
        (base) => {
          const effect = applyTransactionEffect({ wallets: base.wallets, debts: base.debts }, tx, 1);
          return {
            ...base,
            wallets: effect.wallets,
            debts: effect.debts,
            transactions: [tx, ...base.transactions],
            recurringTransactions: base.recurringTransactions.map((r) =>
              r.id === item.id ? updatedItem : r
            ),
          };
        }
      );
    },
    [activeTrip, currentRatePer100, persistWithFallback]
  );

  const saveTrip = useCallback(
    async (trip: Trip) => {
      // Only one trip can be ACTIVE at a time — demote the rest to COMPLETED.
      await persistWithFallback(
        async () => {
          if (trip.status === 'ACTIVE') {
            const others = await db.trips.where('status').equals('ACTIVE').toArray();
            for (const other of others) {
              if (other.id !== trip.id) await db.trips.put({ ...other, status: 'COMPLETED' });
            }
          }
          await db.trips.put(trip);
        },
        (base) => {
          const demoted = base.trips.map((existing) =>
            existing.id !== trip.id && existing.status === 'ACTIVE' && trip.status === 'ACTIVE'
              ? { ...existing, status: 'COMPLETED' as const }
              : existing
          );
          return {
            ...base,
            trips: demoted.some((x) => x.id === trip.id)
              ? demoted.map((x) => (x.id === trip.id ? trip : x))
              : [...demoted, trip],
          };
        }
      );
    },
    [persistWithFallback, trips]
  );

  const deleteTrip = useCallback(
    async (id: string) => {
      await persistWithFallback(
        () => deleteTripAtomic(id),
        (base) => ({
          ...base,
          trips: base.trips.filter((trip) => trip.id !== id),
          transactions: base.transactions.map((tx) =>
            tx.tripId === id ? { ...tx, tripId: null } : tx
          ),
        })
      );
    },
    [persistWithFallback]
  );

  const setTransactionTrip = useCallback(
    async (tx: Transaction, tripId: string | null) => {
      const updated: Transaction = { ...tx, tripId };
      await persistWithFallback(
        () => setTransactionTripAtomic(updated),
        (base) => ({
          ...base,
          transactions: base.transactions.map((item) =>
            item.id === tx.id ? updated : item
          ),
        })
      );
    },
    [persistWithFallback]
  );

  const t = TRANSLATIONS[settings.language];
  const isRtl = isRtlLanguage(settings.language);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      wallets,
      categories,
      transactions,
      budgets,
      debts,
      savingsGoals,
      recurringTransactions,
      trips,
      activeTrip,
      exchangeRates,
      currentRatePer100,
      settings,
      authUser,
      isLocked,
      t,
      isRtl,
      toasts,
      refresh,
      notify,
      updateSetting,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      unlock,
      lockNow,
      completeFreshOnboarding,
      loadDemoDataset,
      addTransaction,
      editTransaction,
      removeTransaction,
      setMarketRate,
      saveWallet,
      saveCategory,
      reassignAndDeleteCategory,
      saveBudget,
      deleteBudget,
      saveDebt,
      deleteDebt,
      saveSavingsGoal,
      deleteSavingsGoal,
      adjustSavingsGoal,
      saveRecurringTransaction,
      deleteRecurringTransaction,
      toggleRecurringPause,
      logRecurringOccurrence,
      saveTrip,
      deleteTrip,
      setTransactionTrip,
    }),
    [
      ready,
      wallets,
      categories,
      transactions,
      budgets,
      debts,
      savingsGoals,
      recurringTransactions,
      trips,
      activeTrip,
      exchangeRates,
      currentRatePer100,
      settings,
      authUser,
      isLocked,
      t,
      isRtl,
      toasts,
      refresh,
      notify,
      updateSetting,
      signInEmail,
      signUpEmail,
      signInGoogle,
      signOut,
      unlock,
      lockNow,
      completeFreshOnboarding,
      loadDemoDataset,
      addTransaction,
      editTransaction,
      removeTransaction,
      setMarketRate,
      saveWallet,
      saveCategory,
      reassignAndDeleteCategory,
      saveBudget,
      deleteBudget,
      saveDebt,
      deleteDebt,
      saveSavingsGoal,
      deleteSavingsGoal,
      adjustSavingsGoal,
      saveRecurringTransaction,
      deleteRecurringTransaction,
      toggleRecurringPause,
      logRecurringOccurrence,
      saveTrip,
      deleteTrip,
      setTransactionTrip,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
